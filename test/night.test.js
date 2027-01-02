'use strict';

// The moon and the shooting stars: whether they match the real ones, and whether you get to see them.

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { open } = require('./browser.js');
const { clock, visit } = require('./visit.js');

const code = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'night.js'), 'utf8');
const { moonAge, moonlight, showerAt, shootingStar, SHOWERS } = new Function(
  'DAY',
  'lerp',
  'HERE',
  `${code}; return { moonAge, moonlight, showerAt, shootingStar, SHOWERS }`,
)(24 * 60 * 60 * 1000, (a, b, t) => a + (b - a) * t, [51.5, -0.1]);

const LONDON = [51.5, -0.1];
const BRISBANE = [-27.5, 153];
const SINGAPORE = [1.3, 103.8];
const WINTER_NIGHT = Date.UTC(2027, 11, 14, 23);

describe('the real moon', () => {
  // from PyEphem, a library for astronomers: when it is, and how much of the moon is lit
  const KNOWN = [
    ['2027-01-07T20:24Z', 0],
    ['2027-01-15T20:34Z', 0.5],
    ['2027-01-22T12:17Z', 1],
    ['2027-01-29T10:55Z', 0.5],
    ['2028-07-22T03:01Z', 0],
    ['2030-12-09T22:40Z', 1],
  ];
  it('is new, half and full when it should be', () => {
    for (const [time, lit] of KNOWN) {
      const [, , edge] = moonlight(Date.parse(time), 50);
      assert.ok(Math.abs((1 - edge) / 2 - lit) < 0.012, `${time}: ${(1 - edge) / 2}`);
    }
  });

  it('is lit on the right side wherever you are', () => {
    const growing = Date.parse('2027-01-12T20:00Z');
    const shrinking = Date.parse('2027-01-27T20:00Z');
    assert.ok(moonAge(growing) < 180 && moonAge(shrinking) > 180);
    assert.ok(moonlight(growing, 52)[0] > 0.7, 'on the right in the north');
    assert.ok(moonlight(growing, -45)[0] < -0.7, 'on the left in the south');
    assert.ok(moonlight(shrinking, 52)[0] < -0.7);
    assert.ok(moonlight(shrinking, -45)[0] > 0.7);
    const [across, down] = moonlight(growing, 1);
    assert.ok(Math.abs(across) < 0.05 && down > 0.99, 'and on its back near the equator');
  });

  it('looks like that on the page', async () => {
    const page = await open({ night: true });
    // how bright the left and the right half of it are, in a photo of the page
    const halves = (time) =>
      page.evaluate((time) => {
        Date.now = () => time;
        tick(0);
        render();
        const [x, y, r] = view.sun;
        return [-0.6, 0.6].map((side) => {
          const pixel = new Uint8Array(4);
          const at = [(x + side * r) * view.dpr, canvas.height - y * view.dpr];
          gl.readPixels(...at.map(Math.round), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
          return pixel[0] > 180;
        });
      }, Date.parse(time));
    assert.deepEqual(await halves('2027-01-22T12:17Z'), [true, true], 'full');
    assert.deepEqual(await halves('2027-01-07T20:24Z'), [false, false], 'new');
    assert.deepEqual(await halves('2027-01-14T20:00Z'), [false, true], 'growing');
    assert.deepEqual(await halves('2027-01-30T20:00Z'), [true, false], 'shrinking');
    await page.done();
  });

  it('leaves the sun alone', async () => {
    const page = await open({ night: false });
    const sun = (time) =>
      page.evaluate((time) => {
        Date.now = () => time;
        render();
        const [x, y, r] = view.sun;
        return [-0.6, 0, 0.6].map((side) => {
          const pixel = new Uint8Array(4);
          const at = [(x + side * r) * view.dpr, canvas.height - y * view.dpr];
          gl.readPixels(...at.map(Math.round), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
          return [...pixel];
        });
      }, Date.parse(time));
    assert.deepEqual(await sun('2027-01-07T20:24Z'), await sun('2027-01-22T12:17Z'), 'new and full');
    await page.done();
  });
});

describe('shooting stars', () => {
  const at = (time, where) => showerAt(Date.parse(time), where);

  it('come when the real ones do', () => {
    assert.equal(at('2027-08-13T02:00Z', LONDON).name, 'Perseids');
    assert.equal(at('2027-12-14T02:00Z', LONDON).name, 'Geminids');
    assert.equal(at('2027-05-06T03:30Z', LONDON).name, 'Eta Aquariids');
    assert.equal(at('2030-08-13T02:00Z', LONDON).name, 'Perseids', 'in other years too');
    assert.ok(at('2027-08-13T02:00Z', LONDON).hourly > 70);
    for (const quiet of ['2027-02-15T02:00Z', '2027-03-15T02:00Z', '2027-06-20T01:00Z', '2027-09-15T02:00Z'])
      assert.equal(at(quiet, LONDON), null, quiet);
  });

  it('aren’t the same everywhere', () => {
    // the Perseids hardly get above the horizon in the south, and the Delta Aquariids are at their best there
    const [north, south] = [at('2027-08-13T02:00Z', LONDON), at('2027-08-12T18:00Z', BRISBANE)];
    assert.ok(!south || south.hourly < north.hourly / 6);
    assert.ok(at('2027-07-30T15:00Z', BRISBANE).hourly > 2 * at('2027-07-31T01:30Z', LONDON).hourly);
    assert.ok(at('2027-12-14T18:00Z', SINGAPORE).hourly > 100);
    // and a shower that hasn't come up yet can't be seen
    assert.equal(at('2027-12-14T09:00Z', BRISBANE)?.name, undefined);
  });

  it('all fly away from the same spot', () => {
    const view = { width: 1280, ground: 580 };
    for (let i = 0; i < 200; i++) {
      const { line, takes } = shootingStar({ height: 0.6, speed: 59 }, view);
      const [x1, y1, x2, y2] = line;
      const [x, y] = [1280 * 0.64, 580 * 0.2];
      assert.ok(Math.hypot(x2 - x, y2 - y) > Math.hypot(x1 - x, y1 - y));
      const turn = (x1 - x) * (y2 - y) - (y1 - y) * (x2 - x);
      assert.ok(Math.abs(turn) < 1e-6 * 1280 * 1280);
      assert.ok(takes > 0.3 && takes < 1.2);
    }
  });

  it('fall about as often as they should, and only in the dark', async () => {
    const page = await open({ night: true, prepare: clock(WINTER_NIGHT) });
    const count = (hours) =>
      page.evaluate((hours) => {
        let fell = 0;
        let last = state.star;
        for (let t = 0; t < hours * 3600; t += 0.1) {
          tickNight(0.1);
          if (state.star && state.star != last) fell++;
          last = state.star;
        }
        return fell / hours;
      }, hours);
    const { hourly } = await page.evaluate(() => showerAt(Date.now()));
    const fell = await count(20);
    assert.ok(Math.abs(fell / hourly - 1) < 0.15, `${fell} instead of ${hourly}`);
    await page.evaluate(() => (state.dark = false));
    assert.equal(await count(2), 0);
    await page.done();
  });

  it('can be seen, but not through clouds', async () => {
    const page = await open({ night: true });
    const brightest = (cloud) =>
      page.evaluate((cloud) => {
        weather.now.cloud = cloud;
        const look = (star) => {
          state.star = star;
          render();
          const [x, y] = [900, 300].map((v) => v * view.dpr);
          const pixels = new Uint8Array(4 * 60 * 60);
          gl.readPixels(x, canvas.height - y - 30, 60, 60, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          return Math.max(...pixels.filter((_, i) => i % 4 == 0));
        };
        return look({ line: [880, 290, 960, 310], gone: 0.5, takes: 1 }) - look(null);
      }, cloud);
    assert.ok((await brightest(0)) > 60);
    assert.ok((await brightest(1)) < 12);
    await page.done();
  });

  it('get a mention from one of the animals, once', async () => {
    const page = await visit({ groves: [{ years: 12, trees: 5 }], now: WINTER_NIGHT });
    const said = () =>
      page.evaluate(() => {
        const all = [];
        for (let t = 0; t < 90; t += 1 / 10) {
          tick(1 / 10);
          const text = yard.talker && $('thought').textContent.trim();
          if (text && all.at(-1) != text) all.push(text);
        }
        return all.filter((text) => text.includes('Geminids'));
      });
    const first = await said();
    assert.equal(first.length, 1);
    assert.match(first[0], /^It’s the Geminids\.\s+Look up\./);
    assert.deepEqual(await said(), []);
    await page.done();
  });

  it('stay away if you’ve asked for less movement', async () => {
    const page = await open({ night: true, reducedMotion: 'reduce', prepare: clock(WINTER_NIGHT) });
    assert.equal(
      await page.evaluate(() => {
        for (let t = 0; t < 7200; t++) tickNight(1);
        return state.star;
      }),
      null,
    );
    await page.done();
  });

  it('have a peak and a place in the sky', () => {
    for (const [name, [peak, most, before, after, ascension, declination, speed]] of Object.entries(
      SHOWERS,
    )) {
      assert.ok(peak >= 0 && peak < 360 && ascension >= 0 && ascension < 360, name);
      assert.ok(most >= 10 && most <= 150 && before > 0 && after > 0, name);
      assert.ok(Math.abs(declination) < 90 && speed > 10 && speed < 72, name); // nothing of ours goes any faster
    }
  });
});
