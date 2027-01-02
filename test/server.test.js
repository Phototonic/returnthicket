'use strict';

// Checks the server that keeps the trees. No browser needed, and no Cloudflare either.

const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { database, settings, worker } = require('./local.js');

const DAY = 24 * 60 * 60 * 1000;
const read = (name) => fs.readFileSync(path.join(__dirname, '..', 'public', 'js', name), 'utf8');
const drawing = { strokes: [[[0, 0.1], [0.05, 6]], [[-2, 6], [0, 11], [2, 6]]], floor: 0.1 }; // prettier-ignore
const email = 'someone@example.com';

// A server of its own for every test.
function start(extra) {
  const env = { ...settings(database()), ...extra };
  const send = async (what, details, options) => {
    const body = typeof details == 'string' ? details : JSON.stringify(details);
    const headers = { 'CF-Connecting-IP': '192.0.2.1', Origin: 'https://example.com' };
    const request = new Request(`https://example.com${what}`, { method: 'POST', headers, body, ...options });
    const answer = await (await worker).fetch(request, env);
    const text = await answer.text();
    return { status: answer.status, ...(text.startsWith('{') ? JSON.parse(text) : { text }) };
  };
  const ask = (what, details) => send(`/api/${what}`, { email, ...details });
  const plant = (details) => ask('plant', { id: randomUUID(), drawing, trees: 5, ...details });
  const owe = (details) => ask('owe', { id: randomUUID(), kind: 'fly', kg: 770, ...details });
  const nightly = async () => (await worker).scheduled({}, env);
  const rows = (table) => env.DB.db.prepare(`SELECT * FROM ${table}`).all();
  return { env, send, ask, plant, owe, nightly, rows };
}

test('keeps which flight it was', async () => {
  const { ask, owe, rows } = start();
  const [flight, old] = [randomUUID(), randomUUID()];
  const routeOf = ({ tab }, id) => tab.find((thing) => thing.id == id).route;
  const name = 'Tromsø to San Francisco, one way, business';
  assert.equal(routeOf(await owe({ id: flight, route: name }), flight), name);
  assert.equal(routeOf(await ask('open'), flight), name, 'it’s there for any other device');
  assert.equal(routeOf(await owe({ id: flight }), flight), name, 'an older page doesn’t wipe it');

  await ask('care', { id: flight, remove: true });
  const { removed } = await ask('open');
  assert.equal(removed[0].route, name);
  assert.equal(routeOf(await ask('care', { id: flight, remove: false }), flight), name);

  // one from before it was kept
  assert.equal(routeOf(await owe({ id: old }), old), '');
  const stranger = { email: 'stranger@example.com' };
  const mine = { [old]: 'London to Lisbon', [flight]: 'Something else', [randomUUID()]: 'Nowhere' };
  await ask('recall', { ...stranger, routes: mine });
  assert.equal(routeOf(await ask('open'), old), '', 'nobody else can say which');
  const answer = await ask('recall', { routes: mine });
  assert.equal(routeOf(answer, old), 'London to Lisbon');
  assert.equal(routeOf(answer, flight), name, 'what’s known stays as it is');
  assert.equal(answer.tab.length, 2);

  for (const route of [7, null, {}, 'x'.repeat(121), 'London\nto Lisbon', '\u0000'])
    assert.equal((await owe({ route })).status, 400, JSON.stringify(route));
  for (const routes of [undefined, null, 'London', [], {}, { 1: 'London' }, { [old]: 7 }])
    assert.equal((await ask('recall', { routes })).status, 400, JSON.stringify(routes));
  assert.equal(rows('tab').length, 2);
});

