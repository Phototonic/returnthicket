'use strict';

// Where your thicket is kept: on the server, or in this browser when there isn't one. Both sides answer
// with the whole thicket, so the page never has to work out what changed.

// The page has no server when it's opened straight from a folder.
const SERVER = location.protocol == 'file:' ? '' : '/api/';

// server/worker.mjs has the same limits.
const LONGEST_NAME = 18; // so it still fits on the tag
const LONGEST_DRAWING = 60000; // as text
const MOST_TREES = 500; // in one go
const MOST_ON_TAB = 200;
const DAYS_KEPT = 30; // after something has been taken out
const DAY = 24 * 60 * 60 * 1000; // in milliseconds

// The guest book: what's on the menu for the animals, the last day you looked in, and when each kind of
// visitor first came.
const newBook = () => ({ menu: 'seeds', seen: '', guests: {} });

// The same email has to open the same thicket, however it was typed.
const tidy = (email) => email.normalize('NFKC').trim().toLowerCase();
const isEmail = (email) => email.length < 255 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

// Something that went wrong, in words that can go on the page.
class Trouble extends Error {}

const NO_ROOM = {
  trees: `That’s ${MOST_GROVES} lots of trees, and this thicket has no room for more. Good problem to have.`,
  flights: `That’s ${MOST_ON_TAB} things on one tab. Consider a holiday at home.`,
};

// Everything you add gets its own. Browsers only have the first kind on secure pages, which is the only
// place there's a server that minds.
const newId = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

/* ---------- on the server ---------- */

async function askServer(what, details) {
  let answer;
  try {
    answer = await fetch(SERVER + what, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(details),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Trouble('That didn’t get through. Check your connection and try again.');
  }
  const result = await answer.json().catch(() => ({}));
  if (!answer.ok) throw new Trouble(result.error ?? 'Something broke on our side. Try again in a minute.');
  for (const grove of result.groves) grove.drawing = JSON.parse(grove.drawing);
  return result;
}

/* ---------- in this browser ---------- */

const SHED = 'return-thicket-trees';
let shed = {}; // stays empty in browsers that don't allow saving, until something is planted

function askBrowser(what, { email, id, ...details }) {
  try {
    shed = JSON.parse(localStorage.getItem(SHED)) ?? shed;
  } catch {
    // some browsers don't allow it
  }
  const now = Date.now();
  const kept = (thing) => !thing.removed || now - thing.removed < DAYS_KEPT * DAY;
  // these are copies, so nothing sticks if there turns out to be no room
  const groves = structuredClone(shed[email]?.groves ?? []).filter(kept);
  const tab = structuredClone(shed[email]?.tab ?? []).filter(kept);
  let book = structuredClone(shed[email]?.book ?? newBook());
  const all = [...groves, ...tab];
  const one = all.find((thing) => thing.id == id);
  const there = (list) => list.filter((thing) => !thing.removed);

  if (what == 'plant' && !one)
    groves.push({ id, ...details, planted: now, name: '', waterings: 0, watered: '', removed: null });
  if (what == 'owe' && !one) tab.push({ id, ...details, added: now, removed: null });
  if (what == 'care' && one) {
    const { name, water, remove } = details;
    if (name != undefined) one.name = name;
    if (water > one.watered) Object.assign(one, { waterings: one.waterings + 1, watered: water });
    if (remove != undefined) one.removed = remove ? now : null;
  }
  if (what == 'care' && !one) throw new Trouble('Too late. That was deleted for good.');
  if (what == 'welcome' && groves.length) {
    const { seen, menu, came } = details;
    book.menu = menu ?? book.menu;
    if (seen > book.seen) book.seen = seen;
    for (const kind of came) book.guests[kind] ??= now;
  }
  if (what == 'forget') {
    for (const thing of all) thing.removed ??= now;
    book = newBook();
  }
  if (there(groves).length > MOST_GROVES) throw new Trouble(NO_ROOM.trees);
  if (there(tab).length > MOST_ON_TAB) throw new Trouble(NO_ROOM.flights);

  if (groves.length || tab.length) shed[email] = structuredClone({ groves, tab, book });
  else delete shed[email];
  try {
    localStorage.setItem(SHED, JSON.stringify(shed));
  } catch (error) {
    if (error.name == 'QuotaExceededError') throw new Trouble('This browser has no room left for more.');
    // otherwise it just isn't allowed, and then it only lasts until the page closes
  }
  const removed = [...groves, ...tab].filter((thing) => thing.removed);
  return { now, groves: there(groves), tab: there(tab), removed, book };
}

/* ---------- the six things you can ask for ---------- */

// Somebody who scribbles for minutes loses every other point of it, until what's left can be kept.
function shorten({ strokes, floor }) {
  for (let i = 0; i < 9 && JSON.stringify(strokes).length > LONGEST_DRAWING - 100; i++)
    strokes = strokes.map((line) => line.filter((_, n) => n % 2 == 0));
  return { strokes, floor };
}

// One at a time, so that an old answer can't arrive after a newer one.
let asked = null;
function send(what, details) {
  const answer = Promise.allSettled([asked]).then(() => (SERVER ? askServer : askBrowser)(what, details));
  asked = answer;
  return answer;
}

const store = {
  open: (email) => send('open', { email }),
  // drawing: { strokes, floor }, where floor is how high the ground was under the tree
  plant: (email, id, drawing, trees) => send('plant', { email, id, drawing: shorten(drawing), trees }),
  // kind: fly, drive or live. Not which flight it was, only what it weighed
  owe: (email, id, kind, kg) => send('owe', { email, id, kind, kg }),
  // change: { name }, { water: '2027-01-31' }, or { remove: true or false }, which works for the tab too
  care: (email, id, change) => send('care', { email, id, ...change }),
  // seen: today's date. came: the kinds of visitors who are new today. menu: only if it's changing
  welcome: (email, { seen, came, menu }) => send('welcome', { email, seen, came, menu }),
  forget: (email) => send('forget', { email }),
};

/* ---------- what never leaves this browser ---------- */

const LOGIN = 'return-thicket-email';
const ROUTES = 'return-thicket-routes'; // what each thing on the tab was, by its id

const recallText = (key) => {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
};
const keepText = (key, text) => {
  try {
    if (text) localStorage.setItem(key, text);
    else localStorage.removeItem(key);
  } catch {
    // then you have to type it again next time
  }
};

let routes = {};
try {
  routes = JSON.parse(recallText(ROUTES) || '{}');
} catch {
  // it isn't ours, so leave it out
}
function keepRoute(id, name) {
  routes[id] = name;
  keepText(ROUTES, JSON.stringify(routes));
}
function keepOnlyRoutes(ids) {
  routes = Object.fromEntries(Object.entries(routes).filter(([id]) => ids.includes(id)));
  keepText(ROUTES, Object.keys(routes).length ? JSON.stringify(routes) : '');
}
const nameOnTab = ({ id, kind }) =>
  routes[id] ?? { fly: 'A return flight', drive: '10,000 km of driving', live: 'A year of living' }[kind];
