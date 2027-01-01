'use strict';

// What the tests of the thicket have in common: opening one in a real browser, on any day you like.

const fs = require('node:fs');
const path = require('node:path');
const { open, step } = require('./browser.js');

const DAY = 24 * 60 * 60 * 1000;
const YEAR = 365.25 * DAY;
const read = (name) => fs.readFileSync(path.join(__dirname, '..', 'public', 'js', name), 'utf8');
const DOODLES = new Function(`${read('tree.js')}; return DOODLES`)();
const VISITORS = new Function(`${read('animals.js')}; return VISITORS`)();

// Until you're in your thicket and it's known what's there.
const arrive = (page) =>
  page.waitForFunction(() => document.body.matches('.thicket:not(.waiting)'), null, { polling: 50 });
const say = (page, words) =>
  page.waitForFunction((words) => document.body.innerText.includes(words), words, { polling: 50 });

// Until every animal that's new has got here and said its piece. Nobody goes off for a bit after that.
const settle = (page) =>
  page.evaluate(() => {
    yard.stir = Infinity;
    const busy = () => yard.talker || yard.news || nextOne() || yard.here.some(({ trip }) => trip < 1);
    for (let t = 0; t < 200 && (t < 1.5 || busy()); t += 1 / 20) tick(1 / 20);
    tick(1 / 20);
    render();
  });

// Puts the page's clock on another time. later() puts it forward by that many milliseconds, and so does
// "?later=" in the address.
const clock = (time) => `{
  const Real = Date;
  let ahead = ${time} - Real.now() + Number(new URLSearchParams(location.search).get('later'));
  Date = class extends Real {
    constructor(...when) {
      super(...(when.length ? when : [Real.now() + ahead]));
    }
    static now() {
      return Real.now() + ahead;
    }
  };
  window.later = (time) => (ahead += time);
}`;

// Looks in again, that long after the first time.
async function comeBack(page, time) {
  const address = new URL(page.url());
  address.searchParams.set('later', time);
  await page.goto(address.href);
  await arrive(page);
  await step(page, 4);
  await settle(page);
}

// Opens a thicket that has been growing for a while. Every grove can have its own years. Two animals
// came just now, so nobody new turns up for hours, unless "guests" says who came and how many days ago.
// "routes" is what this browser calls the flights on the tab, such as "London to New York". "now" is the
// time to open it, and otherwise it's just always daytime.
async function visit({
  groves,
  tab = [],
  routes = [],
  guests = { pigeon: 0, jay: 0 },
  menu = 'seeds',
  away = 0,
  now,
  ...options
}) {
  const start = now ?? Date.now();
  const nothing = { trees: 1, name: '', waterings: 0, watered: '', removed: null };
  const day = new Date(start - away * DAY).toLocaleDateString('sv', { timeZone: 'Europe/London' });
  const came = Object.entries(guests).map(([kind, days]) => [kind, start - days * DAY]);
  const kept = {
    groves: groves.map(({ years = 0, doodle = 0, ...rest }, i) => ({
      ...nothing,
      id: `grove ${i}`,
      drawing: { strokes: DOODLES[doodle], floor: 0 },
      planted: start - years * YEAR,
      ...rest,
    })),
    tab: tab.map((kg, i) => ({ id: `flight ${i}`, kind: 'fly', kg, added: start, removed: null })),
    book: { menu, seen: came.length ? day : '', guests: Object.fromEntries(came) },
  };
  const page = await open({ prepare: now && clock(now), night: now ? null : false, ...options });
  // Not before the page has loaded. Chrome can lose what a page from a folder keeps in its first moments
  const names = Object.fromEntries(routes.map((name, i) => [`flight ${i}`, name]));
  await page.evaluate(
    ([kept, names]) => {
      localStorage.setItem('return-thicket-trees', JSON.stringify({ 'someone@example.com': kept }));
      localStorage.setItem('return-thicket-routes', JSON.stringify(names));
      logIn('someone@example.com');
    },
    [kept, names],
  );
  await page.click('#mine');
  await arrive(page);
  await step(page, 4);
  // one of them is always late
  await page.evaluate(() => {
    for (let t = 0; t < 15 && yard.here.some(({ trip }) => trip < 1); t += 1 / 20) tick(1 / 20);
    render();
  });
  return page;
}

module.exports = { DAY, VISITORS, arrive, clock, comeBack, say, settle, visit };