test('plants trees, and finds them again however the email is typed', async () => {
  const { ask, plant } = start();
  assert.deepEqual(await ask('open').then(({ now, ...rest }) => rest), {
    status: 200,
    groves: [],
    tab: [],
    removed: [],
  });
  const id = randomUUID();
  const before = Date.now();
  const planted = await plant({ id, trees: 20 });
  assert.equal(planted.status, 200);
  const [grove] = planted.groves;
  assert.ok(grove.planted >= before && grove.planted <= Date.now());
  assert.deepEqual(JSON.parse(grove.drawing), drawing);
  assert.deepEqual(
    { ...grove, drawing: null, planted: null },
    { id, drawing: null, trees: 20, planted: null, name: '', waterings: 0, watered: '', removed: null },
  );
  for (const typed of ['Someone@Example.com', '  someone@example.com ', 'ｓomeone@example.com'])
    assert.equal((await ask('open', { email: typed })).groves[0].id, id);
  assert.equal((await ask('open', { email: 'somebody@example.com' })).groves.length, 0);
});

test('never keeps the email, or where anybody flew', async () => {
  const one = start();
  await one.plant();
  await one.owe({ name: 'London to New York' });
  const kept = JSON.stringify([one.rows('groves'), one.rows('tab')]);
  assert.ok(!/someone|example|London|New York/i.test(kept));
  assert.match(one.rows('tab')[0].owner, /^[0-9a-f]{64}$/);
  // with another key the same email turns into something else
  const other = start({ EMAIL_KEY: 'another one' });
  await other.plant();
  assert.notEqual(other.rows('groves')[0].owner, one.rows('groves')[0].owner);
});

test('doesn’t plant twice when something is sent twice', async () => {
  const { ask, plant, owe } = start();
  const id = randomUUID();
  const [first] = (await plant({ id })).groves;
  assert.deepEqual((await plant({ id })).groves, [first]);
  const flight = randomUUID();
  await owe({ id: flight });
  assert.equal((await owe({ id: flight })).tab.length, 1);

  // the last number they sent is the one that counts, and nothing else changes
  assert.deepEqual((await plant({ id, trees: 7 })).groves, [{ ...first, trees: 7 }]);
  const { tab } = await owe({ id: flight, kind: 'drive', kg: 1659 });
  assert.deepEqual(tab.map(({ kind, kg }) => [kind, kg]), [['drive', 1659]]); // prettier-ignore

  // it's under another email now, so it isn't theirs to change
  const stranger = { email: 'stranger@example.com' };
  assert.equal((await plant({ ...stranger, id, trees: 500 })).status, 400);
  assert.equal((await owe({ ...stranger, id: flight, kg: 1 })).status, 400);
  const mine = await ask('open');
  assert.deepEqual([mine.groves[0].trees, mine.tab[0].kg], [7, 1659]);
  assert.equal((await ask('open', stranger)).groves.length, 0);
});

test('counts the trees that the charity says are paid for', async () => {
  const { plant, rows } = start();
  const id = randomUUID();
  const paid = () => rows('groves').map(({ paid }) => paid);
  const { groves } = await plant({ id });
  assert.deepEqual(paid(), [0], 'somebody’s word doesn’t count');
  assert.deepEqual((await plant({ id, paid: 5 })).groves, groves, 'nobody gets to see it');
  assert.deepEqual(paid(), [5]);
  await plant({ id });
  await plant({ id, paid: 2 });
  assert.deepEqual(paid(), [5], 'what’s paid for stays paid for');
  await plant({ paid: 3 });
  assert.deepEqual(paid().sort(), [3, 5]);
});

test('only listens to its own page', async () => {
  const { send, rows } = start();
  const from = async (Origin) => {
    const headers = { 'Content-Type': 'text/plain', ...(Origin && { Origin }) };
    const body = JSON.stringify({ email, id: randomUUID(), drawing, trees: 500 });
    return send('/api/plant', body, { headers });
  };
  for (const other of ['https://elsewhere.example', 'http://example.com', 'https://example.com:8080', 'null'])
    assert.equal((await from(other)).status, 403, other);
  assert.equal(rows('groves').length, 0);
  assert.equal((await from('https://example.com')).status, 200);
  assert.equal((await from()).status, 200, 'this isn’t a browser, so nobody was tricked into it');
});

