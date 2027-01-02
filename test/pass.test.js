'use strict';

// The boarding pass for your tree.

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const { AT_ONCE, open, step } = require('./browser.js');

const where = pathToFileURL(path.join(__dirname, '../public/index.html')).href;
const grown = async (search = '', options = {}) => {
  const page = await open({ where: where + search, tree: 'GB', ...options });
  await step(page, 9);
  return page;
};

// What's written on it, and where every line ends up.
const read = (page) =>
  page.evaluate(async () => {
    const lines = [];
    const { fillText } = CanvasRenderingContext2D.prototype;
    CanvasRenderingContext2D.prototype.fillText = function (text, x, y) {
      const { width } = this.measureText(text);
      const left = this.textAlign == 'right' ? x - width : x;
      lines.push({ text, left, right: left + width, y, size: parseFloat(this.font), font: this.font });
      fillText.call(this, text, x, y);
    };
    const image = await createImageBitmap(await boardingPass());
    CanvasRenderingContext2D.prototype.fillText = fillText;
    return { lines, size: [image.width, image.height] };
  });
const words = async (page) => (await read(page)).lines.map(({ text }) => text);

const choose = (page, many) =>
  page.evaluate((many) => {
    $('many').value = many;
    $('many').dispatchEvent(new Event('input'));
  }, many);

describe('the boarding pass', { concurrency: AT_ONCE }, () => {
  it('says the same as the page', async () => {
    const page = await grown('?from=LHR&to=JFK');
    const { lines, size } = await read(page);
    assert.deepEqual(size, [1080, 1350]);
    const [big, sub] = await page.evaluate(() => verdict());
    const text = lines.map((line) => line.text);
    const [year] = big.match(/\d{4}$/);
    const [, orSo] = sub.match(/give or take (\d+)/);
    for (const line of ['NOW', year, `Give or take ${orSo} years`, 'An English oak', '770 kg of CO₂'])
      assert.ok(text.includes(line), `${line} is missing from ${text.join(' | ')}`);
    assert.ok(text.includes('London to New York and back'));
    assert.ok(text.includes('Please remain seated.'));
    assert.ok(text.includes('returnthicket.com'));
    assert.match(lines[0].font, /Hedvig Letters Serif/);
    await page.done();
  });

  it('comes down early if the tree can’t make it', async () => {
    const ends = {
      '?from=LHR&to=AKL': [/^of the way there, by 20\d\d$/, 'Please bring a parachute.'],
      '?live=Qatar': [/^of the year, by 20\d\d$/, 'Please hold your breath.'],
    };
    for (const [search, [about, end]] of Object.entries(ends)) {
      const page = await grown(search);
      const text = await words(page);
      const [, share] = (await page.evaluate(() => verdict()[0])).match(/^Covers (.+)$/);
      assert.ok(text.includes('Terminates') && !text.includes('Arrives'), search);
      assert.ok(text.includes(share), `${share} is missing from ${text.join(' | ')}`);
      assert.ok(
        text.some((line) => about.test(line)),
        text.join(' | '),
      );
      assert.ok(text.includes(end), text.join(' | '));
      await page.done();
    }
  });

  it('keeps one tree after another in the air for the private jets', async () => {
    const page = await grown('?jets=Taylor+Swift');
    const text = await words(page);
    assert.ok(text.includes('A year of Taylor Swift’s jets'));
    assert.ok(text.includes('Arrives'));
    assert.ok(text.some((line) => /^[\d,]+ AD$/.test(line)));
    assert.ok(text.some((line) => /^[\d,]+ trees in a row$/.test(line)));
    await page.done();
  });

  it('has room for everybody', async () => {
    const trips = [
      '?from=PKC&to=MAO&way=one&seat=premium',
      '?live=Bosnia+and+Herzegovina',
      '?jets=Elon+Musk',
    ];
    for (const search of trips) {
      const page = await grown(search, { tree: 'US-HI' });
      for (const many of [0, 5, 16]) {
        await choose(page, many);
        const { lines } = await read(page);
        for (const one of lines) {
          assert.ok(one.left >= 85 && one.right <= 995, `${one.text} sticks out`);
          assert.ok(one.size >= 20, `${one.text} is ${one.size} pixels high`);
          for (const other of lines)
            if (one != other && Math.abs(one.y - other.y) < 20)
              assert.ok(one.right < other.left || other.right < one.left, `${one.text}, ${other.text}`);
        }
        const party = lines.some(({ text }) => text.startsWith('Party of '));
        assert.equal(party, many > 0);
      }
      await page.done();
    }
  });

  it('puts everything back the way it was', async () => {
    const page = await grown('', { width: 390, height: 844 });
    const now = () =>
      page.evaluate(() => {
        const places = ['you', 'tag', 'sun'].map((id) => $(id).style.transform);
        return { places, size: [canvas.width, canvas.height], view: [view.scale, view.ground, view.words] };
      });
    await page.evaluate(() => tick(0));
    const before = await now();
    await read(page);
    assert.deepEqual(await now(), before);
    await page.done();
  });

  it('is on the card, and steps aside for just the tree', async () => {
    const page = await grown();
    const show = async () => {
      await page.click('#share');
      await page.waitForFunction(() => brag.open, null, { polling: 50 });
    };
    const alt = () => page.getAttribute('#shot', 'alt');
    const swapped = (wanted) => page.waitForFunction((is) => isPass == is, wanted, { polling: 50 });
    const save = async () => {
      const [download] = await Promise.all([page.waitForEvent('download'), page.click('#keep')]);
      return download.suggestedFilename();
    };
    await show();
    assert.match(
      await alt(),
      /^A boarding pass for your tree\. London to New York and back\. Passenger: An English oak\. Departs now\. Arrives: 20\d\d\. Give or take \d+ years\. Baggage: 770 kg of CO₂\. Please remain seated\.$/,
    );
    assert.equal(await save(), 'boarding-pass.png');
    await page.click('#swap');
    await swapped(false);
    assert.match(await alt(), /^The picture\. Paid off in/);
    assert.equal(await save(), 'my-tree.png');
    await page.click('#swap');
    await swapped(true);
    assert.match(await alt(), /^A boarding pass/);

    // the next time it starts with the pass again
    await page.click('#swap');
    await swapped(false);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !$('shot').hasAttribute('src'), null, { polling: 50 });
    await show();
    assert.equal(await page.textContent('#swap'), 'Just the tree, please');
    assert.match(await alt(), /^A boarding pass/);
    await page.done();
  });
});
