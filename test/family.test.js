'use strict';

// Looking so far ahead that somebody else has to do the watering, and the swing.

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { AT_ONCE, step } = require('./browser.js');
const { visit } = require('./visit.js');

const PHONE = { width: 390, height: 760, screen: { width: 390, height: 844 } };
const COMPUTER = { width: 1280, height: 720 };
const NOON = Date.parse('2027-06-20T12:00Z');
const young = [{ years: 0.5, trees: 3, name: 'Wilbur' }];

// Slides that many years ahead, and waits until everything has got there.
const ahead = async (page, by) => {
  await page.evaluate((by) => {
    thicket.goal = by;
    years.value = by;
  }, by);
  await step(page, 5);
};

// What there is to see of everybody.
const look = (page) =>
  page.evaluate(() => {
    const clear = (id) => Number($(id).getAttribute('opacity') ?? 1);
    const box = (id) => {
      const { left, right, top, bottom } = $(id).getBoundingClientRect();
      return { left, right, top, bottom };
    };
    const isUp = (id) =>
      getComputedStyle($(id)).display != 'none' && getComputedStyle($(id)).visibility == 'visible';
    return {
      hair: clear('hair'),
      stick: clear('stick'),
      can: clear('level'),
      heir: isUp('heir') && clear('heir-body'),
      theirCan: isUp('heir') && clear('heir-can'),
      swing: isUp('swing') && clear('swinging'),
      rider: isUp('swing') && clear('rider'),
      you: box('you'),
      next: box('heir'),
      plank: box('plank'),
      trunk: trunkOf(chosenGrove()),
      ground: view.ground,
      metre: zoom(),
    };
  });

describe('looking far ahead', { concurrency: AT_ONCE }, () => {
  it('leaves everything the way it is for now', async () => {
    const page = await visit({ groves: young, now: NOON, ...COMPUTER });
    const nobody = { hair: 0, stick: 0, can: 1, heir: false, theirCan: false, swing: false, rider: false };
    for (const by of [0, 10]) {
      await ahead(page, by);
      const { you, next, plank, trunk, ground, metre, ...rest } = await look(page);
      assert.deepEqual(rest, nobody, `${by} years on`);
    }
    await page.done();
  });

  it('makes you older, and hands over the watering can', async () => {
    const page = await visit({ groves: young, now: NOON, ...COMPUTER });
    await ahead(page, 24);
    let now = await look(page);
    assert.ok(now.hair > 0.5 && now.stick == 0, 'going grey');
    assert.deepEqual([now.swing, now.rider, now.heir], [1, 1, false], 'somebody’s on the swing');
    await ahead(page, 34);
    now = await look(page);
    assert.deepEqual([now.hair, now.stick, now.heir, now.rider], [1, 1, 1, 0], 'and then next to you');
    assert.deepEqual([now.can, now.theirCan], [1, 0], 'you still have the can');
    const high = ({ top, bottom }) => bottom - top;
    const before = high(now.next) / high(now.you);
    await ahead(page, 46);
    now = await look(page);
    assert.deepEqual([now.can, now.theirCan], [0, 1], 'and now they do');
    assert.ok(high(now.next) / high(now.you) > before * 1.1, 'they’ve grown');
    await ahead(page, 0);
    now = await look(page);
    assert.deepEqual([now.hair, now.stick, now.can, now.heir, now.swing], [0, 0, 1, false, false], 'not yet');
    await page.done();
  });

  it('goes by when the first tree went in, without anybody sliding anything', async () => {
    const page = await visit({
      groves: [{ years: 0.2 }, { years: 33, trees: 9 }],
      guests: { pigeon: 3, jay: 2, cat: 2, snail: 1 },
      now: NOON,
      ...COMPUTER,
    });
    for (const which of [1, 0]) {
      await page.evaluate((which) => goAlong(which), which);
      await step(page, 6);
      const { heir, next, you, trunk, metre, swing } = await look(page);
      assert.equal(heir, 1);
      assert.ok(
        next.right <= you.right && next.left > trunk - 0.1 * metre,
        'next to you, and not in the tree',
      );
      assert.equal(swing, which ? 1 : false, 'a seedling has no swing');
      // wherever anybody on the ground could go, even if they all came at once
      const onThem = await page.evaluate((next) => {
        const geo = lookAround();
        const walkers = VISITORS.filter(({ sits }) => sits == 'ground');
        return [...seat(walkers, geo, 9)]
          .map(([kind, spot]) => [
            kind,
            ...reach(
              walkers.find((who) => who.kind == kind),
              spot,
              geo,
            ),
          ])
          .filter(([, left, right]) => right > next.left + 2 && left < next.right - 2);
      }, next);
      assert.deepEqual(onThem, [], 'nobody sits on their feet');
    }
    await page.done();
  });

  it('keeps you big enough to see, whatever that does to the tree', async () => {
    for (const size of [PHONE, COMPUTER]) {
      const page = await visit({ groves: young, now: NOON, ...size });
      for (const by of [0, 20, 40, 50]) {
        await ahead(page, by);
        const now = await look(page);
        assert.ok(now.you.bottom - now.you.top > 46, `${by} years on`);
        for (const one of [now.you, ...(now.heir ? [now.next] : [])])
          assert.ok(one.left > -2 && one.right < size.width + 6, 'on the page');
      }
      await page.done();
    }
  });

  it('doesn’t give it away when the page runs back to today', async () => {
    const page = await visit({ groves: young, now: NOON, ...COMPUTER });
    const seen = await page.evaluate(() => {
      thicket.rewind = { time: 0, from: 45 };
      const seen = [];
      while (thicket.rewind) {
        tick(1 / 20);
        seen.push([thicket.look, family.years, family.comes, family.shows]);
      }
      return seen;
    });
    assert.ok(seen[0][0] > 30);
    for (const [, years, comes, shows] of seen) assert.deepEqual([years < 1, comes, shows], [true, 0, 0]);
    await page.done();
  });

  it('is forgotten on the page where you draw', async () => {
    const page = await visit({ groves: young, now: NOON, ...COMPUTER });
    await ahead(page, 50);
    await page.click('#back');
    await page.waitForFunction(() => !thicket.open, null, { polling: 50 });
    await step(page, 1);
    const { hair, stick, heir, swing } = await look(page);
    assert.deepEqual([hair, stick, heir, swing], [0, 0, false, false]);
    assert.equal(
      await page.evaluate(() => $('bend').getAttribute('transform').startsWith('rotate(0 ')),
      true,
    );
    await page.done();
  });

  it('keeps still for people who ask for that', async () => {
    const page = await visit({ groves: young, now: NOON, ...COMPUTER, reducedMotion: 'reduce' });
    await ahead(page, 24);
    const turn = () => page.evaluate(() => $('swinging').getAttribute('transform'));
    const before = await turn();
    assert.match(before, /^rotate\(0\.00\)$/);
    await step(page, 1);
    assert.equal(await turn(), before);
    assert.equal((await look(page)).rider, 1);
    await page.done();
  });

  it('ends up on the wallpaper', async () => {
    const page = await visit({ groves: young, now: NOON, ...PHONE, deviceScaleFactor: 2 });
    const teal = () =>
      page.evaluate(async () => {
        const image = await createImageBitmap(await wallpaper());
        const pen = new OffscreenCanvas(image.width, image.height).getContext('2d');
        pen.drawImage(image, 0, 0);
        const { data } = pen.getImageData(0, 0, image.width, image.height);
        let many = 0;
        for (let i = 0; i < data.length; i += 4)
          if (Math.hypot(data[i] - 47, data[i + 1] - 124, data[i + 2] - 140) < 12) many++;
        return many;
      });
    assert.equal(await teal(), 0);
    for (const by of [24, 45]) {
      await ahead(page, by);
      assert.ok((await teal()) > 40, `${by} years on`);
    }
    await page.done();
  });
});