test('names trees and waters them once a day', async () => {
  const { ask, plant } = start();
  const id = randomUUID();
  await plant({ id });
  const care = (change) => ask('care', { id, ...change });
  assert.equal((await care({ name: '  The \n Baggage ' })).groves[0].name, 'The Baggage');
  const day = (ahead) => new Date(Date.now() + ahead * DAY).toISOString().slice(0, 10);
  assert.equal((await care({ water: day(0) })).groves[0].waterings, 1);
  assert.equal((await care({ water: day(0) })).groves[0].waterings, 1);
  const [grove] = (await care({ water: day(1) })).groves; // it's tomorrow already in New Zealand
  assert.equal(grove.waterings, 2);
  assert.equal(grove.watered, day(1));
  assert.equal((await care({ water: day(0) })).groves[0].waterings, 2);
  for (const wrong of [day(40), day(-3), 'today', '2027-13-45', 5]) {
    const { status, error } = await care({ water: wrong });
    assert.equal(status, 400);
    assert.ok(error);
  }
  assert.equal((await care({ name: 'Nineteen letters ah' })).status, 400);
  assert.equal((await care({})).status, 400);
});

test('leaves other people’s trees alone', async () => {
  const { ask, plant, owe } = start();
  const id = randomUUID();
  const flight = randomUUID();
  await plant({ id });
  await owe({ id: flight });
  const stranger = { email: 'stranger@example.com' };
  await ask('care', { ...stranger, id, name: 'Mine' });
  await ask('care', { ...stranger, id, remove: true });
  await ask('care', { ...stranger, id: flight, remove: true });
  await ask('forget', stranger);
  const { groves, tab, removed } = await ask('open');
  assert.equal(groves[0].name, '');
  assert.equal(tab.length, 1);
  assert.equal(removed.length, 0);
});

test('keeps what was taken out for 30 days, and then deletes it', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2027, 0, 1) });
  const { ask, plant, owe, nightly, rows } = start();
  const [trees, flight, other] = [randomUUID(), randomUUID(), randomUUID()];
  await plant({ id: trees });
  await owe({ id: flight });
  await owe({ id: other });
  await ask('care', { id: trees, remove: true });
  let now = await ask('care', { id: flight, remove: true });
  assert.equal(now.groves.length, 0);
  assert.deepEqual(now.tab.map(({ id }) => id), [other]); // prettier-ignore
  assert.deepEqual(now.removed.map(({ id }) => id).sort(), [trees, flight].sort());
  assert.equal(now.removed.find(({ id }) => id == trees).drawing, null, 'no need to send the drawing');

  t.mock.timers.tick(29 * DAY);
  await nightly();
  now = await ask('care', { id: trees, remove: false });
  assert.equal(now.groves.length, 1);
  assert.deepEqual(JSON.parse(now.groves[0].drawing), drawing);

  t.mock.timers.tick(2 * DAY);
  assert.equal((await ask('open')).removed.length, 0);
  await nightly();
  assert.deepEqual(rows('tab').map(({ id }) => id), [other]); // prettier-ignore
  const late = await ask('care', { id: flight, remove: false });
  assert.equal(late.status, 410);
  assert.match(late.error, /for good/);
});

test('forgets everything when asked', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2027, 0, 1) });
  const { ask, plant, owe, nightly, rows } = start();
  await plant();
  await plant();
  await owe();
  await plant({ email: 'stranger@example.com' });
  const { groves, tab, removed } = await ask('forget');
  assert.deepEqual([groves.length, tab.length, removed.length], [0, 0, 3]);
  t.mock.timers.tick(31 * DAY);
  await nightly();
  assert.equal(rows('groves').length, 1, 'only the stranger’s');
  assert.equal(rows('tab').length, 0);
});

