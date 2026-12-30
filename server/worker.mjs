// The small server that keeps everybody's trees. It runs on Cloudflare, and public/js/store.js is what
// talks to it. There are no passwords: whoever knows the email gets the thicket, and the page says so.

// These match the page, and there's a test for that.
export const LIMITS = {
  MOST_GROVES: 48,
  MOST_TREES: 500,
  MOST_ON_TAB: 200,
  LONGEST_NAME: 18,
  LONGEST_DRAWING: 20000, // as text
  DAYS_KEPT: 30,
};
const { MOST_GROVES, MOST_TREES, MOST_ON_TAB, LONGEST_NAME, LONGEST_DRAWING, DAYS_KEPT } = LIMITS;

// So do these. Anything else doesn't get into the guest book.
export const MENU = ['seeds', 'fruit', 'water', 'nothing'];
export const GUESTS =
  'pigeon jay goose waxwing crow godwit tern stork turtle snail spider ibis monarch hummingbird swift cat owl bat toad hedgehog moth cuckoo fox penguin'.split(
    ' ',
  );
const DAY = 24 * 60 * 60 * 1000;

// Something the visitor can do something about. The page shows the words as they are.
class Trouble extends Error {
  constructor(words, status = 400) {
    super(words);
    this.status = status;
  }
}

/* ---------- checking what comes in ---------- */

const check = (ok, words = 'The server didn’t understand that. Reload the page and try again.') => {
  if (!ok) throw new Trouble(words);
};
const isText = (x) => typeof x == 'string';
const isWhole = (x, most) => Number.isInteger(x) && x >= 1 && x <= most;
const isId = (id) => isText(id) && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id);
// In metres. The page shows about 16 of them above the ground, so nobody gets this far, and a much bigger
// tree could crash the page of whoever opens it.
const isNear = (x) => Number.isFinite(x) && Math.abs(x) < 200;
const isPoint = (p) => Array.isArray(p) && p.length == 2 && p.every(isNear);
const isLine = (line) => Array.isArray(line) && line.every(isPoint);

// It's the visitor's own date, which can be a day off from the one here.
function checkDay(day) {
  check(isText(day) && /^\d{4}-\d\d-\d\d$/.test(day));
  const off = Math.abs(Date.parse(`${day}T12:00Z`) - Date.now());
  check(off < 1.5 * DAY, 'Your device has the wrong date.');
}

// Stops reading when it gets silly, so nobody can fill up the server's memory.
async function read(request) {
  const decoder = new TextDecoder();
  let text = '';
  for await (const chunk of request.body ?? []) {
    text += decoder.decode(chunk, { stream: true });
    if (text.length > 2 * LONGEST_DRAWING) throw new Trouble('That’s too much to keep.', 413);
  }
  let details;
  try {
    details = JSON.parse(text);
  } catch {
    // then it isn't anything
  }
  check(details && typeof details == 'object');
  return details;
}

function tidy(email) {
  check(isText(email));
  const tidied = email.normalize('NFKC').trim().toLowerCase();
  const isOne = tidied.length < 255 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(tidied);
  check(isOne, 'That doesn’t look like an email.');
  return tidied;
}

