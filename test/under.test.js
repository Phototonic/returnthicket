'use strict';

// Under the ground: getting there and back, the roots, and who lives there. In a real browser, see browser.js.

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { AT_ONCE, step } = require('./browser.js');
const { visit } = require('./visit.js');

const SOME = { groves: [{ years: 12, trees: 3 }, { years: 4, doodle: 3 }], tab: [770] }; // prettier-ignore
const isDown = (page) => page.evaluate(() => document.body.classList.contains('down') && !deep.hidden);
const dig = async (page) => {
  await page.click('#dig');
  await step(page, 0.2);
  await page.waitForFunction(() => !stage.getAnimations().length, null, { polling: 50 });
};

describe('under the ground', { concurrency: AT_ONCE }, () => {
  it('is one tap away, and so is the way back', async () => {
    const page = await visit(SOME);
    assert.equal(await isDown(page), false);
    await dig(page);
    assert.ok(await isDown(page));
    assert.equal(await page.evaluate(() => document.activeElement.id), 'surface');
    assert.ok(await page.evaluate(() => stage.inert), 'the keyboard stays down here too');
    const edge = await page.evaluate(() => [deep.getBoundingClientRect(), innerHeight]);
    assert.ok(edge[0].top < edge[1] / 2 && Math.abs(edge[0].bottom - edge[1]) < 2);

    await page.click('#surface');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'dig');
    await page.waitForFunction(() => deep.hidden, null, { polling: 50 });
    assert.equal(await page.evaluate(() => stage.inert), false);

    await dig(page);
    await page.keyboard.press('Escape');
    assert.equal(await isDown(page), false);
    await page.done();
  });

  it('opens when you pull the soil up, and closes when you push it down', async () => {
    const page = await visit({ ...SOME, width: 390, height: 844 });
    const drag = async (from, to) => {
      await page.mouse.move(60, from);
      await page.mouse.down();
      await page.mouse.move(60, to, { steps: 5 });
      await page.mouse.up();
    };
    const top = await page.evaluate(() => panel.getBoundingClientRect().top);
    await drag(top + 90, top + 70);
    assert.equal(await isDown(page), false, 'not that easily');
    await drag(top + 90, top - 40);
    assert.ok(await isDown(page));
    await page.waitForTimeout(1100);
    await drag(520, 640);
    assert.equal(await isDown(page), false);
    await page.done();
  });

  it('says how much of it is in the roots, in step with the page above', async () => {
    const page = await visit(SOME);
    await dig(page);
    const check = async () => {
      const [words, kg] = await page.evaluate(() => [
        $('under-big').textContent,
        heft((soakedUp(thicket.groves, thicket.look) * 0.24) / 1.24),
      ]);
      assert.equal(words, `${kg} of it is down here`);
    };
    await check();
    const before = await page.evaluate(() => under.key);
    await page.focus('#under-years');
    await page.keyboard.press('End');
    await step(page, 5);
    await check();
    const after = await page.evaluate(() => [
      years.value == years.max,
      under.key,
      $('under-later').textContent,
    ]);
    assert.ok(after[0] && after[1] != before);
    assert.equal(after[2], await page.textContent('#later'));
    await page.done();
  });

  it('draws bigger roots for bigger trees', async () => {
    const inked = async (years) => {
      const page = await visit({ groves: [{ years }], tab: [770] });
      await dig(page);
      const count = await page.evaluate(() => {
        const { data } = earth.getContext('2d').getImageData(0, 0, earth.width, earth.height);
        let count = 0;
        for (let i = 0; i < data.length; i += 4) if (data[i] > 60 && data[i] > data[i + 2] * 1.1) count++;
        return count;
      });
      await page.done();
      return count;
    };
    const [young, old] = [await inked(1), await inked(30)];
    assert.ok(young > 60 && old > young * 1.5, `${young} and ${old}`);
  });

  it('has roots that fit the trunk', async () => {
    for (const tree of ['GB', 'FI', 'MG']) {
      const page = await visit({ groves: [{ years: 40 }], tab: [770], tree });
      await dig(page);
      const { drawn, trunk } = await page.evaluate(() => {
        const grove = chosenGrove();
        const [x, dpr] = [trunkOf(grove), earth.width / view.width];
        // how much of the soil just below the trunk is root
        const y = (groundY(x) - under.top + 2) * dpr;
        const { data } = earth.getContext('2d').getImageData((x - 100) * dpr, y, 200 * dpr, 1);
        const isRoot = (at) => data[4 * Math.round(at * dpr)] > 50;
        let [left, right] = [100, 100];
        while (left > 0 && isRoot(left - 1)) left--;
        while (right < 199 && isRoot(right + 1)) right++;
        let thickest = 0;
        for (let i = 6; i < grove.tree.branches.length; i += 11)
          thickest = Math.max(thickest, grove.tree.branches[i]);
        const [stout, belly] = clothes.uStout;
        const half = thickest + (grove.tree.trunk / 200) * 1.5 * stout * (1 + 0.18 * belly);
        return { drawn: right - left, trunk: 2 * half * grove.growth ** 0.3 * zoom() };
      });
      assert.ok(drawn > trunk * 0.7 && drawn < trunk * 1.8, `${tree}: ${drawn} below ${trunk}`);
      await page.done();
    }
  });

  it('is lived in', async () => {
    const page = await visit(SOME);
    await dig(page);
    const names = await page.evaluate(() => Object.keys(LOCALS));
    for (const name of names) {
      const heard = new Set();
      const many = await page.evaluate((name) => LOCALS[name].says.length, name);
      for (let i = 0; i < many; i++) {
        await page.focus(`#${name}`);
        await page.keyboard.press('Enter');
        heard.add(await page.textContent('#mutter'));
        const { left, right, top } = await page.$eval('#mutter', (one) =>
          one.getBoundingClientRect().toJSON(),
        );
        assert.ok(left >= 0 && right <= 1280 && top >= 0, `${name} says it on the page`);
      }
      assert.equal(heard.size, many, `${name} doesn’t repeat itself`);
    }
    await step(page, 12);
    assert.ok(
      await page.$eval('#mutter', (one) => one.classList.contains('off')),
      'and then it’s quiet again',
    );
    const before = await page.evaluate(() => under.worm.x);
    await step(page, 3);
    assert.notEqual(await page.evaluate(() => under.worm.x), before);
    await page.done();
  });

  it('keeps still for people who ask for that', async () => {
    const page = await visit({ ...SOME, reducedMotion: 'reduce' });
    await page.click('#dig');
    await step(page, 1);
    const look = () => page.evaluate(() => $('worm').innerHTML + $('worm').style.transform);
    const before = await look();
    await step(page, 3);
    assert.equal(await look(), before);
    await page.done();
  });

  it('comes back up by itself when you leave, and isn’t there without trees', async () => {
    const page = await visit(SOME);
    await dig(page);
    await page.evaluate(() => (location.hash = ''));
    await page.waitForFunction(() => !thicket.open, null, { polling: 50 });
    assert.equal(await isDown(page), false);
    assert.equal(await page.evaluate(() => stage.inert || !deep.hidden), false);
    assert.equal(await page.isVisible('#dig'), false);
    await page.done();
  });

  it('fits on any screen, and follows when that changes', async () => {
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [740, 360],
      [1280, 800],
      [1920, 1080],
    ]) {
      const page = await visit({ ...SOME, width, height });
      await dig(page);
      const check = async (what) => {
        const problems = await page.evaluate(() => {
          const found = [];
          const box = (one) => $(one).getBoundingClientRect();
          const words = box('under-words');
          const there = Object.keys(LOCALS).filter((name) => !$(name).hidden);
          if (there.length < 3) found.push('hardly anybody is home');
          for (const name of ['under-words', 'surface', 'under-years', ...there]) {
            const one = box(name);
            if (one.left < -1 || one.right > innerWidth + 1 || one.top < 0 || one.bottom > innerHeight + 1)
              found.push(`${name} is off the page`);
          }
          for (const name of there)
            if (box(name).bottom > words.top + 8) found.push(`${name} is in the way of the words`);
          const [back, slider] = [box('surface'), box('under-years')];
          if (slider.right > back.left - 8 && slider.bottom > back.top + 8 && back.right > slider.left)
            found.push('the slider runs into the button');
          if (document.documentElement.scrollWidth > innerWidth) found.push('it scrolls sideways');
          return found;
        });
        assert.deepEqual(problems, [], `${what} ${width} by ${height}`);
      };
      await check('at');
      await page.setViewportSize({ width: height, height: width });
      // until it has noticed and everything has slid into place, however long that takes here
      const isThere = (width) => {
        const isMoving = ({ playState, effect }) =>
          playState == 'running' && effect.getComputedTiming().endTime < Infinity;
        return view.width == width && !document.getAnimations().some(isMoving);
      };
      await page.waitForFunction(isThere, height, { polling: 50 });
      await step(page, 0.2);
      if (width > 320 && width < 1000) await check('turned from');
      await page.done();
    }
  });
});
