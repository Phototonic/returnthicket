'use strict';

// What the tests of the page have in common: opening it in a real browser, and using it like a visitor.
// Needs Playwright once: npm install, then npx playwright install chromium

const { after, before } = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const { standInForTheShop } = require('./shop.js');

const address = pathToFileURL(path.join(__dirname, '..', 'public', 'index.html')).href;

// How many pages to have open at once. There's no graphics card to help, so each of them keeps a core busy.
const AT_ONCE = Math.min(4, os.availableParallelism());

let browser;

before(async () => {
  const args = [
    // draws without a graphics card, so it gives the same result on any computer
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    // can't find any other website, or ask a proxy for it, so nothing the tests do ever ends up at a real one
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost',
    '--no-proxy-server',
  ];
  browser = await chromium.launch({ args });
});
after(() => browser?.close());

// Opens the page with its clock stopped, so nothing depends on how fast this computer is.
// Use step() to move time on. Any script error fails the test when it calls page.done(). The page gets dark
// at night and bare in winter. So here it's a summer's day, or a summer's night with "night", or null leaves
// it to the page's own clock. Only with "fades" do the opening and the fades between the views take any time.
// There's no weather either, unless "weather" is what the server says about it, or null to leave that to the
// page as well. And it's no tree in particular, unless "tree" is the code of a place in natives.js, or null for
// the one that belongs to the clock. Nothing falls out of it without being shaken, except with "hints".
async function open({
  width = 1280,
  height = 800,
  clockRuns = false,
  fades = false,
  night = false,
  weather: report,
  tree = 'none',
  hints = false,
  prepare,
  context,
  where = address,
  ...options
} = {}) {
  if (!context) {
    context = await browser.newContext({
      viewport: { width, height },
      locale: 'en-GB',
      timezoneId: 'Europe/London',
      ...options,
    });
    context.setDefaultTimeout(120000); // a slow or crowded computer can take its time
    await standInForTheShop(context);
  }
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (line) => {
    // see public/_headers
    if (line.text().includes('Content Security Policy')) errors.push(line.text());
  });
  if (!clockRuns) await page.addInitScript(() => (window.requestAnimationFrame = () => 0));
  if (!fades)
    await page.addInitScript(() => {
      document.startViewTransition = undefined;
      const { animate } = Element.prototype;
      Element.prototype.animate = function (...how) {
        const one = animate.apply(this, how);
        one.finish();
        return one;
      };
    });
  if (report === undefined)
    await page.addInitScript(() => {
      // or it starts to make something up after a while
      addEventListener('DOMContentLoaded', () => typeof weather == 'object' && (weather.left = Infinity));
    });
  if (!hints)
    await page.addInitScript(() => {
      // or something falls out of the tree by itself, to show that it can
      addEventListener('DOMContentLoaded', () => typeof shaking == 'object' && (shaking.idle = -Infinity));
    });
  if (report)
    await page.route('**/api/weather*', (route) => {
      if (typeof report == 'function') report(route);
      else route.fulfill({ json: report });
    });
  if (prepare) await page.addInitScript(prepare);
  const url = new URL(where);
  if (tree) url.searchParams.set('tree', tree);
  await page.goto(url.href);
  if (night != null)
    await page.evaluate((night) => {
      isNight = () => night;
      if (!gl) return;
      goToSeason(1, true);
      tick(0);
    }, night);
  await page.evaluate(() => document.fonts.ready);
  page.done = async () => {
    assert.deepEqual(errors, []);
    await context.close();
  };
  return page;
}

const step = (page, seconds) =>
  page.evaluate((seconds) => {
    for (let t = 0; t < seconds; t += 1 / 20) tick(1 / 20);
    render();
  }, seconds);

const look = (page) =>
  page.evaluate(() => ({
    big: $('big').textContent,
    sub: $('sub').textContent,
    go: $('go').textContent,
    live: $('live').textContent,
    undo: !$('undo').hidden,
    dial: !$('dial').classList.contains('off'),
    mode: state.mode,
    lines: state.strokes.length,
    height: state.tree?.height,
    settled: state.settled % 4,
    heading: state.heading % 4,
  }));

const flight = (page) => page.evaluate(() => [state.from.name, state.to.name]);

// picks a city by typing it into the card
async function pick(page, end, city) {
  await page.click(`#${end}`);
  await page.fill('#search', city);
  await page.press('#search', 'Enter');
}

const setSlider = (page, value) =>
  page.$eval(
    '#many',
    (slider, value) => {
      slider.value = value;
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.dispatchEvent(new Event('change', { bubbles: true }));
    },
    value,
  );

async function draw(page, lines) {
  for (const [first, ...rest] of lines) {
    await page.mouse.move(...first);
    await page.mouse.down();
    for (const point of rest) await page.mouse.move(...point, { steps: 2 });
    await page.mouse.up();
  }
}

const loop = (x, y, rx, ry) =>
  Array.from({ length: 33 }, (_, i) => {
    const t = (i / 32) * 2 * Math.PI;
    return [x + rx * Math.cos(t), y - ry * Math.sin(t)];
  });

// two wobbly trunk lines and a crown, in page pixels
const doodle = [
  [
    [627, 573],
    [632, 497],
    [624, 419],
  ],
  [
    [658, 575],
    [650, 497],
    [656, 414],
  ],
  loop(640, 305, 146, 114),
];

module.exports = { AT_ONCE, doodle, draw, flight, look, loop, open, pick, setSlider, step };
