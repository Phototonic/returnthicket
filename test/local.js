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

// The headers that Cloudflare sends along with each file, out of public/_headers.
const rules = fs.readFileSync(path.join(root, 'public', '_headers'), 'utf8').split('\n');
function headersFor(pathname) {
  const headers = {};
  let applies = false;
  for (const line of rules) {
    if (line.startsWith('/'))
      applies = line.endsWith('*') ? pathname.startsWith(line.slice(0, -1)) : pathname == line;
    if (!applies || !line.startsWith('  ')) continue;
    const [name, ...value] = line.trim().split(': ');
    headers[name] = [headers[name], value.join(': ')].filter(Boolean).join(', ');
  }
  return headers;
}

// The server never gets to ask the real Open-Meteo. According to this one it's a fine day everywhere, until a
// test gives it another answer.
const openMeteo = {
  asked: [],
  answer: () => Response.json({ current: { weather_code: 0, temperature_2m: 20, cloud_cover: 5 } }),
};
const { fetch: realFetch } = globalThis;
globalThis.fetch = async (address, how) => {
  if (new URL(address).host != 'api.open-meteo.com') return realFetch(address, how);
  openMeteo.asked.push({ address, how });
  return openMeteo.answer();
};

const worker = import('../server/worker.mjs').then((module) => module.default);
const settings = (DB) => ({ DB, EMAIL_KEY: 'only for the tests' });

const TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

// The whole site on this computer: the files in public/, and the server for everything under /api/. "cf" is
// where Cloudflare says that everybody is.
async function serve(env = settings(database()), cf = { latitude: '51.5', longitude: '-0.12' }) {
  const { fetch } = await worker;
  const server = http.createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    if (!pathname.startsWith('/api/')) {
      // like Cloudflare, it finds pages without their .html, and has one for wrong addresses
      const name = pathname == '/' ? 'index' : path.normalize(pathname);
      const files = ['', '.html'].map((end) => path.join(root, 'public', name + end));
      const found = files.find((file) => fs.existsSync(file) && fs.statSync(file).isFile());
      const file = found ?? path.join(root, 'public', '404.html');
      const type = TYPES[path.extname(file)] ?? 'text/plain';
      response.writeHead(found ? 200 : 404, { 'Content-Type': type, ...headersFor(pathname) });
      response.end(fs.readFileSync(file));
      return;
    }
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const { method, headers } = request;
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const address = `http://${headers.host}${request.url}`;
    const question = Object.assign(new Request(address, { method, headers, body }), { cf });
    const answer = await fetch(question, env);
    response.writeHead(answer.status, Object.fromEntries(answer.headers));
    response.end(Buffer.from(await answer.arrayBuffer()));
  });
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  server.unref(); // it doesn't keep the tests from ending
  return { env, address: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}

module.exports = { database, openMeteo, serve, settings, worker };