test('remembers which animals have been', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2027, 0, 1, 12) });
  const { ask, plant, rows } = start();
  const day = (ahead) => new Date(Date.now() + ahead * DAY).toISOString().slice(0, 10);
  const welcome = (details) => ask('welcome', { seen: day(0), came: [], ...details });
  assert.equal((await welcome({ came: ['pigeon'] })).book, undefined, 'nobody comes for an empty hill');
  await plant();
  assert.equal((await ask('open')).book, undefined);

  const first = Date.now();
  let { book } = await welcome({ came: ['pigeon'] });
  assert.deepEqual(book, { menu: 'seeds', seen: '2027-01-01', guests: { pigeon: first }, finds: {} });
  t.mock.timers.tick(DAY);
  ({ book } = await welcome({ came: ['jay', 'pigeon'], menu: 'water' }));
  assert.deepEqual(book.guests, { pigeon: first, jay: first + DAY }, 'it keeps the first time');
  assert.deepEqual([book.menu, book.seen], ['water', '2027-01-02']);
  ({ book } = await welcome({ seen: day(-1) }));
  assert.deepEqual([book.menu, book.seen], ['water', '2027-01-02'], 'the last visit doesn’t go back');
  assert.deepEqual((await ask('open')).book, book);
  assert.deepEqual(book.guests, { pigeon: first, jay: first + DAY });

  const stranger = { email: 'stranger@example.com' };
  assert.equal((await ask('open', stranger)).book, undefined);
  await plant(stranger);
  await welcome({ ...stranger, came: ['cat'] });
  assert.deepEqual((await ask('open')).book, book, 'everybody has their own');
  assert.equal(rows('book').length, 2);
  assert.ok(!/someone|stranger|example/.test(JSON.stringify(rows('book'))));
});

test('remembers what fell out of the tree', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2027, 0, 2, 12) });
  const { ask, plant, rows } = start();
  const find = (finds, who) => ask('find', { finds, ...who });
  const now = Date.now();
  assert.equal((await find({ twig: now })).book, undefined, 'nothing falls out of no tree');
  await plant();
  let { book } = await find({ twig: now - DAY, toast: now + DAY });
  const finds = { twig: now - DAY, toast: now };
  assert.deepEqual(book, { menu: 'seeds', seen: '', guests: {}, finds });
  await ask('welcome', { seen: '2027-01-02', came: ['pigeon'], menu: 'water' });
  ({ book } = await find({ twig: now, crop: now - 5 }));
  assert.deepEqual(book.finds, { ...finds, crop: now - 5 }, 'it keeps the first time');
  assert.deepEqual([book.menu, book.seen, book.guests], ['water', '2027-01-02', { pigeon: now }]);

  const stranger = { email: 'stranger@example.com' };
  await plant(stranger);
  await find({ piano: now }, stranger);
  assert.deepEqual((await ask('open')).book, book, 'everybody has their own');
  for (const wrong of [
    undefined,
    null,
    [],
    {},
    'twig',
    { twig: 0 },
    { twig: 'soon' },
    { 'a b': 5 },
    { '': 5 },
  ])
    assert.equal((await find(wrong)).status, 400, JSON.stringify(wrong));

  // everything that's up there fits, and there's an end to it
  const kinds = [...read('junk.js').matchAll(/^ +kind: '([^']+)'/gm)].map(([, kind]) => kind);
  assert.ok(kinds.length > 100);
  const all = Object.fromEntries(kinds.map((kind) => [kind, now]));
  const there = (await find(all)).book.finds;
  assert.deepEqual(
    kinds.filter((kind) => !there[kind]),
    [],
  );
  const made = (i) => 'x'.repeat(15) + [...`${i}`].map((n) => 'abcdefghij'[n]).join('');
  for (let lot = 0; lot < 9; lot++)
    await find(Object.fromEntries(Array.from({ length: 250 }, (_, i) => [made(250 * lot + i), now])));
  assert.ok(Math.max(...rows('book').map(({ finds }) => finds.length)) < 30000);

  await ask('forget');
  assert.equal((await ask('open')).book, undefined);
});

test('throws the guest book away together with the last of the trees', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2027, 0, 1, 12) });
  const { ask, plant, owe, nightly, rows } = start();
  const stranger = { email: 'stranger@example.com' };
  const [trees, others, flight] = [randomUUID(), randomUUID(), randomUUID()];
  await plant({ id: trees });
  await plant({ id: others });
  await owe({ id: flight });
  await plant(stranger);
  for (const who of [{}, stranger]) await ask('welcome', { ...who, seen: '2027-01-01', came: ['pigeon'] });
  const later = async (days) => {
    t.mock.timers.tick(days * DAY);
    await nightly();
  };
  await ask('care', { id: trees, remove: true });
  await later(31);
  assert.equal(rows('book').length, 2, 'there are still some left');
  await ask('care', { id: others, remove: true });
  await ask('care', { id: flight, remove: true });
  await later(29);
  assert.equal((await ask('open')).book.menu, 'seeds', 'they can still be put back');
  await later(2);
  assert.equal(rows('book').length, 1, 'only the stranger’s');
  assert.equal(rows('groves').length, 1);

  await ask('forget', stranger);
  assert.equal(rows('book').length, 0, 'whoever deletes everything doesn’t have to wait');
});

