'use strict';

// Guesses the year, well and badly, and checks that nobody has to.

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { AT_ONCE, doodle, draw, look, open, pick, setSlider, step } = require('./browser.js');

const isShown = (page) => page.evaluate(() => !$('hunch').matches('.off'));
const say = (page, year) =>
  page.evaluate((year) => {
    $('guess').value = year - Math.floor(today());
    $('guess').dispatchEvent(new Event('input', { bubbles: true }));
  }, year);
const answer = (page) => page.evaluate(() => +$('big').textContent.match(/\d{4}/)[0]);

describe('guessing the year', { concurrency: AT_ONCE }, () => {
  it('can be left alone', async () => {
    const page = await open();
    assert.equal(await isShown(page), false); // the tree that's there when you come in
    await page.click('#go');
    await draw(page, doodle);
    assert.equal(await isShown(page), true);
    assert.equal(await page.textContent('#guessed'), 'Guess the year, if you like');
    await page.click('#go');
    for (let i = 0; i < 20; i++) {
      await step(page, 0.5);
      assert.doesNotMatch((await look(page)).sub, /You said|There goes/);
    }
    assert.equal(await isShown(page), false);
    assert.match((await look(page)).sub, /^One tree\. .+\nAll for 14 hours on a plane\.$/);
    await page.done();
  });

  it('gets you an answer, until there’s another question', async () => {
    const page = await open();
    await page.click('#go');
    await draw(page, doodle);
    await page.focus('#guess');
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
    const year = await page.evaluate(() => hunch.year);
    assert.equal(year, new Date().getFullYear() + 3);
    assert.equal(await page.textContent('#guessed'), `I’d say ${year}`);
    assert.equal(await page.getAttribute('#guess', 'aria-valuetext'), `${year}`);
    await page.click('#go');
    await step(page, 5);
    assert.match((await look(page)).sub, new RegExp(`soaked up\\. There goes ${year}\\.$`));
    await step(page, 5);
    const { sub, live } = await look(page);
    assert.match(sub, new RegExp(`^One tree\\. .+\\nYou said ${year}\\. Bless\\.$`));
    assert.ok(live.includes(`You said ${year}.`));
    // it was about one tree
    await setSlider(page, 3);
    assert.doesNotMatch((await look(page)).sub, /You said/);
    await setSlider(page, 0);
    assert.match((await look(page)).sub, /You said/);
    await pick(page, 'to', 'Boston');
    await step(page, 1);
    assert.doesNotMatch((await look(page)).sub, /You said/);

    // and every new tree gets a new guess
    await say(page, 2050);
    await page.click('#go');
    await draw(page, doodle);
    assert.deepEqual(await page.evaluate(() => [hunch.year, +$('guess').value]), [0, 0]);
    assert.equal(await page.textContent('#guessed'), 'Guess the year, if you like');
    await page.done();
  });

  it('has something to say about any year, and it’s right', async () => {
    const page = await open();
    await step(page, 10);
    const right = await answer(page);
    const orSo = await page.evaluate(() => Math.floor(payday() * GIVE_OR_TAKE));
    for (const [off, words] of [
      [0, 'Spot on. Suspicious.'],
      [1, 'One year out. Annoying.'],
      [-1, 'One year out. Annoying.'],
      [orSo, 'Close enough to count.'],
      [-orSo, 'Close enough to count.'],
      [orSo + 1, 'It’s not that slow.'],
      [-orSo - 1, 'Trees don’t do rush jobs.'],
      [26, 'Have a little faith.'],
      [-26, 'Bless.'],
    ]) {
      await say(page, right + off);
      await page.evaluate(() => tell());
      assert.equal((await look(page)).sub.split('\n')[1], `You said ${right + off}. ${words}`);
    }
    await page.done();
  });

  it('knows when one tree never gets there, or takes thousands of years', async () => {
    const page = await open();
    await step(page, 10);
    await page.selectOption('#seat', 'first');
    await step(page, 3);
    await say(page, 2050);
    await page.evaluate(() => tell());
    const { big, sub } = await look(page);
    assert.match(big, /^Covers \d+%$/);
    assert.match(sub, /^You said 2050\. It says never\.\n.+ of them would do it\.$/);

    await page.selectOption('#what', 'jets');
    await step(page, 6);
    await say(page, 2050);
    await page.evaluate(() => tell());
    const late = await page.evaluate(() => Math.floor(today() + payday()) - 2050);
    const words = `You said 2050. Only ${late.toLocaleString('en-GB')} years out.`;
    assert.equal((await look(page)).sub.split('\n')[1], words);
    await page.done();
  });

  it('fits on any screen', async () => {
    for (const [width, height] of [
      [320, 568],
      [375, 740],
      [740, 360],
      [1280, 800],
    ]) {
      const page = await open({ width, height });
      await step(page, 10);
      const problem = await page.evaluate(() => {
        const right = Math.floor(today() + payday());
        const before = $('sub').offsetHeight;
        for (let year = Math.floor(today()) + 1; year <= today() + LATEST; year++) {
          hunch.year = year;
          tell();
          if ($('sub').offsetHeight > before) return `${$('sub').textContent}, ${right}`;
        }
        clearSky();
        state.strokes = DOODLES[1];
        setMode('draw');
        const [slider, go] = [$('hunch'), $('go')].map((one) => one.getBoundingClientRect());
        const apart = slider.bottom <= go.top + 1 || slider.right <= go.left;
        return apart && slider.right <= innerWidth ? '' : 'the slider is in the way';
      });
      assert.equal(problem, '', `${width}x${height}`);
      await page.done();
    }
  });
});