// The email itself is never stored. The same one always gives the same code, but without the key nobody
// can get from the code to the email, or try out a list of emails to see which of them fit.
async function scramble(email, key) {
  if (!key) throw Error('EMAIL_KEY is missing');
  const bytes = (text) => new TextEncoder().encode(text);
  const how = { name: 'HMAC', hash: 'SHA-256' };
  const secret = await crypto.subtle.importKey('raw', bytes(key), how, false, ['sign']);
  const code = new Uint8Array(await crypto.subtle.sign('HMAC', secret, bytes(email)));
  return Array.from(code, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// Browsers say which site is asking, so no other site can get its visitors to plant junk in here.
function checkOrigin(request) {
  const from = request.headers.get('Origin');
  if (from && from != new URL(request.url).origin)
    throw new Trouble('Only the page itself can do that.', 403);
}

// Slows down whoever is trying out thousands of emails. Planting takes up room, so that has a tighter limit
// of its own. Cloudflare only counts these roughly. On the real site there's a stricter rule in front of the
// server, and the README has it under "Putting it online".
async function slowDown(request, env, what) {
  const limit = what == 'plant' ? env.PLANTING : env.LIMIT;
  const address = request.headers.get('CF-Connecting-IP');
  if (!limit || !address) return;
  // whoever has the long kind of address has billions of them, and they all start with the same four parts
  const key = address.includes(':') ? address.split('::')[0].split(':').slice(0, 4).join(':') : address;
  const { success } = await limit.limit({ key });
  if (!success) throw new Trouble('Easy there. Try again in a minute.', 429);
}

/* ---------- the database ---------- */

async function everything(db, owner) {
  const now = Date.now();
  const list = (columns, table, order) =>
    db
      .prepare(
        `SELECT ${columns}, removed FROM ${table}
        WHERE owner = ?1 AND (removed IS NULL OR removed > ?2) ORDER BY ${order}, rowid`,
      )
      .bind(owner, now - DAYS_KEPT * DAY);
  // The drawings go to the page as they are. Unpacking them here would use up the free computing time.
  const drawing = 'CASE WHEN removed IS NULL THEN drawing END AS drawing';
  const [groves, tab, [book]] = (
    await db.batch([
      list(`id, ${drawing}, trees, planted, name, waterings, watered`, 'groves', 'planted'),
      list('id, kind, kg, added', 'tab', 'added'),
      db.prepare('SELECT menu, seen, guests FROM book WHERE owner = ?1').bind(owner),
    ])
  ).map(({ results }) => results);
  if (book) book.guests = JSON.parse(book.guests);
  const there = (things) => things.filter(({ removed }) => !removed);
  const removed = [...groves, ...tab].filter(({ removed }) => removed);
  return { now, groves: there(groves), tab: there(tab), removed, book };
}

// Whether there's room for this one, which can be there already.
const room = (table, most) =>
  `(SELECT count(*) FROM ${table} WHERE owner = ?2 AND removed IS NULL AND id != ?1) < ${most}`;

// The six things the page can ask for. Each gets the database, the owner and what the page sent, and
// whatever it did, the page gets the whole thicket back.
const actions = {
  async open() {},

  // The page makes up the ids. The same one again is somebody trying again, maybe with another number, so a
  // shaky connection can't plant everything twice.
  async plant(db, owner, { id, drawing, trees }) {
    check(isId(id) && isWhole(trees, MOST_TREES));
    const { strokes, floor } = drawing ?? {};
    check(Array.isArray(strokes) && strokes.length && strokes.every(isLine) && isNear(floor));
    const text = JSON.stringify({ strokes, floor });
    check(text.length <= LONGEST_DRAWING, 'That drawing is too much to keep. Try one with fewer lines.');
    await db
      .prepare(
        `INSERT INTO groves (id, owner, drawing, trees, planted) SELECT ?1, ?2, ?3, ?4, ?5
        WHERE ${room('groves', MOST_GROVES)} ON CONFLICT DO UPDATE
        SET trees = ?4, removed = NULL WHERE owner = ?2`,
      )
      .bind(id, owner, text, trees, Date.now())
      .run();
  },

  async owe(db, owner, { id, kind, kg }) {
    check(isId(id) && ['fly', 'drive', 'live'].includes(kind) && isWhole(kg, 1000000));
    await db
      .prepare(
        `INSERT INTO tab (id, owner, kind, kg, added) SELECT ?1, ?2, ?3, ?4, ?5
        WHERE ${room('tab', MOST_ON_TAB)} ON CONFLICT DO UPDATE
        SET kind = ?3, kg = ?4, removed = NULL WHERE owner = ?2`,
      )
      .bind(id, owner, kind, kg, Date.now())
      .run();
  },

  async care(db, owner, { id, name, water, remove }) {
    check(isId(id));
    const change = (sql, ...values) =>
      db.prepare(`${sql} AND id = ?1 AND owner = ?2`).bind(id, owner, ...values);
    const changes = [];
    if (name !== undefined) {
      check(isText(name) && name.length <= LONGEST_NAME);
      const tidied = name.replace(/[\s\p{Cc}]+/gu, ' ').trim();
      changes.push(change('UPDATE groves SET name = ?3 WHERE removed IS NULL', tidied));
    }
    if (water !== undefined) {
      checkDay(water);
      changes.push(
        change('UPDATE groves SET waterings = waterings + 1, watered = ?3 WHERE watered < ?3', water),
      );
    }
    // these don't say which of the two it is, so they try both
    if (remove === true)
      for (const table of ['groves', 'tab'])
        changes.push(change(`UPDATE ${table} SET removed = ?3 WHERE removed IS NULL`, Date.now()));
    if (remove === false)
      changes.push(
        change(`UPDATE groves SET removed = NULL WHERE ${room('groves', MOST_GROVES)}`),
        change(`UPDATE tab SET removed = NULL WHERE ${room('tab', MOST_ON_TAB)}`),
      );
    check(changes.length);
    await db.batch(changes);
  },

  // Somebody looked in on their trees. The page works out which animals are new that day. Whoever is in
  // the book already keeps the date they first came.
  async welcome(db, owner, { seen, came, menu = null }) {
    checkDay(seen);
    check(menu === null || MENU.includes(menu));
    check(Array.isArray(came) && came.length <= 5 && came.every((kind) => GUESTS.includes(kind)));
    const guests = JSON.stringify(Object.fromEntries(came.map((kind) => [kind, Date.now()])));
    await db
      .prepare(
        `INSERT INTO book (owner, menu, seen, guests) SELECT ?1, coalesce(?2, 'seeds'), ?3, ?4
        WHERE EXISTS (SELECT 1 FROM groves WHERE owner = ?1) ON CONFLICT DO UPDATE
        SET menu = coalesce(?2, menu), seen = max(seen, ?3), guests = json_patch(?4, guests)`,
      )
      .bind(owner, menu, seen, guests)
      .run();
  },

  async forget(db, owner) {
    const clear = (table) =>
      db
        .prepare(`UPDATE ${table} SET removed = ?1 WHERE owner = ?2 AND removed IS NULL`)
        .bind(Date.now(), owner);
    await db.batch([
      clear('groves'),
      clear('tab'),
      db.prepare('DELETE FROM book WHERE owner = ?1').bind(owner),
    ]);
  },
};

// If something that was just added isn't there, that's because it didn't fit.
function checkFit({ groves, tab, removed }, what, { id, remove }) {
  if (what != 'plant' && what != 'owe' && remove !== false) return;
  const isIt = (thing) => thing.id == id;
  if (groves.some(isIt) || tab.some(isIt)) return;
  const old = removed.find(isIt);
  if (remove === false && !old) throw new Trouble('Too late. That was deleted for good.', 410);
  const isTrees = what == 'plant' || !!old?.trees;
  check(isTrees ? groves.length >= MOST_GROVES : tab.length >= MOST_ON_TAB); // or else it's somebody else's
  const words = isTrees
    ? `That’s ${MOST_GROVES} lots of trees, and this thicket has no room for more. Good problem to have.`
    : `That’s ${MOST_ON_TAB} things on one tab. Consider a holiday at home.`;
  throw new Trouble(words, 409);
}

/* ---------- the server ---------- */

// The page says the same when it's Cloudflare itself that can't take any more.
const TOO_BUSY = 'Too many visitors today, so the server has clocked off. Try again tomorrow.';

const reply = (body, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export default {
  async fetch(request, env) {
    const what = new URL(request.url).pathname.match(/^\/api\/(\w+)$/)?.[1];
    if (request.method != 'POST' || !Object.hasOwn(actions, what ?? ''))
      return new Response('Nothing here.', { status: 404 });
    try {
      checkOrigin(request);
      await slowDown(request, env, what);
      const details = await read(request);
      const owner = await scramble(tidy(details.email), env.EMAIL_KEY);
      await actions[what](env.DB, owner, details);
      const thicket = await everything(env.DB, owner);
      checkFit(thicket, what, details);
      return reply(thicket);
    } catch (error) {
      if (error instanceof Trouble) return reply({ error: error.message }, error.status);
      console.error(JSON.stringify({ what, message: error.message, stack: error.stack }));
      // the free plan has had enough for one day
      if (/free tier daily/.test(error.message)) return reply({ error: TOO_BUSY }, 503);
      return reply({ error: 'Something broke on our side. Try again in a minute.' }, 500);
    }
  },

  // Once a day, whatever was taken out more than 30 days ago is deleted for good.
  async scheduled(event, { DB }) {
    const old = (table) => `SELECT owner FROM ${table} WHERE removed < ?1`;
    const kept = (table) =>
      `SELECT 1 FROM ${table} WHERE owner = book.owner AND (removed IS NULL OR removed >= ?1)`;
    const clear = [
      // the guest book goes along with the last of somebody's trees and flights
      `DELETE FROM book WHERE owner IN (${old('groves')} UNION ${old('tab')})
      AND NOT EXISTS (${kept('groves')}) AND NOT EXISTS (${kept('tab')})`,
      'DELETE FROM groves WHERE removed < ?1',
      'DELETE FROM tab WHERE removed < ?1',
    ];
    const before = Date.now() - DAYS_KEPT * DAY;
    await DB.batch(clear.map((sql) => DB.prepare(sql).bind(before)));
  },
};