test('says so when there’s no more room', async () => {
  const { LIMITS } = await import('../server/worker.mjs');
  const { ask, plant, owe } = start();
  const ids = Array.from({ length: LIMITS.MOST_GROVES }, () => randomUUID());
  for (const id of ids) assert.equal((await plant({ id })).status, 200);
  let full = await plant();
  assert.equal(full.status, 409);
  assert.match(full.error, /no room/);
  await ask('care', { id: ids[0], remove: true });
  assert.equal((await plant()).status, 200);
  full = await ask('care', { id: ids[0], remove: false });
  assert.equal(full.status, 409);
  assert.match(full.error, /no room/);
  for (let i = 0; i < LIMITS.MOST_ON_TAB; i++) await owe();
  full = await owe();
  assert.equal(full.status, 409);
  assert.match(full.error, /holiday at home/);
  assert.equal((await ask('open')).tab.length, LIMITS.MOST_ON_TAB);
});

test('turns down nonsense', async () => {
  const { send, ask, plant, owe, rows } = start();
  const huge = { ...drawing, strokes: [Array.from({ length: 1000 }, (_, i) => [i / 7, 1.123])] };
  const nonsense = [
    ask('open', { email: 'not an email' }),
    ask('open', { email: undefined }),
    ask('open', { email: { a: 1 } }),
    ask('open', { email: `${'a'.repeat(300)}@example.com` }),
    plant({ id: 'mine' }),
    plant({ id: undefined }),
    plant({ trees: 0 }),
    plant({ trees: 1.5 }),
    plant({ trees: 501 }),
    plant({ trees: '5' }),
    plant({ paid: -1 }),
    plant({ paid: 501 }),
    plant({ paid: true }),
    plant({ drawing: undefined }),
    plant({ drawing: { strokes: [], floor: 0 } }),
    plant({ drawing: { strokes: 'a tree', floor: 0 } }),
    plant({ drawing: { strokes: [[[1, 2, 3]]], floor: 0 } }),
    plant({ drawing: { strokes: [[[1, '2']]], floor: 0 } }),
    plant({ drawing: { strokes: drawing.strokes } }),
    plant({ drawing: { strokes: [[[0, 0], [1e9, 1]]], floor: 0 } }), // prettier-ignore
    plant({ drawing: { strokes: [[[0, 0], [1, -200]]], floor: 0 } }), // prettier-ignore
    plant({ drawing: { ...drawing, floor: 1e9 } }),
    plant({ drawing: huge }),
    owe({ kg: -5 }),
    owe({ kg: 0.5 }),
    owe({ kg: 1e9 }),
    owe({ kind: 'sail' }),
    ask('care', { id: "' OR 1=1 --", remove: true }),
    ask('care', { id: randomUUID(), name: 5 }),
    ...[
      { seen: 'today' },
      { seen: '2001-01-01' },
      { seen: undefined },
      { came: undefined },
      { came: 'pigeon' },
      { came: ['dragon'] },
      { came: ['constructor'] },
      { came: Array(6).fill('jay') },
      { menu: 'cake' },
      { menu: 5 },
    ].map((wrong) => ask('welcome', { seen: new Date().toISOString().slice(0, 10), came: [], ...wrong })),
    send('/api/open', 'hello'),
    send('/api/open', '[]'),
    send('/api/open', 'null'),
    send('/api/open', ''),
  ];
  for (const [i, answer] of (await Promise.all(nonsense)).entries()) {
    assert.equal(answer.status, 400, `number ${i}: ${JSON.stringify(answer)}`);
    assert.ok(answer.error, `number ${i} says what's wrong`);
  }
  assert.equal((await send('/api/open', `"${'a'.repeat(1e6)}"`)).status, 413);
  assert.equal(rows('groves').length + rows('tab').length, 0);
});

