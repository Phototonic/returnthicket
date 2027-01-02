'use strict';

// Watches the slowest live stream in the world, from several places and years at once.

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { AT_ONCE, open, step } = require('./browser.js');
const { serve } = require('./local.js');
const { DAY, clock } = require('./visit.js');

const HOUR = DAY / 24;
const PLANTED = Date.UTC(2027, 0, 2, 12);
const site = (name) => fs.readFileSync(path.join(__dirname, '..', 'public', name), 'utf8');

async function watch(time, options = {}) {
  const where = new URL(`file://${path.join(__dirname, '..', 'public', 'index.html')}?stream`).href;
  const page = await open({ where, night: null, tree: null, prepare: clock(time), ...options });
  await step(page, 1);
  return page;
}
const screen = (page) =>
  page.evaluate(() => {
    const words = ['when', 'amount', 'big', 'sub'].map((id) => $(id).textContent);
    return { words, dark: state.dark, season: state.heading % 4, sky: weather.next, tall: stream.grove.tall };
  });
const soFar = (page) => page.evaluate(() => streamed(stream.grove.worked) * 1000);

describe('the slowest live stream in the world', { concurrency: AT_ONCE }, () => {
  it('is the same for everybody', async () => {
    for (const time of [PLANTED + 40 * DAY + 3 * HOUR, Date.UTC(2031, 6, 9, 22)]) {
      const places = ['Pacific/Auckland', 'Pacific/Honolulu', 'Europe/London'];
      const pages = await Promise.all(places.map((timezoneId) => watch(time, { timezoneId })));
      // they don't all open at the very same moment, so the last few digits can be ahead
      const seen = await Promise.all(pages.map(screen));
      for (const { words } of seen) words[2] = words[2].slice(0, 4);
      for (const { tall } of seen) assert.ok(Math.abs(tall - seen[0].tall) < 1e-3);
      for (const one of seen) assert.deepEqual({ ...one, tall: 0 }, { ...seen[0], tall: 0 });
      await Promise.all(pages.map((page) => page.done()));
    }
  });

  it('starts with nothing and ends when it says it will', async () => {
    let page = await watch(PLANTED - DAY);
    let { words } = await screen(page);
    assert.match(words[1], /^Day 1 of about 13,900,/);
    assert.equal(words[2], 'Nothing yet');
    const [, end] = words[3].match(/Ends in (\d+)\./);
    for (const name of ['live.html', 'index.html', path.join('..', 'README.md')])
      assert.ok(site(name).includes(end), name);
    assert.ok(site('index.html').includes('planted on 2 January 2027'));
    const { kg, debt } = await page.evaluate(() => ({
      kg: STREAM_KG,
      debt: flightDebt({ ...state, oneWay: false, seat: 'economy' }).kg,
    }));
    assert.equal(kg, Math.round(debt));
    await page.done();

    page = await watch(Date.UTC(end, 0, 1, 12));
    ({ words } = await screen(page));
    assert.match(words[2], /^7\d\d\.\d+ kg$/);
    await page.done();
    page = await watch(Date.UTC(+end + 1, 0, 1, 12));
    ({ words } = await screen(page));
    assert.equal(words[2], 'Paid off');
    assert.match(words[3], /Thanks for watching\.$/);
    await page.done();
  });

  it('goes up by day, slips back at night, and is never less than nothing', async () => {
    const grams = [];
    for (const time of [0, 2, 9, 24 * 170, 24 * 170 + 5, 24 * 170 + 10, 24 * 170 + 15]) {
      const page = await watch(PLANTED + time * HOUR, { timezoneId: 'Asia/Singapore' });
      grams.push(await soFar(page));
      await page.done();
    }
    const [start, afternoon, , noon, five, ten, dawn] = grams;
    assert.ok(grams.every((kg) => kg >= 0));
    assert.ok(afternoon > start);
    assert.ok(five > noon);
    assert.ok(dawn < ten);
  });

  it('can’t be hurried', async () => {
    const page = await watch(PLANTED + 1000 * DAY);
    const before = await screen(page);
    const replies = [];
    const note = async () => replies.push((await screen(page)).words[3].split('\n')[1]);
    await page.mouse.click(640, 500); // the tree
    await note();
    await page.click('#seek');
    await note();
    await page.mouse.click(...(await page.evaluate(() => view.sun.slice(0, 2))));
    await note();
    for (const key of ['ArrowRight', 'ArrowLeft']) await page.keyboard.press(key);
    await page.evaluate(() => (location.hash = '#thicket'));
    assert.equal(new Set(replies).size, 3);
    assert.ok(replies.every((reply) => !before.words[3].includes(reply)));
    await step(page, 5);
    const after = await screen(page);
    assert.deepEqual([after.season, after.words[3]], [before.season, before.words[3]]);
    // and it doesn't touch what you've drawn or planted
    assert.equal(await page.evaluate(() => localStorage.length), 0);
    await page.done();
  });

  it('has its own address', async () => {
    const { address, close } = await serve();
    const page = await open({ where: `${address}how-many-trees`, night: null, tree: null });
    await page.goto(`${address}live`);
    const isOn = () => typeof stream == 'object' && !!stream.grove;
    await page.waitForFunction(isOn, null, { polling: 50 });
    assert.equal(new URL(page.url()).pathname, '/live');
    await page.reload();
    await page.waitForFunction(isOn, null, { polling: 50 });
    await page.click('#own');
    await page.waitForFunction(() => typeof state == 'object' && state.mode != 'empty' && !STREAM, null, {
      polling: 50,
    });
    await page.click('#why');
    await page.click('#tune-in');
    await page.waitForFunction(isOn, null, { polling: 50 });
    await page.click('#why'); // it's one of the things that still work
    assert.ok(await page.isVisible('#about-stream'));
    await page.done();
    close();
  });

  it('never runs out of things to say, and they all fit', async () => {
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [740, 360],
      [1280, 800],
    ]) {
      const page = await watch(PLANTED + 400 * DAY, { width, height });
      const long = await page.evaluate(() => {
        const all = [...Object.values(COMMENTARY).flat(), ...POKES];
        const lines = innerWidth < 340 ? 3 : 2; // one of these can take two on the smallest phones
        const most = parseFloat(getComputedStyle($('sub')).lineHeight) * lines + 1;
        return all.filter((text) => {
          stream.reply = { text, left: 1 };
          tellStream();
          return $('sub').offsetHeight > most;
        });
      });
      assert.deepEqual(long, [], `${width}x${height}`);
      const inside = await page.evaluate(() => {
        const [bar, own, why] = ['seek', 'own', 'why'].map((id) => $(id).getBoundingClientRect());
        const apart = bar.bottom <= own.top + 1 || (bar.right <= own.left && bar.left >= why.right);
        return apart && bar.width > 100 && bar.bottom <= innerHeight && own.right <= innerWidth;
      });
      assert.ok(inside, `${width}x${height}`);
      await page.done();
    }
    // whatever the weather, the hour or the month
    const page = await watch(PLANTED);
    const said = await page.evaluate(() => {
      const said = new Set();
      for (let hour = 1; hour < 24 * 800; hour += 7) {
        const now = PLANTED + hour * HOUR;
        changeStreamWeather(now);
        state.dark = isNight(now);
        said.add(commentary(now));
      }
      return [said.has(undefined), said.size, Object.values(COMMENTARY).flat().length];
    });
    assert.equal(said[0], false);
    assert.ok(said[1] > said[2] * 0.8, `${said}`);
    await page.done();
  });
});
