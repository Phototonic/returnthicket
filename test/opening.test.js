'use strict';

// Watches the page come in, and one view turn into the other.

const { after, before, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { AT_ONCE, doodle, draw, look, open, step } = require('./browser.js');
const { serve } = require('./local.js');
const { arrive, clock, say } = require('./visit.js');

let server;
before(async () => (server = await serve()));
after(() => server?.close());

// Stops everything that fades in at its very first moment, so there's time to look.
const holdStill = () => {
  const { animate } = Element.prototype;
  Element.prototype.animate = function (...how) {
    const one = animate.apply(this, how);
    one.pause();
    return one;
  };
};
// Counts how often the page fades into something else, and checks that there's a picture on top of the scene
// until it has changed. Without it, the scene would be gone for a moment in Safari 18.
const countFades = () => {
  const { startViewTransition } = Document.prototype;
  const frozen = () => document.querySelectorAll('#gl + .frozen').length;
  window.fades = [];
  document.startViewTransition = (change) => {
    if (frozen() != 1) throw new Error('There’s nothing on top of the scene');
    const one = startViewTransition.call(document, () => {
      change();
      if (frozen()) throw new Error('The old scene is still on top');
    });
    fades.push(one);
    return one;
  };
};

// The parts of the page that you can see, by their ids. If they're see-through they don't count.
const visible = (page, ids) =>
  page.evaluate(
    (ids) =>
      ids.filter((id) => $(id)?.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })).join(' '),
    ids,
  );

// Somebody who has drawn a tree of their own, a bit to the right of the middle.
async function drawer(options) {
  const page = await open(options);
  await step(page, 9);
  await page.click('#go');
  await draw(
    page,
    doodle.map((line) => line.map(([x, y]) => [x + 150, y])),
  );
  await page.click('#go');
  await step(page, 9);
  return page;
}

// Somebody with a thicket on the server, with so many trees in every grove and these animals. What the server
// has to say waits until answer() is called, and "goWrong" says what comes instead of it.
async function owner(
  email,
  { hash = '', goWrong, groves = [12], came = [], width, height, ...options } = {},
) {
  const first = await open({ where: server.address, width, height });
  await first.evaluate(
    async ([email, groves, came]) => {
      for (const trees of groves) await store.plant(email, newId(), { strokes: DOODLES[2], floor: 0 }, trees);
      if (came.length) await store.welcome(email, { seen: localDay(), came });
      logIn(email);
    },
    [email, groves, came],
  );
  // they've been there for ten years
  const [hour, years] = [60 * 60 * 1000, 10 * 365.25 * 24 * 60 * 60 * 1000];
  server.env.DB.db.exec(
    `UPDATE groves SET planted = planted - ${years} WHERE planted > ${Date.now() - hour}`,
  );
  const context = first.context();
  let answer;
  const asked = new Promise((done) => (answer = done));
  await context.route('**/api/open', async (route) => {
    await asked;
    if (goWrong) await route.fulfill({ status: 503, json: { error: goWrong } });
    else await route.continue();
  });
  const page = await open({ where: server.address + hash, context, ...options });
  return { page, answer };
}

