'use strict';

// Runs the real server code against a real SQLite database in memory, so the tests don't need Cloudflare.

const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const root = path.join(__dirname, '..');

// Does what the page's server uses of Cloudflare's database.
function database() {
  const db = new DatabaseSync(':memory:');
  const migrations = path.join(root, 'server', 'migrations');
  for (const file of fs.readdirSync(migrations).sort())
    db.exec(fs.readFileSync(path.join(migrations, file), 'utf8'));

  const prepare = (sql, values = []) => ({
    bind: (...values) => prepare(sql, values),
    async run() {
      const statement = db.prepare(sql);
      const reads = statement.columns().length > 0;
      const results = reads ? statement.all(...values).map((row) => ({ ...row })) : [];
      return { success: true, results, meta: { changes: reads ? 0 : statement.run(...values).changes } };
    },
  });
  return {
    db,
    prepare,
    // all of them or none, like the real one
    async batch(statements) {
      db.exec('BEGIN');
      try {
        const results = [];
        for (const statement of statements) results.push(await statement.run());
        db.exec('COMMIT');
        return results;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

const worker = import('../server/worker.mjs').then((module) => module.default);
const settings = (DB) => ({ DB, EMAIL_KEY: 'only for the tests' });

const TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.jpg': 'image/jpeg',
};

// The whole site on this computer: the files in public/, and the server for everything under /api/.
async function serve(env = settings(database())) {
  const { fetch } = await worker;
  const server = http.createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    if (!pathname.startsWith('/api/')) {
      const file = path.join(root, 'public', pathname == '/' ? 'index.html' : path.normalize(pathname));
      const there = fs.existsSync(file) && fs.statSync(file).isFile();
      response.writeHead(there ? 200 : 404, { 'Content-Type': TYPES[path.extname(file)] ?? 'text/plain' });
      response.end(there ? fs.readFileSync(file) : 'Nothing here.');
      return;
    }
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const { method, headers } = request;
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const answer = await fetch(new Request(`http://localhost${request.url}`, { method, headers, body }), env);
    response.writeHead(answer.status, Object.fromEntries(answer.headers));
    response.end(Buffer.from(await answer.arrayBuffer()));
  });
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  server.unref(); // it doesn't keep the tests from ending
  return { env, address: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}

module.exports = { database, serve, settings, worker };
