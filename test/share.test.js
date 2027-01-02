'use strict';

// Showing off your thicket: the wallpaper, and the whole screen without any buttons.

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { AT_ONCE, step } = require('./browser.js');
const { visit } = require('./visit.js');

const PHONE = { width: 390, height: 760, screen: { width: 390, height: 844 } };
const TOUCH = { deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const groves = [{ years: 9, trees: 4, name: 'Wilbur', waterings: 12 }];

// The size of the wallpaper, and the colour of some spots on it.
const paper = (page, spots = []) =>
  page.evaluate(async (spots) => {
    const image = await createImageBitmap(await wallpaper());
    const sheet = new OffscreenCanvas(image.width, image.height);
    const pen = sheet.getContext('2d', { willReadFrequently: true });
    pen.drawImage(image, 0, 0);
    const colours = spots.map(([x, y]) => [...pen.getImageData(x, y, 1, 1).data.slice(0, 3)].join());
    // how much of it is the orange of the coat, in pixels
    const { data } = pen.getImageData(0, 0, image.width, image.height);
    let coat = 0;
    for (let i = 0; i < data.length; i += 4)
      if (data[i] == 255 && data[i + 1] == 106 && data[i + 2] == 69) coat++;
    return { size: [image.width, image.height], colours, coat };
  }, spots);

const openCard = async (page) => {
  await page.click('#share');
  await page.waitForFunction(() => brag.open, null, { polling: 50 });
};

describe('the wallpaper', { concurrency: AT_ONCE }, () => {
  it('is exactly as big as the screen, not the page', async () => {
    const page = await visit({ groves, ...PHONE, ...TOUCH });
    const { size, colours, coat } = await paper(page, [[10, 1670]]);
    assert.deepEqual(size, [780, 1688]);
    assert.deepEqual(colours, ['23,48,43'], 'with soil at the bottom');
    assert.ok(coat > 500, 'and the person on it');
    await page.done();
  });

  it('is upright on a phone that’s on its side, and wide on a computer', async () => {
    const phone = await visit({
      groves,
      width: 800,
      height: 360,
      screen: { width: 844, height: 390 },
      ...TOUCH,
    });
    assert.deepEqual((await paper(phone)).size, [780, 1688]);
    await phone.done();
    const computer = await visit({ groves, screen: { width: 1920, height: 1080 } });
    assert.deepEqual((await paper(computer)).size, [1920, 1080]);
    await computer.done();
  });

  it('leaves room for the clock, however big the trees are', async () => {
    const page = await visit({ groves, ...PHONE, ...TOUCH });
    const top = await page.evaluate(async () => {
      Object.assign(thicket, { goal: 50, look: 50 });
      for (let t = 0; t < 6; t += 0.05) tick(0.05);
      // what the page thinks while it draws it
      const real = newSheet;
      let seen;
      newSheet = () => {
        const grove = chosenGrove();
        seen = (groundY(trunkOf(grove)) - grove.tall * zoom()) / view.height;
        return real();
      };
      await wallpaper();
      newSheet = real;
      return seen;
    });
    assert.ok(top > 0.33, `${top}`);
    await page.done();
  });

  it('puts everything back the way it was', async () => {
    const page = await visit({ groves, tab: [770], routes: ['London to New York'], ...PHONE, ...TOUCH });
    const now = () =>
      page.evaluate(() => {
        const places = ['you', 'tag', 'sun', 'bowl'].map((id) => $(id).style.transform);
        return { places, size: [canvas.width, canvas.height], view: [view.scale, view.ground, view.words] };
      });
    await page.evaluate(() => tick(0)); // the sign is always one moment behind the birds on it
    const before = await now();
    await paper(page);
    assert.deepEqual(await now(), before);
    await page.done();
  });

  it('only has the sign on it if they have a name', async () => {
    const signs = async (name) => {
      const page = await visit({ groves: [{ years: 9, trees: 4, name }], ...PHONE, ...TOUCH });
      const count = await page.evaluate(async () => {
        const real = signSticker;
        let count = 0;
        signSticker = () => (count++, real());
        await wallpaper();
        return count;
      });
      await page.done();
      return count;
    };
    assert.deepEqual([await signs('Wilbur'), await signs('')], [1, 0]);
  });

  it('works on an empty hill', async () => {
    const page = await visit({ groves: [], ...PHONE, ...TOUCH });
    assert.deepEqual((await paper(page)).size, [780, 1688]);
    await page.done();
  });

  it('can be saved from its card, which doesn’t ask anybody a question', async () => {
    const page = await visit({ groves, ...PHONE, ...TOUCH });
    await openCard(page);
    assert.equal(await page.getAttribute('#shot', 'alt'), 'The picture: your thicket');
    assert.equal(await page.isVisible('#pass-on'), false);
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#keep')]);
    assert.equal(download.suggestedFilename(), 'my-thicket.png');
    await page.done();
  });
});

describe('filling the screen', { concurrency: AT_ONCE }, () => {
  const fill = async (page) => {
    await openCard(page);
    await page.click('#fill');
    await page.waitForFunction(() => telly.isOn, null, { polling: 50 });
    await step(page, 1);
  };
  const words = ['#head', '#panel', '#along', '#water', '#thought'];
  const showing = (page) =>
    page.evaluate((words) => words.filter((one) => $(one.slice(1)).checkVisibility()), words);

  it('hides everything but the thicket, and gives the trees the room', async () => {
    const page = await visit({ groves });
    const { scale } = await page.evaluate(() => ({ scale: zoom() }));
    await fill(page);
    assert.deepEqual(await showing(page), []);
    const now = await page.evaluate(() => ({ scale: zoom(), x: new DOMMatrix($('you').style.transform).a }));
    assert.ok(now.scale > scale * 1.15);
    assert.ok(now.x > 0);
    await page.done();
  });

  for (const [how, go] of [
    ['a tap', (page) => page.mouse.click(300, 300)],
    ['Escape', (page) => page.keyboard.press('Escape')],
    ['Enter', (page) => page.keyboard.press('Enter')],
  ])
    it(`ends with ${how}`, async () => {
      const page = await visit({ groves });
      const before = await page.evaluate(() => [view.scale, view.ground, view.words]);
      await fill(page);
      await go(page);
      await page.waitForFunction(() => !telly.isOn && !document.fullscreenElement, null, { polling: 50 });
      await step(page, 0.5);
      assert.deepEqual(await page.evaluate(() => [view.scale, view.ground, view.words]), before);
      assert.ok((await showing(page)).includes('#panel'));
      assert.equal(await page.evaluate(() => document.activeElement.id), 'share');
      await page.done();
    });

  it('doesn’t fill the screen after all if you’ve gone back already', async () => {
    const page = await visit({ groves });
    await page.evaluate(() => {
      // a slow browser
      const real = Element.prototype.requestFullscreen;
      Element.prototype.requestFullscreen = async function () {
        await new Promise((done) => setTimeout(done, 1500));
        await real.call(this);
        window.wasFull = true;
      };
    });
    await fill(page);
    await page.mouse.click(300, 300);
    const isBack = () => window.wasFull && !document.fullscreenElement;
    await page.waitForFunction(isBack, null, { polling: 50, timeout: 20000 });
    assert.equal(await page.evaluate(() => telly.isOn), false);
    await page.done();
  });

  it('says how to get back, but not for long', async () => {
    const page = await visit({ groves });
    await fill(page);
    const isHinting = () => page.evaluate(() => $('telly-off').classList.contains('hint'));
    await page.waitForFunction(() => !$('telly-off').classList.contains('hint'), null, { polling: 100 });
    await page.mouse.move(200, 200);
    await page.mouse.move(210, 200);
    assert.equal(await isHinting(), true);
    await page.done();
  });

  it('ends when you leave your thicket', async () => {
    const page = await visit({ groves });
    await fill(page);
    await page.goBack();
    await page.waitForFunction(() => !thicket.open, null, { polling: 50 });
    assert.equal(await page.evaluate(() => telly.isOn || document.body.matches('.telly')), false);
    assert.ok((await showing(page)).includes('#head'));
    await page.done();
  });
});