describe('the opening', { concurrency: AT_ONCE }, () => {
  it('has a name and a sprout before anything else is there, in the same place as the real thing', async () => {
    const where = server.address;
    const first = await drawer({ where });
    const real = await first.evaluate(() => ({
      trunk: view.width / 2 + state.tree.x * view.scale,
      hill: [5, 640, 1200].map(groundY),
      ground: view.ground,
    }));
    await first.evaluate(() => Object.assign(state, { extra: 0, head: 99, paid: 1 }));

    const context = first.context();
    await context.route(/\/js\/(?!zones\.js|light\.js)/, (route) => route.abort());
    const early = (time, hash = '') =>
      open({ where: where + hash, context, night: null, prepare: clock(Date.parse(time)) });
    const page = await early('2027-07-10T12:00:00Z');
    const now = await page.evaluate(() => {
      const middle = (one) => one.getBoundingClientRect().left + one.getBoundingClientRect().width / 2;
      const seen = [...document.querySelectorAll('#stage > *')].filter((one) =>
        one.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }),
      );
      return {
        seen: seen.map(({ id }) => id),
        name: middle(document.getElementById('logo')),
        sprout: document.getElementById('sprout').getBoundingClientRect().left,
        late: getComputedStyle(document.querySelector('#hello p')).visibility,
      };
    });
    assert.deepEqual(now.seen, ['hello']);
    assert.ok(Math.abs(now.name - 640) < 1, `the name is at ${now.name}`);
    assert.ok(Math.abs(now.sprout - real.trunk) < 2, `${now.sprout}, and the trunk is at ${real.trunk}`);
    assert.equal(now.late, 'hidden', 'it only says something is wrong if it takes ten seconds');
    await page.close();

    // the same sky and the same hill, whenever it is, or it would flash
    const study = async (page) => {
      const data = (await page.screenshot()).toString('base64');
      return page.evaluate(async (data) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const [width, height] = [1280, 800];
        const pen = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d');
        pen.drawImage(image, 0, 0);
        const at = (x, y) => [...pen.getImageData(x, y, 1, 1).data.subarray(0, 3)];
        // there can be a star or a snowflake anywhere, so it takes the middle one of nine
        const sky = [8, 120, 240, 330, 420].map((y) => {
          const row = Array.from({ length: 9 }, (_, i) => at(1262 - 9 * i, y));
          return row.sort(([a], [b]) => a - b)[4];
        });
        const hill = [5, 640, 1200].map((x) => {
          let y = 799;
          while (y > 0 && `${at(x, y)}` == `${at(5, 799)}`) y--;
          return y;
        });
        return { sky, hill };
      }, data);
    };
    const times = [
      '04-10T12',
      '07-10T12',
      '10-10T12',
      '01-10T12',
      '04-10T23',
      '07-10T23',
      '10-10T23',
      '01-10T23',
    ];
    for (const [i, time] of times.entries()) {
      await first.evaluate(
        ([season, dark]) => {
          isNight = () => dark;
          goToSeason(season, true);
        },
        [i % 4, i > 3],
      );
      await step(first, 0.05);
      const after = await study(first);
      for (const hash of ['', '#thicket']) {
        const soon = await early(`2027-${time}:00:00Z`, hash);
        const before = await study(soon);
        before.sky.forEach((colour, n) => {
          const off = Math.max(...colour.map((part, m) => Math.abs(part - after.sky[n][m])));
          assert.ok(off <= 6, `${time}${hash}: the sky goes from ${colour} to ${after.sky[n]}`);
        });
        before.hill.forEach((y, n) =>
          assert.ok(Math.abs(y - real.hill[n]) < 3, `${time}${hash}: ${y} and ${real.hill[n]}`),
        );
        await soon.close();
      }
    }
    await first.done();
  });

  it('grows your tree again whenever you’re there, and doesn’t make you wait for the answer', async () => {
    const first = await drawer();
    const before = await look(first);
    const page = await open({ context: first.context(), fades: true });
    const now = await look(page);
    assert.deepEqual([now.mode, now.big, now.sub, now.go], ['grown', before.big, before.sub, 'Draw another']);

    const grown = () =>
      page.evaluate(() => [
        state.growth,
        state.season,
        $('tag').checkVisibility({ checkVisibilityCSS: true }),
      ]);
    const [start, season, tag] = await grown();
    assert.ok(start < 0.001, `it starts at ${start}`);
    assert.ok(!tag, 'there’s nothing to hang a tag on yet');
    await step(page, 1.5);
    const half = await grown();
    assert.ok(half[0] > 0.05 && half[0] < 0.9, `halfway it's at ${half[0]}`);
    assert.equal(half[1], season, 'no years go by this time');
    await step(page, 2.5);
    assert.deepEqual(await grown(), [1, season, true]);

    // the name goes, and the words come instead
    await page.waitForFunction(() => !$('hello'), null, { polling: 50 });
    await page.waitForFunction(() => !document.getAnimations().some(({ id }) => id == 'appear'), null, {
      polling: 50,
    });
    assert.equal(
      await visible(page, ['trip', 'amount', 'big', 'sub', 'many', 'go']),
      'trip amount big sub many go',
    );

    // a picture is always of the whole tree
    await page.evaluate(() => (regrow(), tick(0.5)));
    await page.click('#share');
    await page.waitForFunction(() => brag.open, null, { polling: 50 });
    assert.equal((await grown())[0], 1);
    await page.done();
  });

  it('draws a tree first when you’re new, and then grows it', async () => {
    const page = await open({ fades: true });
    const now = () => page.evaluate(() => [state.mode, !!state.hand, state.growth]);
    assert.deepEqual(await now(), ['grow', true, 0]);
    await step(page, 1.2);
    assert.deepEqual(await now(), ['grow', true, 0], 'the pencil goes first');
    await step(page, 1);
    const [mode, hand, growth] = await now();
    assert.deepEqual([mode, hand], ['grow', false]);
    assert.ok(growth > 0);
    await page.click('#go');
    assert.deepEqual(await now(), ['grown', false, 1], 'you can skip it');
    await page.done();
  });

  it('shows everything as soon as you touch it', async () => {
    const words = ['trip', 'amount', 'big', 'sub', 'many', 'why', 'go'];
    const first = await drawer();
    for (const touch of [(page) => page.mouse.click(1100, 300), (page) => page.keyboard.press('Shift')]) {
      const page = await open({ context: first.context(), fades: true, prepare: holdStill });
      assert.equal(await visible(page, [...words, 'hello']), 'hello');
      const under = () =>
        page.evaluate(() => {
          const { left, top, width, height } = $('go').getBoundingClientRect();
          return document.elementFromPoint(left + width / 2, top + height / 2).id;
        });
      assert.notEqual(await under(), 'go', 'you can’t press what you can’t see');
      await touch(page);
      assert.equal(await visible(page, [...words, 'hello']), words.join(' '));
      assert.equal(await under(), 'go');
      await page.close();
    }
    await first.done();
  });

  it('is all there at once for people who don’t want things to move', async () => {
    const first = await drawer({ reducedMotion: 'reduce' });
    const page = await open({ context: first.context(), fades: true, prepare: countFades });
    const now = await page.evaluate(() => ({
      hello: !!$('hello'),
      moving: document.getAnimations().filter(({ id }) => id == 'appear').length,
      growth: state.growth,
    }));
    assert.deepEqual(now, { hello: false, moving: 0, growth: 1 });
    await page.evaluate(() => ((isNight = () => true), tick(0.1)));
    assert.deepEqual(await page.evaluate(() => [state.dark, fades.length]), [true, 0]);
    await page.done();
  });

  it('goes straight to your thicket, and says so when that takes a while', async () => {
    const { page, answer } = await owner('ann@example.com', { hash: '#thicket', fades: true });
    await page.waitForFunction(() => thicket.waiting, null, { polling: 50 });
    const there = ['when', 'back', 'trip', 'you', 'big', 'more', 'go', 'tag'];
    await page.waitForFunction(() => !document.getAnimations().some(({ id }) => id == 'appear'), null, {
      polling: 50,
    });
    assert.equal(await visible(page, there), 'when back', 'nothing of the drawing page');
    assert.match(await page.textContent('#when'), /^Your thicket, (?!today)/);
    await say(page, 'Nearly there');
    await step(page, 3);

    answer();
    await arrive(page);
    assert.ok(
      await page.evaluate(() => thicket.groves[0].risen < 0.1),
      'the trees come up when they’re known',
    );
    const metres = await page.evaluate(() => thicket.metres);
    await step(page, 3);
    assert.ok(Math.abs((await page.evaluate(() => thicket.metres)) / metres - 1) < 0.05, 'you don’t move');
    await page.waitForFunction(() => !document.getAnimations().some(({ id }) => id == 'appear'), null, {
      polling: 50,
    });
    assert.equal(await visible(page, there), 'when back you big more tag');
    assert.match(await page.textContent('#amount'), /^12 trees, planted on \d+ \w+ 20\d\d$/);
    await page.done();
  });

  it('lets the name go from wherever it is when your thicket is there', async () => {
    const { page, answer } = await owner('gus@example.com', {
      hash: '#thicket',
      fades: true,
      prepare: holdStill,
    });
    const name = () => page.evaluate(() => getComputedStyle($('logo')).opacity);
    const was = await name();
    // it was on its way in, but not any more
    await page.evaluate(() => {
      const coming = $('logo').getAnimations();
      return Promise.all(coming.filter((one) => one.animationName).map((one) => one.finished));
    });
    assert.equal(await name(), was);
    answer();
    await page.done();
  });

  it('has a place for everything on a phone, so nothing moves when the rest is there', async () => {
    const { page, answer } = await owner('fay@example.com', {
      hash: '#thicket',
      width: 390,
      height: 844,
      groves: [12, 500],
      came: ['pigeon', 'jay'],
    });
    await page.waitForFunction(() => thicket.waiting, null, { polling: 50 });
    const places = () =>
      page.evaluate(() => [$('head').getBoundingClientRect().bottom, view.words, view.sun, view.scale]);
    const before = await places();
    answer();
    await arrive(page);
    await step(page, 1);
    assert.match(await page.textContent('#small'), /^\s*512 trees, the first .*\s+2 arrivals so far\s*$/);
    const [first, second] = await page.$$eval('#small p', (all) => all.map((one) => one.offsetTop));
    assert.ok(second > first, 'these don’t fit next to each other');
    assert.deepEqual(await places(), before);
    assert.equal(before[0], before[1]);
    await page.done();
  });

  it('brings you back if your thicket can’t be found', async () => {
    const goWrong = 'The dog ate it.';
    const { page, answer } = await owner('bob@example.com', { hash: '#thicket', goWrong });
    await page.waitForFunction(() => thicket.waiting, null, { polling: 50 });
    answer();
    await page.waitForFunction(() => door.open, null, { polling: 50 });
    assert.equal(await page.textContent('#login .oops'), goWrong);
    assert.deepEqual(await page.evaluate(() => [thicket.open, thicket.waiting, location.hash]), [
      false,
      false,
      '',
    ]);
    await page.click('#door .shut');
    await step(page, 9);
    assert.equal((await look(page)).mode, 'grown');
    assert.equal(await visible(page, ['trip', 'big', 'go', 'you', 'when']), 'trip big go you');
    await page.done();
  });

  it('lets you turn round or log out while it’s still looking', async () => {
    const { page, answer } = await owner('cat@example.com');
    await step(page, 9);
    await page.click('#mine');
    assert.ok(await page.evaluate(() => thicket.open && thicket.waiting));
    await page.click('#back');
    assert.deepEqual(await page.evaluate(() => [thicket.open, thicket.waiting]), [false, false]);
    assert.equal(await visible(page, ['trip', 'big', 'go', 'you', 'when']), 'trip big go you');
    answer();
    await page.waitForFunction(() => thicket.filled, null, { polling: 50 });
    assert.ok(!(await page.evaluate(() => thicket.open)), 'the answer doesn’t pull you back in');
    await page.done();

    const other = await owner('dan@example.com', { hash: '#thicket' });
    await other.page.waitForFunction(() => thicket.waiting, null, { polling: 50 });
    await other.page.click('#me');
    await other.page.click('#log-out');
    other.answer();
    await other.page.evaluate(() => asked);
    assert.deepEqual(
      await other.page.evaluate(() => [thicket.open, thicket.email, thicket.groves.length, thicket.filled]),
      [false, '', 0, false],
    );
    await other.page.done();
  });
});

