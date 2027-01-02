'use strict';

// Where your thicket is kept: on the server, or in this browser when there isn't one. Both sides answer
// with the whole thicket, so the page never has to work out what changed.

// The page has no server when it's opened straight from a folder.
const SERVER = location.protocol == 'file:' ? '' : '/api/';

// server/worker.mjs has the same limits.
const LONGEST_NAME = 18; // so it still fits on the tag
const LONGEST_ROUTE = 120;
const LONGEST_DRAWING = 20000; // as text
const MOST_TREES = 500; // in one go
const MOST_ON_TAB = 200;
const DAYS_KEPT = 30; // after something has been taken out

// The guest book: what's on the menu for the animals, the last day you looked in, and when each kind of
// visitor first came. Also when each kind of thing first fell out of your tree.
const newBook = () => ({ menu: 'seeds', seen: '', guests: {}, finds: {} });

// The same email has to open the same thicket, however it was typed.
const tidy = (email) => email.normalize('NFKC').trim().toLowerCase();
const isEmail = (email) => email.length < 255 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

// Something that went wrong, in words that can go on the page.
class Trouble extends Error {}

const NO_ROOM = {
  trees: `That’s ${MOST_GROVES} lots of trees, and this thicket has no room for more. Good problem to have.`,
  flights: `That’s ${MOST_ON_TAB} things on one tab. Consider a holiday at home.`,
};

// server/worker.mjs says the same when the database has had enough.
const TOO_BUSY = 'Too many visitors today, so the server has clocked off. Try again tomorrow.';

// Everything you add gets its own. This is crypto.randomUUID(), which only exists on secure pages.
const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0'))
    .join('')
    .replace(/(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-');

/* ---------- on the server ---------- */

async function askServer(what, details) {
  const patience = new AbortController();
  const timer = setTimeout(() => patience.abort(), 15000);
  let answer;
  let text;
  try {
    answer = await fetch(SERVER + what, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(details),
      signal: patience.signal,
    });
    text = await answer.text();
  } catch {
    throw new Trouble('That didn’t get through. Check your connection and try again.');
  } finally {
    clearTimeout(timer);
  }
  let result;
  try {
    result = JSON.parse(text);
  } catch {
    // It's a page of Cloudflare's. Error 1027 means that the free plan has had enough for one day.
    if (/error (code:? )?1027/i.test(text)) throw new Trouble(TOO_BUSY);
  }
  if (!result?.groves)
    throw new Trouble(result?.error ?? 'Something broke on our side. Try again in a minute.');
  for (const grove of result.groves) grove.drawing = JSON.parse(grove.drawing);
  return result;
}

/* ---------- in this browser ---------- */

const SHED = 'return-thicket-trees';
let shed = {}; // stays empty in browsers that don't allow saving, until something is planted

function askBrowser(what, { email, id, paid, ...details }) {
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
  let book = { ...newBook(), ...structuredClone(shed[email]?.book) };
  const all = [...groves, ...tab];
  const one = all.find((thing) => thing.id == id);
  const there = (list) => list.filter((thing) => !thing.removed);

  // the same id again is somebody trying again, maybe with another number
  if (what == 'plant' && one) Object.assign(one, { trees: details.trees, removed: null });
  if (what == 'owe' && one) Object.assign(one, { ...details, removed: null });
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
  if (what == 'recall') for (const thing of tab) thing.route ||= details.routes[thing.id] ?? '';
  if (what == 'welcome' && groves.length) {
    const { seen, menu, came } = details;
    book.menu = menu ?? book.menu;
    if (seen > book.seen) book.seen = seen;
    for (const kind of came) book.guests[kind] ??= now;
  }
  if (what == 'find' && groves.length) book.finds = { ...details.finds, ...book.finds };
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

/* ---------- the eight things you can ask for ---------- */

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
  // paid: how many trees the charity's checkout says are paid for
  plant: (email, id, drawing, trees, paid = 0) => send('plant', { email, id, drawing, trees, paid }),
  // kind: fly, drive or live. route: which flight it was, such as "London to New York, one way"
  owe: (email, id, kind, kg, route) =>
    send('owe', { email, id, kind, kg, route: route.slice(0, LONGEST_ROUTE) }),
  // routes: the same for the ones that are on the tab without it, by their ids
  recall: (email, routes) => send('recall', { email, routes }),
  // change: { name }, { water: '2027-01-31' }, or { remove: true or false }, which works for the tab too
  care: (email, id, change) => send('care', { email, id, ...change }),
  // seen: today's date. came: the kinds of visitors who are new today. menu: only if it's changing
  welcome: (email, { seen, came, menu }) => send('welcome', { email, seen, came, menu }),
  // finds: when each kind of thing first fell out of the tree, for the ones that are new
  find: (email, finds) => send('find', { email, finds }),
  forget: (email) => send('forget', { email }),
};

/* ---------- what this browser remembers ---------- */

const LOGIN = 'return-thicket-email';
const ROUTES = 'return-thicket-routes'; // which flight each thing on the tab was, by its id
const BASKET = 'return-thicket-basket'; // the trees somebody has gone off to pay for. See cards.js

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

// The server keeps these too, but not for flights from before it did. Those only go there if you say so.
// Names of what has been taken off the tab are in brackets. They're needed as long as it can be put back.
const routes = {};
// Another tab may have added some in the meantime.
function readRoutes() {
  try {
    Object.assign(routes, JSON.parse(recallText(ROUTES)));
  } catch {
    // there's nothing there, or it isn't ours
  }
}
readRoutes();
function keepRoute(id, name) {
  readRoutes();
  routes[id] = name;
  keepText(ROUTES, JSON.stringify(routes));
}
function keepOnlyRoutes(tab, removed) {
  readRoutes();
  for (const { id, route } of [...tab, ...removed]) if (route) routes[id] = route;
  const isIn = (list, id) => list.some((thing) => thing.id == id);
  for (const [id, kept] of Object.entries(routes)) {
    const [name] = [kept].flat();
    if (isIn(tab, id)) routes[id] = name;
    else if (isIn(removed, id)) routes[id] = [name];
    else delete routes[id];
  }
  keepText(ROUTES, Object.keys(routes).length ? JSON.stringify(routes) : '');
}
const isOnTab = (name) => Object.values(routes).includes(name);
const nameOnTab = (thing) => {
  const trip = tripOf(thing);
  if (trip) return routeName(trip);
  return { fly: 'A flight', drive: '10,000 km of driving', live: 'A year of living' }[thing.kind];
};
// Flights that only this browser knows about, and the server doesn't.
function onlyHere() {
  if (!SERVER) return {};
  const list = thicket.tab.filter((thing) => !thing.route && tripOf(thing));
  return Object.fromEntries(list.map((thing) => [thing.id, routes[thing.id]]));
}
