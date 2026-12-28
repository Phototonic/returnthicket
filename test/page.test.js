'use strict';

// Opens the real page in a browser and tries every control.
// Needs Playwright once: npm install, then npx playwright install chromium

const { after, before, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const address = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
let browser;

before(async () => {
  // draws without a graphics card, so it gives the same result on any computer
  const args = [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
  ];
  browser = await chromium.launch({ args });
});
after(() => browser?.close());

// Opens the page with its clock stopped, so nothing depends on how fast this computer is.
// Use step() to move time on. Any script error fails the test when it calls page.done().
async function open({ width = 1280, height = 800, clockRuns = false, prepare, context, ...options } = {}) {
  context ??= await browser.newContext({
    viewport: { width, height },
    locale: 'en-GB',
    timezoneId: 'Europe/London',
    ...options,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  if (!clockRuns) await page.addInitScript(() => (window.requestAnimationFrame = () => 0));
  if (prepare) await page.addInitScript(prepare);
  await page.goto(address);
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
    settled: state.settled,
    heading: state.heading,
  }));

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

describe('the page', { concurrency: 4 }, () => {
  it('grows a tree by itself and gives an answer', async () => {
    const page = await open();
    let now = await look(page);
    assert.equal(now.mode, 'grow');
    assert.match(now.big, /^20\d\d$/);
    assert.match(now.sub, /^\d+% soaked up$/);
    await step(page, 9);
    now = await look(page);
    assert.equal(now.mode, 'grown');
    assert.match(now.big, /^Paid off in 20\d\d$/);
    assert.match(now.sub, /^One tree\. \d+ years\. All for \d+ hours on a plane\.$/);
    assert.ok(now.dial);
    assert.ok(now.live.startsWith(now.big), 'the answer is read out');
    await page.done();
  });

  it('does the same with its own clock running', async () => {
    const page = await open({ width: 390, height: 640, clockRuns: true });
    await page.waitForFunction(() => /^Paid off in 20\d\d$/.test($('big').textContent), null, {
      timeout: 40000,
    });
    await page.done();
  });

  it('lets you draw, undo, grow, skip and come back later', async () => {
    const page = await open();
    await step(page, 9);
    const { height } = await look(page);

    await draw(page, doodle.slice(0, 1));
    let now = await look(page);
    assert.deepEqual([now.mode, now.lines, now.undo, now.dial], ['draw', 1, true, false]);
    await page.click('#undo');
    now = await look(page);
    assert.deepEqual(
      [now.mode, now.height],
      ['grown', height],
      'undoing the only line brings the old tree back',
    );

    await page.click('#go');
    now = await look(page);
    assert.deepEqual([now.mode, now.big, now.undo], ['empty', 'Your turn', true]);
    await draw(page, doodle);
    assert.equal((await look(page)).lines, 3);
    await page.keyboard.press('Control+z');
    assert.equal((await look(page)).lines, 2);
    await draw(page, doodle.slice(2));

    await page.click('#go');
    assert.equal((await look(page)).mode, 'grow');
    await step(page, 2);
    await page.click('#go');
    now = await look(page);
    assert.equal(now.mode, 'grown');
    assert.match(now.big, /^(Paid off in|Covers) /);
    assert.equal(now.go, 'Draw another');

    const again = await open({ context: page.context() });
    const later = await look(again);
    assert.deepEqual([later.mode, later.go, later.big], ['grown', 'Draw another', now.big]);
    await page.done();
    await again.done();
  });

  it('grows a tree you can see from a small shape high in the sky', async () => {
    const page = await open();
    await step(page, 9);
    await draw(page, [loop(800, 210, 22, 16)]);
    await page.click('#go');
    await step(page, 10);
    const green = await page.evaluate(() => {
      render();
      const pixels = new Uint8Array(20 * 20 * 4);
      gl.readPixels(
        790 * view.dpr,
        canvas.height - 220 * view.dpr,
        20,
        20,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        pixels,
      );
      let count = 0;
      for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 1] > pixels[i]) count++;
      return count / 400;
    });
    assert.ok(green > 0.6, `only ${green * 100}% of the drawing has leaves on it`);
    await page.done();
  });

  it('changes the season when you tap the sun, and nothing when you tap the sky', async () => {
    const page = await open();
    await step(page, 9);
    await page.mouse.click(640, 300);
    let now = await look(page);
    assert.deepEqual([now.mode, now.heading], ['grown', 1]);
    await page.mouse.click(...(await page.evaluate(() => view.sun.slice(0, 2))));
    await step(page, 3);
    now = await look(page);
    assert.deepEqual([now.mode, now.settled], ['grown', 2]);
    await page.done();
  });

  it('never makes more trees take longer', async () => {
    const page = await open();
    await step(page, 9);
    const years = [];
    for (let i = 0; i <= 16; i++) {
      await setSlider(page, i);
      const { big, sub } = await look(page);
      years.push(+big.match(/^Paid off in (\d+)$/)[1]);
      if (i)
        assert.match(
          sub,
          /^\d+ trees\. \d+ years?\. [\d.,]+\s(square\smetres|tennis\scourts|football\spitches) of land\.$/,
        );
    }
    assert.deepEqual(
      years,
      [...years].sort((a, b) => b - a),
    );
    assert.ok(years[0] > years[16]);

    // the example in the README
    for (const [trees, wait] of [
      [1, 39],
      [10, 15],
      [100, 6],
    ]) {
      await setSlider(page, await page.evaluate((trees) => MANY.indexOf(trees), trees));
      assert.match((await look(page)).sub, new RegExp(`^(One tree|${trees} trees)\\. ${wait} years\\.`));
    }
    await setSlider(page, 16);

    await page.focus('#many');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.$eval('#many', (slider) => slider.getAttribute('aria-valuetext')), '300 trees');
    await page.done();
  });

  it('has the right words for every question and every size of tree', async () => {
    const page = await open();
    const plant = async (lines) => {
      if ((await look(page)).mode == 'grown') await page.click('#go');
      await draw(page, lines);
      await page.click('#go');
      await step(page, 9);
    };
    const answer = async (what, places = {}) => {
      await page.selectOption('#what', what);
      for (const id in places) await page.selectOption(`#${id}`, places[id]);
      return (await look(page)).sub;
    };
    await step(page, 9);

    await plant([doodle[0], loop(640, 335, 190, 150)]);
    assert.match(await answer('fly', { from: 'Edinburgh', to: 'Glasgow' }), /All for 1 hour on a plane\.$/);
    assert.match(await answer('drive'), /All for 10,000 km in a car\.$/);
    assert.match(await answer('live', { land: 'India' }), /All for one person’s year\.$/);

    await plant([doodle[0], loop(640, 380, 80, 70)]);
    assert.match(
      await answer('fly', { from: 'London', to: 'Sydney' }),
      /^By 20\d\d it gets you [\d,]+ km\. Bring a parachute\.$/,
    );
    assert.match(await answer('drive'), /^By 20\d\d it gets you [\d,]+ km\. Bring good shoes\.$/);
    assert.match(
      await answer('live', { land: 'United Kingdom' }),
      /^By 20\d\d it gets you to \d+\s(January|February|March)\. Then hold your breath\.$/,
    );

    const twig = [
      [640, 573],
      [642, 535],
      [640, 505],
    ];
    await plant([twig]);
    assert.match(
      await answer('fly', { from: 'London', to: 'Sydney' }),
      /^That’s a twig\. It’s good for \d+ minutes? of the flight\.$/,
    );
    assert.match(await answer('drive'), /^That’s a twig\. It gets you [\d.]+ km down the road\.$/);
    assert.match(
      await answer('live', { land: 'India' }),
      /^That’s a twig\. It gets you \d+ (hour|day)s? into the year\.$/,
    );
    await page.done();
  });

  it('never flies you from a city to itself', async () => {
    const page = await open();
    await page.selectOption('#from', 'New York');
    assert.equal(await page.$eval('#to', (menu) => menu.value), 'London');
    await page.selectOption('#from', 'London');
    assert.equal(await page.$eval('#to', (menu) => menu.value), 'New York');
    await page.done();
  });

  it('opens and closes "How it works"', async () => {
    const page = await open();
    const isOpen = () => page.$eval('#sums', (box) => box.open);
    for (const close of [
      () => page.keyboard.press('Escape'),
      () => page.click('#shut'),
      () => page.mouse.click(20, 400), // outside it
    ]) {
      await page.click('#why');
      assert.ok(await isOpen());
      await close();
      assert.ok(!(await isOpen()));
    }
    await page.done();
  });

  it('saves a picture', async () => {
    const page = await open({ width: 900, height: 700, deviceScaleFactor: 2 });
    await step(page, 9);
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#save')]);
    assert.equal(download.suggestedFilename(), 'my-tree.png');
    const file = fs.readFileSync(await download.path());
    assert.equal(file.toString('latin1', 1, 4), 'PNG');
    assert.deepEqual([file.readUInt32BE(16), file.readUInt32BE(20)], [1800, 1400]);
    const colours = await page.evaluate(async (data) => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
      const pen = new OffscreenCanvas(image.width, image.height).getContext('2d');
      pen.drawImage(image, 0, 0);
      return new Set(new Uint32Array(pen.getImageData(0, 0, image.width, image.height).data.buffer)).size;
    }, file.toString('base64'));
    assert.ok(colours > 2000, `the picture has only ${colours} colours, so something is missing`);
    await page.done();
  });

  it('works with only a keyboard, and without movement for people who ask for that', async () => {
    const page = await open({ reducedMotion: 'reduce' });
    assert.equal((await look(page)).mode, 'grown', 'the answer is there at once');
    const reached = new Set();
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      reached.add(await page.evaluate(() => document.activeElement.id));
    }
    for (const id of ['sun', 'what', 'from', 'to', 'why', 'save', 'many', 'go'])
      assert.ok(reached.has(id), `the Tab key never gets to #${id}`);
    await page.focus('#sun');
    await page.keyboard.press('Enter');
    assert.equal((await look(page)).settled, 2);
    await page.focus('#go');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    const now = await look(page);
    assert.equal(now.mode, 'grown');
    assert.ok(now.lines > 0);
    await page.done();
  });

  it('guesses where you live', async () => {
    const guess = async (options) => {
      const page = await open(options);
      const places = await page.evaluate(() => ['from', 'to', 'land'].map((id) => $(id).value));
      await page.done();
      return places;
    };
    assert.deepEqual(await guess({ timezoneId: 'America/New_York', locale: 'en-US' }), [
      'New York',
      'London',
      'United States',
    ]);
    assert.deepEqual(await guess({ timezoneId: 'Europe/Dublin', locale: 'en-IE' }), [
      'Dublin',
      'New York',
      'Ireland',
    ]);
    assert.deepEqual(await guess({ timezoneId: 'Asia/Kolkata', locale: 'xx' }), [
      'London',
      'New York',
      'United Kingdom',
    ]);
  });

  it('copes when the browser remembers nothing, or nonsense', async () => {
    const blocked = await open({
      prepare: () =>
        Object.defineProperty(window, 'localStorage', {
          get() {
            throw Error('blocked');
          },
        }),
    });
    await step(blocked, 9);
    assert.equal((await look(blocked)).mode, 'grown');
    await blocked.done();

    for (const nonsense of [
      '{"mine":true,"strokes":[[["x"]]],"what":"zzz","many":"9e9"}',
      '[]',
      '7',
      'null',
      '{',
    ]) {
      const page = await open({
        prepare: `localStorage.setItem('long-haul-1', ${JSON.stringify(nonsense)})`,
      });
      await step(page, 9);
      const now = await look(page);
      assert.equal(now.mode, 'grown', nonsense);
      assert.match(now.big, /^Paid off in/, nonsense);
      await page.done();
    }
  });

  it('says so when there are no graphics', async () => {
    const page = await open({
      prepare: () => {
        const real = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
          return kind == 'webgl2' ? null : real.call(this, kind, ...rest);
        };
      },
    });
    assert.equal((await look(page)).big, 'No WebGL here');
    assert.ok(!(await page.isVisible('#go')));
    assert.ok(await page.isVisible('#why'));
    await page.done();
  });

  for (const [width, height] of [
    [360, 640],
    [390, 844],
    [844, 390],
    [768, 1024],
    [1280, 800],
    [1920, 1080],
  ])
    it(`fits a ${width} by ${height} screen`, async () => {
      const page = await open({ width, height, colorScheme: width == 390 ? 'dark' : 'light' });
      await step(page, 9);
      await setSlider(page, 14);
      const longest = (id) =>
        page.$eval(`#${id}`, (menu) =>
          [...menu.options].sort((a, b) => b.text.length - a.text.length).map((o) => o.value),
        );
      const [from, to] = await longest('from');
      const [land] = await longest('land');
      const questions = [
        ['fly', { from, to }],
        ['drive', {}],
        ['live', { land }],
      ];
      for (const [what, places] of questions) {
        await page.selectOption('#what', what);
        for (const id in places) await page.selectOption(`#${id}`, places[id]);
        const problems = await page.evaluate(() => {
          const ids = ['head', 'big', 'sub', 'count', 'many', 'why', 'save', 'go'];
          const boxes = ids.map((id) => [id, $(id).getBoundingClientRect()]);
          const found = [];
          boxes.forEach(([id, a], i) => {
            if (a.left < -1 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1)
              found.push(`${id} is off the page`);
            for (const [other, b] of boxes.slice(i + 1)) {
              if (id == 'count' && other == 'many') continue; // the slider's touch area is meant to overlap its label
              const apart =
                a.right <= b.left + 1 ||
                b.right <= a.left + 1 ||
                a.bottom <= b.top + 1 ||
                b.bottom <= a.top + 1;
              if (!apart) found.push(`${id} touches ${other}`);
            }
          });
          for (const menu of document.querySelectorAll('h1 select'))
            if (menu.offsetWidth && menu.getBoundingClientRect().right > innerWidth)
              found.push(`${menu.id} is cut off`);
          if (document.documentElement.scrollWidth > innerWidth) found.push('it scrolls sideways');
          return found;
        });
        assert.deepEqual(problems, [], `${what} at ${width} by ${height}`);
      }
      await page.click('#why');
      const cross = await page.$eval('#shut', (button) => button.getBoundingClientRect().toJSON());
      assert.ok(cross.top >= 0 && cross.right <= width, 'the close button is on the page');
      await page.done();
    });
});