describe('from one view to the other', { concurrency: AT_ONCE }, () => {
  it('fades, with the back button too', async () => {
    const { page, answer } = await owner('eve@example.com', { fades: true, prepare: countFades });
    answer();
    await step(page, 9);
    await page.keyboard.press('Shift'); // past the opening
    await page.click('#mine');
    await arrive(page);
    assert.equal(await page.evaluate(() => fades.length), 1);
    await page.click('#back');
    await page.waitForFunction(() => !thicket.open, null, { polling: 50 });
    assert.equal(await page.evaluate(() => fades.length), 2);
    assert.ok(await page.evaluate(() => state.growth < 0.01), 'your tree grows again');
    await page.evaluate(() => fades[1].finished);
    await page.goBack();
    await arrive(page);
    await page.goBack();
    await page.waitForFunction(() => !thicket.open, null, { polling: 50 });
    assert.equal(await page.evaluate(() => fades.length), 4);
    await page.evaluate(() => fades[3].finished);

    // while it's getting dark, there's a picture of the day on top of the scene. It doesn't come along
    await page.evaluate(() => dusk(() => {}));
    await page.click('#mine');
    await arrive(page);
    assert.equal(await page.$$eval('.frozen', (all) => all.length), 0);
    await page.done();
  });

  it('takes its time to get dark, and everything keeps working', async () => {
    const page = await open({
      prepare: clock(Date.parse('2027-07-10T21:10:00+01:00')),
      night: null,
      fades: true,
    });
    await page.evaluate(() => hurry());
    await step(page, 9);
    const sky = async () => {
      const picture = (await page.screenshot({ clip: { x: 1200, y: 20, width: 1, height: 1 } })).toString(
        'base64',
      );
      return page.evaluate(async (picture) => {
        const image = new Image();
        image.src = `data:image/png;base64,${picture}`;
        await image.decode();
        const pen = document.createElement('canvas').getContext('2d');
        pen.drawImage(image, 0, 0);
        return [...pen.getImageData(0, 0, 1, 1).data.subarray(0, 3)].reduce((a, b) => a + b) / 3;
      }, picture);
    };
    const words = () => page.evaluate(() => getComputedStyle($('trip')).color);
    const [bright, dark] = [await sky(), await words()];
    await page.evaluate(() => {
      later(15 * 60 * 1000);
      for (let i = 0; i < 9; i++) tick(1 / 20);
      for (const one of document.getAnimations()) if (one.effect.getTiming().duration == 4000) one.pause();
    });
    assert.ok(await page.evaluate(() => state.dark));
    assert.equal(await page.$$eval('.frozen', (all) => all.length), 1);
    // nothing has changed yet, and nothing's in the way
    await step(page, 0.1);
    assert.ok(Math.abs((await sky()) - bright) < 8, `${bright}, and then ${await sky()}`);
    assert.equal(await words(), dark);
    await page.click('#go');
    await draw(page, doodle);
    assert.equal((await look(page)).lines, 3);

    await page.evaluate(() => {
      for (const one of document.getAnimations()) if (one.effect.getTiming().duration == 4000) one.play();
    });
    await page.waitForFunction(() => !document.querySelector('.frozen'), null, { polling: 50 });
    assert.ok((await sky()) < bright / 3);
    assert.equal(await words(), 'rgb(253, 243, 228)');
    await page.done();
  });
});