test('has nothing else to offer', async () => {
  const { send } = start();
  const nowhere = ['/api/', '/api/nothing', '/api/open/more', '/api/constructor', '/api/toString', '/open'];
  for (const where of nowhere) assert.equal((await send(where, {})).status, 404, where);
  assert.equal((await send('/api/open', undefined, { method: 'GET', body: undefined })).status, 404);
});

test('slows people down', async () => {
  let left = 2;
  const asked = [];
  const LIMIT = {
    async limit({ key }) {
      asked.push(key);
      return { success: left-- > 0 };
    },
  };
  const { ask, plant } = start({ LIMIT });
  assert.equal((await ask('open')).status, 200);
  assert.equal((await ask('open')).status, 200);
  const third = await ask('open');
  assert.equal(third.status, 429);
  assert.match(third.error, /in a minute/);
  assert.deepEqual(new Set(asked), new Set(['192.0.2.1']));

  // planting has a limit of its own
  assert.equal((await plant()).status, 200);
  const strict = start({ PLANTING: { limit: async () => ({ success: false }) } });
  assert.equal((await strict.ask('open')).status, 200);
  assert.equal((await strict.plant()).status, 429);
});

test('knows that a whole home shares the first half of its long addresses', async () => {
  const keys = [];
  const LIMIT = {
    async limit({ key }) {
      keys.push(key);
      return { success: true };
    },
  };
  const { send } = start({ LIMIT });
  const homes = [
    ['2001:db8:1:2:a:b:c:d', '2001:db8:1:2:ffff::1', '2001:db8:1:2::'],
    ['2001:db8:1:3::1'],
    ['2001:db8::1', '2001:db8::2'],
  ];
  for (const addresses of homes)
    for (const address of addresses)
      await send('/api/open', { email }, { headers: { 'CF-Connecting-IP': address } });
  assert.deepEqual(keys, [...Array(3).fill('2001:db8:1:2'), '2001:db8:1:3', '2001:db8', '2001:db8']);
});

test('says so when the free plan has had enough for the day', async (t) => {
  t.mock.method(console, 'error', () => {});
  const enough = Error('D1_ERROR: Your account has exceeded D1’s free tier daily row write limit. Upgrade');
  const tired = { prepare: () => ({ bind: () => ({}) }), batch: () => Promise.reject(enough) };
  const { status, error } = await start({ DB: tired }).ask('open');
  assert.equal(status, 503);
  assert.match(error, /Try again tomorrow/);
  // the page says the same when it's Cloudflare that turns it away
  assert.equal(read('store.js').match(/^const TOO_BUSY = '(.+)';/m)[1], error);
});

test('keeps quiet about what broke', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  const broken = { prepare: () => ({ bind: () => ({}) }), batch: () => Promise.reject(Error('secret plan')) };
  for (const extra of [{ DB: broken }, { EMAIL_KEY: '' }]) {
    const { status, error } = await start(extra).ask('open');
    assert.equal(status, 500);
    assert.match(error, /Something broke on our side/);
  }
  assert.equal(log.mock.callCount(), 2);
  assert.match(log.mock.calls[0].arguments[0], /secret plan/, 'it does go in the log');
  assert.ok(!log.mock.calls.some(({ arguments: [line] }) => line.includes('someone')), 'without the email');
});

test('has the same limits as the page', async () => {
  const { LIMITS } = await import('../server/worker.mjs');
  const page = read('store.js') + read('shaders.js') + read('scene.js') + read('state.js');
  for (const [name, limit] of Object.entries(LIMITS)) {
    const there = page.match(new RegExp(`^const ${name} = (\\d+);`, 'm'))?.[1];
    assert.equal(Number(there), limit, name);
  }
  const { MENU, GUESTS } = await import('../server/worker.mjs');
  const animals = new Function(`${read('animals.js')}; return { MENU, VISITORS }`)();
  assert.deepEqual(MENU, Object.keys(animals.MENU));
  assert.deepEqual(GUESTS.toSorted(), animals.VISITORS.map(({ kind }) => kind).toSorted());
});