describe('the swing', { concurrency: AT_ONCE }, () => {
  it('hangs from a branch, off the ground and clear of the trunk', async () => {
    const page = await visit({
      groves: [0, 1, 2, 3, 4, 5].map((doodle) => ({ years: 1, doodle })),
      now: NOON,
      ...COMPUTER,
    });
    let swings = 0;
    for (let i = 0; i < 6; i++) {
      await page.evaluate((i) => goAlong(i), i);
      await ahead(page, 23);
      const found = await page.evaluate(() => {
        if (!family.shows) return null;
        let [least, most, lowest] = [Infinity, 0, 0];
        for (let t = 0; t < 12; t += 1 / 20) {
          tick(1 / 20);
          const box = $('rider').getBoundingClientRect();
          const trunk = trunkOf(chosenGrove());
          least = Math.min(least, box.left - trunk);
          most = Math.max(most, box.right - trunk);
          lowest = Math.max(lowest, $('plank').getBoundingClientRect().bottom - groundY(trunk));
        }
        const { tree, growth } = chosenGrove();
        const born = tree.branches[family.branch + 9];
        return { least, most, lowest, isThere: born < growth ** 0.32, metre: zoom() };
      });
      if (!found) continue;
      swings++;
      assert.ok(found.isThere, 'the branch has grown by then');
      assert.ok(found.least > 0, `tree ${i}: ${found.least} from the middle of the trunk`);
      assert.ok(found.most - found.least > 20, 'it goes to and fro');
      assert.ok(found.lowest < 2, 'and not through the grass');
    }
    assert.ok(swings >= 4, `${swings} of the six have one`);
    await page.done();
  });

  it('isn’t for palms, or trees without a branch for it', async () => {
    const page = await visit({ groves: young, now: NOON, ...COMPUTER });
    const found = await page.evaluate(() => {
      const { tree } = chosenGrove();
      const before = clothes.palm;
      clothes.palm = { fronds: 20 };
      const palm = findBranch(tree);
      clothes.palm = before;
      const pole = growShape(
        [
          [
            [0, 0],
            [0, 5],
          ],
        ],
        () => 0,
      );
      // one that only grows when the tree is nearly done is no good either
      const best = findBranch(tree);
      const late = { ...tree, branches: tree.branches.slice() };
      late.branches[best + 9] = 1;
      return [best != null, palm, findBranch(pole), findBranch(late) == best];
    });
    assert.deepEqual(found, [true, null, null, false]);
    await page.done();
  });
});
