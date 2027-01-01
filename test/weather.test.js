'use strict';

// Tries every kind of weather. Mostly it's the test that says what it's like. Where it's the real server code,
// that has a stand-in for Open-Meteo, which is in local.js.

const { after, before, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { AT_ONCE, open, step } = require('./browser.js');
const { openMeteo, serve, settings, worker } = require('./local.js');
const { arrive, clock, visit } = require('./visit.js');

const MINUTE = 60 * 1000;
const JULY = Date.UTC(2027, 6, 1, 11); // the middle of the day in London
const JANUARY = Date.UTC(2027, 0, 15, 12);

const REPORTS = {
  clear: { code: 0, temperature: 21, wind: 6, gusts: 14, cloud: 10 },
  clouds: { code: 2, temperature: 21, wind: 6, gusts: 14, cloud: 55 },
  overcast: { code: 3, temperature: 21, wind: 6, gusts: 14, cloud: 100 },
  fog: { code: 45, temperature: 9, wind: 3, gusts: 7, cloud: 100 },
  drizzle: { code: 51, temperature: 12, wind: 9, gusts: 18, cloud: 90 },
  rain: { code: 63, temperature: 12, wind: 14, gusts: 30, cloud: 40 },
  downpour: { code: 82, temperature: 12, wind: 14, gusts: 30, cloud: 100 },
  snow: { code: 75, temperature: -2, wind: 14, gusts: 30, cloud: 100 },
  storm: { code: 95, temperature: 19, wind: 30, gusts: 70, cloud: 100 },
  wind: { code: 1, temperature: 15, wind: 52, gusts: 85, cloud: 30 },
  gusts: { code: 1, temperature: 15, wind: 18, gusts: 75, cloud: 0 },
  heat: { code: 0, temperature: 39, wind: 6, gusts: 14, cloud: 0 },
};

/* ---------- the server ---------- */

describe('finding out what it’s like', () => {
  const LONDON = { latitude: '51.50853', longitude: '-0.12574' };

  async function ask({ near, cf = LONDON, headers, ...options } = {}, env) {
    openMeteo.asked = [];
    const address = `https://example.com/api/weather${near ? `?near=${near}` : ''}`;
    const question = Object.assign(new Request(address, { headers, ...options }), { cf });
    const answer = await (await worker).fetch(question, { ...settings(), ...env });
    const text = await answer.text();
    const spot = openMeteo.asked.map(({ address }) => {
      const { latitude, longitude } = Object.fromEntries(new URL(address).searchParams);
      return `${latitude},${longitude}`;
    });
    return {
      status: answer.status,
      report: text.startsWith('{') ? JSON.parse(text) : text,
      spot: spot.join(' '),
      keep: answer.headers.get('Cache-Control'),
    };
  }
  const usual = openMeteo.answer;
  after(() => (openMeteo.answer = usual));

  it('tells Open-Meteo a spot on the map, and nothing about who’s asking', async () => {
    openMeteo.answer = () =>
      Response.json({
        latitude: 51.5,
        current: {
          time: '2027-07-01T11:00',
          weather_code: 63,
          temperature_2m: 11.3,
          wind_speed_10m: 22,
          wind_gusts_10m: '<b>a lot</b>',
          cloud_cover: null,
          is_day: 1,
        },
      });
    const headers = { 'CF-Connecting-IP': '192.0.2.1', Cookie: 'secret', Referer: 'https://example.com/me' };
    const { status, report, spot, keep } = await ask({ headers });
    assert.deepEqual([status, spot], [200, '51.5,0'], 'to the nearest half a degree');
    // only what it asked for, and only if that's a number
    assert.deepEqual(report, { code: 63, temperature: 11.3, wind: 22 });
    assert.equal(keep, 'private, max-age=900');

    const [{ address, how }] = openMeteo.asked;
    assert.equal(
      address,
      'https://api.open-meteo.com/v1/forecast?latitude=51.5&longitude=0' +
        '&current=weather_code,temperature_2m,wind_speed_10m,wind_gusts_10m,cloud_cover',
    );
    assert.deepEqual(Object.keys(how).sort(), ['cf', 'signal']);
    assert.deepEqual(how.cf, {
      cacheEverything: true,
      cacheTtlByStatus: { '200-299': 900, '300-599': 60 },
    });
  });

  it('goes by the connection, unless that’s nowhere near the clock', async () => {
    openMeteo.answer = usual;
    const places = {
      // where the connection is, where the clock is, and which of them it asks about
      'New York and New York': ['40.71,-74.01', '40.7,-74', '40.5,-74'],
      'Dallas and New York': ['32.78,-96.8', '40.7,-74', '33,-97'],
      'Perth and Sydney': ['-31.95,115.86', '-33.9,151.2', '-32,116'],
      'a VPN in New York, and London': ['40.71,-74.01', '51.5,-0.1', '51.5,0'],
      'a VPN in Amsterdam, and Auckland': ['52.37,4.9', '-36.9,174.8', '-37,175'],
      'both sides of the date line': ['-18.1,178.4', '-14.3,-170.7', '-18,178.5'],
      'the other end of the world': ['40,-3', '-40,177', '-40,177'],
      'no clock': ['40.71,-74.01', '', '40.5,-74'],
      'nonsense for a clock': ['40.71,-74.01', 'here,there', '40.5,-74'],
      'a clock off the map': ['40.71,-74.01', '99,999', '40.5,-74'],
      'half a clock': ['40.71,-74.01', '51.5', '40.5,-74'],
      'no connection': [',', '51.5,-0.1', '51.5,0'],
      'neither of them': [',', '', ''],
    };
    for (const [name, [network, near, expected]] of Object.entries(places)) {
      const [latitude, longitude] = network.split(',').map((degrees) => degrees || undefined);
      const { status, spot, report } = await ask({ near, cf: { latitude, longitude } });
      assert.deepEqual([status, spot], [200, expected], name);
      assert.equal(report.code, expected ? 0 : undefined, name);
    }
    assert.equal((await ask({ near: '51.5,-0.1', cf: undefined })).spot, '51.5,0');
    assert.equal((await ask({ near: '51.5,-0.1', cf: null })).spot, '51.5,0', 'as when it runs elsewhere');
  });

  it('shrugs when Open-Meteo doesn’t know', async (t) => {
    const log = t.mock.method(console, 'error', () => {});
    const answers = {
      'too many questions': () => new Response('{"error":true,"reason":"Limit"}', { status: 429 }),
      'not JSON': () => new Response('<h1>Bad gateway</h1>'),
      'something else': () => Response.json({ error: true }),
      'no answer': () => Promise.reject(new TypeError('fetch failed')),
      'no time': () => Promise.reject(new DOMException('The operation timed out', 'TimeoutError')),
    };
    for (const [name, answer] of Object.entries(answers)) {
      openMeteo.answer = answer;
      const { status, report, keep } = await ask();
      assert.deepEqual([status, report, keep], [200, {}, 'private, max-age=300'], name);
    }
    assert.equal(log.mock.callCount(), Object.keys(answers).length);
    assert.match(log.mock.calls[0].arguments[0], /says 429/);
    for (const { arguments: words } of log.mock.calls) {
      assert.equal(JSON.parse(words[0]).what, 'weather');
      assert.doesNotMatch(words.join(), /51|0\.1|latitude/, 'that’s where somebody is');
    }
    openMeteo.answer = () => Response.json({ current: {} });
    assert.deepEqual((await ask()).report, {});
  });

  it('is only there for its own page, and not too often', async () => {
    openMeteo.answer = usual;
    const other = await ask({ headers: { Origin: 'https://elsewhere.example' } });
    assert.deepEqual([other.status, other.spot], [403, '']);
    assert.equal((await ask({ headers: { Origin: 'https://example.com' } })).status, 200);
    assert.deepEqual([(await ask({ method: 'POST', body: '{}' })).status, openMeteo.asked.length], [404, 0]);
    const old = await (await worker).fetch(new Request('https://example.com/api/open'), settings());
    assert.equal(old.status, 404, 'the rest isn’t for looking at');

    const keys = [];
    const LIMIT = {
      async limit({ key }) {
        return { success: keys.push(key) < 2 };
      },
    };
    const headers = { 'CF-Connecting-IP': '192.0.2.1' };
    assert.equal((await ask({ headers }, { LIMIT })).status, 200);
    const often = await ask({ headers }, { LIMIT });
    assert.deepEqual([often.status, often.spot, often.keep], [429, '', 'no-store']);
    assert.deepEqual(keys, ['192.0.2.1', '192.0.2.1']);
  });
});

/* ---------- the page ---------- */

describe('the weather on the page', { concurrency: AT_ONCE }, () => {
  let server;
  before(async () => (server = await serve()));
  after(() => server?.close());

  // Opens the page on that day, with that weather.
  const start = (report, { now = JULY, search = '', ...options } = {}) =>
    open({
      where: server.address + search,
      night: null,
      prepare: clock(now),
      weather: report,
      ...options,
    });
  // the page's questions about the weather
  const listen = (page) => {
    const asked = [];
    page.on('request', (request) => {
      const { pathname, search } = new URL(request.url());
      if (pathname == '/api/weather') asked.push(search);
    });
    return asked;
  };
  // Until the page has the answer. Then it still has to come over the hill, which takes up to ten seconds.
  const known = (page) => page.waitForFunction(() => weather.from == 'report', null, { polling: 50 });
  async function under(report, options) {
    const page = await start(report, options);
    await known(page);
    await step(page, 11);
    return page;
  }
  // The same for a thicket with some trees in it. The server doesn't know what day the page thinks it is, so
  // here that's today.
  async function thicketUnder(report, email, options) {
    const page = await start(report, { prepare: undefined, ...options });
    await page.evaluate(async (email) => {
      for (const trees of [12, 3, 3])
        await store.plant(email, newId(), { strokes: DOODLES[0], floor: 0 }, trees);
      logIn(email);
    }, email);
    await page.click('#mine');
    await arrive(page);
    await known(page);
    await step(page, 11);
    return page;
  }

  const sky = (page) =>
    page.evaluate(() => {
      const round = (amounts) =>
        Object.fromEntries(
          Object.entries(amounts)
            .filter(([, much]) => much > 0.005)
            .map(([what, much]) => [what, +much.toFixed(2)]),
        );
      const { rain, snow, heat } = moment().outside;
      return {
        now: round(weather.now),
        here: round({ rain, snow, heat }), // what the season on the screen makes of it
        line: $('outside').matches('.off') ? '' : $('outside').textContent,
        umbrella: $('you').matches('.wet'),
      };
    });

  it('is the same as outside', async () => {
    openMeteo.answer = () =>
      Response.json({
        current: {
          weather_code: 63,
          temperature_2m: 12,
          wind_speed_10m: 14,
          wind_gusts_10m: 30,
          cloud_cover: 40,
        },
      });
    const page = await start(null); // so this one is up to the server
    const asked = listen(page);
    await known(page);
    assert.deepEqual(asked, [], 'it only asks once');
    const [{ address }] = openMeteo.asked.slice(-1);
    assert.match(address, /\?latitude=51\.5&longitude=0&current=/);
    await step(page, 11);
    assert.deepEqual(await sky(page), {
      now: { cloud: 0.75, rain: 0.7 },
      here: { rain: 0.7 },
      line: 'Raining near you, says Open-Meteo',
      umbrella: true,
    });
    await page.waitForFunction(
      () => $('outside').checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }),
      null,
      { polling: 50 },
    );
    // for whoever can't see it, the picture is still about the tree
    await page.evaluate(() => setWeather({ cloud: 1 }));
    assert.match(
      await page.getAttribute('#gl', 'aria-label'),
      /your tree .* 16 metres tall\. Paid off in 2066/,
    );
    const link = await page.evaluate(() => {
      const { href, target, rel } = $('outside').querySelector('a');
      return [href, target, rel];
    });
    assert.deepEqual(link, ['https://open-meteo.com/', '_blank', 'noopener']);
    await page.done();
  });

  it('has a word for everything', async () => {
    const page = await start(REPORTS.clear);
    await known(page);
    const words = await page.evaluate((reports) => {
      const out = {};
      for (const [name, report] of Object.entries(reports)) {
        const amounts = understand(report);
        for (const [what, much] of Object.entries(amounts))
          if (!(much >= 0 && much <= 1)) throw Error(`${name}: ${what} is ${much}`);
        out[name] = describe(amounts);
      }
      return out;
    }, REPORTS);
    assert.deepEqual(words, {
      clear: '',
      clouds: 'A few clouds',
      overcast: 'Cloudy',
      fog: 'Foggy',
      drizzle: 'Drizzling',
      rain: 'Raining',
      downpour: 'Pouring',
      snow: 'Snowing',
      storm: 'Stormy',
      wind: 'Windy',
      gusts: 'Windy',
      heat: 'Hot',
    });

    // Every code there is, from https://open-meteo.com/en/docs, and one that there isn't. Nothing may come
    // down without a cloud.
    const codes = await page.evaluate(() => {
      const is = {};
      for (let code = 0; code < 110; code++) {
        const amounts = understand({ code });
        const { rain, snow, fog, storm, cloud } = amounts;
        if ((rain || snow) && cloud < 0.7) throw Error(`There’s no cloud for ${code}`);
        const kind = storm ? 'storm' : snow ? 'snow' : rain ? 'rain' : fog ? 'fog' : '';
        if (kind) (is[kind] ??= []).push(code);
      }
      return is;
    });
    assert.deepEqual(codes, {
      fog: [45, 48],
      rain: [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82],
      snow: [71, 73, 75, 77, 85, 86],
      storm: Array.from({ length: 15 }, (_, i) => 95 + i),
    });
    await page.done();
  });

  it('says nothing when there’s nothing to see', async () => {
    const page = await under(REPORTS.clear);
    assert.deepEqual(await sky(page), { now: {}, here: {}, line: '', umbrella: false });
    assert.ok(!(await page.isVisible('#outside')));
    // that's for real, so it doesn't make anything up either
    await step(page, 120);
    assert.deepEqual((await sky(page)).now, {});
    await page.done();
  });

  it('comes and goes slowly, and it never rains without a cloud', async () => {
    const page = await start(REPORTS.storm);
    await known(page);
    const watch = (seconds) =>
      page.evaluate((seconds) => {
        const { now } = weather;
        const out = { most: 0, dry: true, seconds: 0 };
        for (let t = 0; t < seconds; t += 1 / 20) {
          const was = { ...now };
          tick(1 / 20);
          for (const what in now) out.most = Math.max(out.most, Math.abs(now[what] - was[what]) * 20);
          // there's a cloud before the first drop, and after the last one
          if (Math.max(now.rain, now.snow, now.storm) > 0.01 && now.cloud < 0.29) out.dry = false;
          if (Object.keys(now).some((what) => now[what] != was[what])) out.seconds = t;
        }
        return out;
      }, seconds);
    const coming = await watch(20);
    assert.ok(coming.most < 0.21, `it jumps by ${coming.most} a second`);
    assert.ok(coming.dry && coming.seconds > 4 && coming.seconds < 11, JSON.stringify(coming));
    assert.equal((await sky(page)).now.storm, 1);

    await page.evaluate(() => setWeather({}));
    const going = await watch(20);
    assert.ok(going.most < 0.21 && going.dry, JSON.stringify(going));
    assert.deepEqual((await sky(page)).now, {});
    await page.done();
  });

  it('looks again every half hour, but only while you’re there', async () => {
    let report = REPORTS.rain;
    const page = await start((route) => route.fulfill({ json: report }));
    const asked = listen(page);
    await known(page);
    const wait = async (minutes) => {
      const before = asked.length;
      await page.evaluate((time) => later(time), minutes * MINUTE);
      await page.waitForTimeout(100);
      assert.equal(asked.length, before, 'nobody’s looking');
      await step(page, 1);
      await page.waitForTimeout(300);
      return asked.length - before;
    };
    // a good answer is good for half an hour
    const answered = () =>
      page.waitForFunction(() => weather.due > Date.now() + 20 * MINUTE, null, { polling: 50 });
    assert.equal(await wait(28), 0);
    report = REPORTS.snow;
    assert.equal(await wait(3), 1);
    await answered();
    await step(page, 11);
    assert.equal((await sky(page)).line, 'Snowing near you, says Open-Meteo');

    // when it can't get through it hangs on to what it knew, and tries again sooner
    report = {};
    assert.equal(await wait(31), 1);
    await step(page, 30);
    assert.equal((await sky(page)).line, 'Snowing near you, says Open-Meteo');
    assert.equal(await wait(3), 0);
    report = REPORTS.clouds;
    assert.equal(await wait(3), 1);
    await answered();
    await step(page, 11);
    assert.equal((await sky(page)).line, 'A few clouds near you, says Open-Meteo');
    assert.equal(asked[0], '?near=51.6,-1.1', 'the middle of the time zone');
    await page.done();
  });

  it('gives a clock that isn’t set to a place no say in it', async () => {
    const page = await start(REPORTS.clear, { timezoneId: 'UTC' });
    const asked = listen(page);
    await known(page);
    await page.evaluate((time) => later(time), 31 * MINUTE);
    const [request] = await Promise.all([page.waitForRequest('**/api/weather*'), step(page, 1)]);
    assert.equal(new URL(request.url()).search, '');
    assert.deepEqual(asked, ['']);
    await page.done();
  });

  // Runs through the made-up weather, and writes down what there was and for how long.
  const diary = (page, minutes) =>
    page.evaluate((minutes) => {
      const out = [];
      for (let t = 0; t < 60 * minutes; t += 1 / 20) {
        tick(1 / 20);
        const what = Object.keys(KINDS).find((kind) =>
          Object.entries(weather.next).every(([part, much]) => much == (KINDS[kind][part] ?? 0)),
        );
        if (out.at(-1)?.what == what) out.at(-1).seconds += 1 / 20;
        else out.push({ what, seconds: 1 / 20 });
      }
      return out.map(({ what, seconds }) => ({ what, seconds: Math.round(seconds) }));
    }, minutes);

  it('gets made up when nobody knows', async () => {
    const usual = {
      [Date.UTC(2027, 3, 10, 11)]: ['rain', 'storm', 'wind'],
      [JULY]: ['heat', 'rain', 'storm', 'wind'],
      [Date.UTC(2027, 9, 10, 11)]: ['fog', 'rain', 'storm', 'wind'],
      [JANUARY]: ['fog', 'snow', 'wind'],
    };
    for (const [now, kinds] of Object.entries(usual)) {
      const page = await start({}, { now: +now });
      await page.waitForFunction(() => weather.left < Infinity, null, { polling: 50 });
      const days = await diary(page, 15);
      assert.deepEqual(days[0], { what: 'clear', seconds: 18 }, 'the page comes in first');
      const spells = days.filter((_, i) => i % 2).map(({ what }) => what);
      assert.deepEqual([...new Set(spells)].sort(), kinds);
      // everything has a turn before anything comes back
      assert.deepEqual(spells.slice(0, kinds.length).sort(), kinds);
      for (const [i, { what, seconds }] of days.slice(1, -1).entries()) {
        if (i % 2) assert.deepEqual([what, seconds], ['clear', 30]);
        else assert.ok(seconds == 40 && what != 'clear' && what != days[i + 3]?.what, JSON.stringify(days));
      }
      await page.evaluate(() => setWeather(KINDS.rain));
      await step(page, 11);
      const { now: rain, line } = await sky(page);
      assert.deepEqual([rain.rain, line], [0.7, ''], 'there’s nobody who says so');
      await page.done();
    }
  });

  it('gets made up without a server too, and stops when somebody knows after all', async () => {
    const alone = await open({ weather: null, night: null });
    const asked = listen(alone);
    const [first, second] = await diary(alone, 0.5);
    assert.deepEqual(first, { what: 'clear', seconds: 18 });
    assert.notEqual(second.what, 'clear');
    assert.deepEqual(asked, []);
    await alone.done();

    let answer = (route) => route.fulfill({ status: 503, json: { error: 'Not now' } });
    const page = await start((route) => answer(route));
    await page.waitForFunction(() => weather.left < Infinity, null, { polling: 50 });
    await step(page, 25);
    assert.notDeepEqual((await sky(page)).now, {});
    answer = (route) => route.fulfill({ json: REPORTS.clouds });
    await page.evaluate((time) => later(time), 6 * MINUTE);
    await step(page, 1);
    await known(page);
    await step(page, 120);
    assert.deepEqual((await sky(page)).now, { cloud: 0.55 });
    assert.equal((await sky(page)).line, 'A few clouds near you, says Open-Meteo');
    await page.done();
  });

  it('is whatever the address says, if it says so', async () => {
    const page = await start(REPORTS.clouds, { search: '?weather=storm' });
    const asked = listen(page);
    await page.evaluate((time) => later(time), 60 * MINUTE);
    const strikes = await page.evaluate(() => {
      let [strikes, was] = [0, 0];
      for (let t = 0; t < 300; t += 1 / 20) {
        tick(1 / 20);
        if (weather.flash > was) strikes++;
        was = weather.flash;
      }
      return strikes;
    });
    assert.ok(strikes >= 18 && strikes <= 52, `${strikes} flashes in five minutes`);
    const { now, line } = await sky(page);
    assert.deepEqual([now, line], [{ cloud: 1, rain: 1, storm: 1, wind: 0.6 }, '']);
    assert.deepEqual(asked, []);
    await page.done();

    const other = await start(REPORTS.clouds, { search: '?weather=constructor' });
    await known(other);
    await other.done();
  });

  it('snows in winter and rains in summer, whatever comes down outside', async () => {
    const seasons = (page) =>
      page.evaluate(() =>
        [0, 1, 2, 3].map((season) => {
          goToSeason(season, true);
          tick(0);
          const { rain, snow, heat } = moment().outside;
          const all = { rain, snow, heat };
          const much = Object.keys(all).filter((what) => all[what] > 0.01);
          return much.map((what) => `${what} ${all[what].toFixed(2)}`).join(', ');
        }),
      );
    const cases = [
      // spring, summer, autumn and winter
      ['a wet day in July', JULY, REPORTS.rain, ['rain 0.70', 'rain 0.70', 'rain 0.70', 'snow 0.70']],
      ['a hot day in July', JULY, REPORTS.heat, ['heat 1.00', 'heat 1.00', 'heat 1.00', 'snow 0.45']],
      ['snow in January', JANUARY, REPORTS.snow, ['rain 1.00', 'rain 1.00', 'rain 1.00', 'snow 1.00']],
      ['rain in January', JANUARY, REPORTS.rain, ['rain 0.70', 'rain 0.70', 'rain 0.70', 'rain 0.70']],
      ['a fine day in January', JANUARY, REPORTS.clear, ['', '', '', '']],
      ['snow in July', JULY, REPORTS.snow, ['rain 1.00', 'snow 1.00', 'rain 1.00', 'snow 1.00']],
    ];
    for (const [name, now, report, expected] of cases) {
      const page = await under(report, { now });
      assert.deepEqual(await seasons(page), expected, name);
      await page.done();
    }

    // when it's made up there's always some snow in winter, or what would be the point of it
    const page = await start({}, { now: JANUARY });
    assert.deepEqual(await seasons(page), ['', '', '', 'snow 0.45']);
    await page.done();
    const asked = await start(null, { now: JULY, search: '?weather=snow' });
    await step(asked, 11);
    assert.deepEqual(await seasons(asked), ['snow 0.80', 'snow 0.80', 'snow 0.80', 'snow 0.80']);
    await asked.done();
  });

  it('puts up the umbrella by the drawing, but not in the thicket', async () => {
    const page = await under(REPORTS.rain);
    const atRest = (page) =>
      page.waitForFunction(() => !$('brolly').getAnimations().length, null, { polling: 50 });
    const parts = (page) =>
      page.evaluate(() =>
        ['brolly', 'side', 'arm'].filter((id) => {
          const { width, height } = $(id).getBoundingClientRect();
          return width * height > 0;
        }),
      );
    const yellow = (page) =>
      page.evaluate(async () => {
        const image = await createImageBitmap(await picture());
        const pen = new OffscreenCanvas(image.width, image.height).getContext('2d');
        pen.drawImage(image, 0, 0);
        const { data } = pen.getImageData(0, 0, image.width, image.height);
        let count = 0;
        for (let i = 0; i < data.length; i += 4)
          if (data[i] == 0xf2 && data[i + 1] == 0xb3 && data[i + 2] == 0x3d) count++;
        return count;
      });
    await atRest(page);
    assert.deepEqual(await parts(page), ['brolly', 'arm']);
    assert.ok((await yellow(page)) > 50, 'it’s in the picture');
    await page.evaluate(() => setWeather({}));
    await step(page, 11);
    await atRest(page);
    assert.deepEqual(await parts(page), ['side', 'arm']);
    assert.equal(await yellow(page), 0);
    await page.done();

    const thicket = await thicketUnder(REPORTS.rain, 'wet@example.com');
    await atRest(thicket);
    const { here, line } = await sky(thicket);
    assert.deepEqual([here, line], [{ rain: 0.7 }, 'Raining near you, says Open-Meteo']);
    assert.deepEqual(await parts(thicket), ['side', 'arm']);
    await thicket.done();
  });

  it('holds still for people who don’t want things to move', async () => {
    const page = await start(REPORTS.storm, { reducedMotion: 'reduce' });
    await known(page);
    await step(page, 0.05);
    const { now, umbrella } = await sky(page);
    assert.deepEqual([now.rain, now.cloud, umbrella], [0.8, 1, true], 'straight away');
    const look = () =>
      page.evaluate(() => {
        render();
        return canvas.toDataURL();
      });
    const first = await look();
    for (const seconds of [3, 9, 20]) {
      await step(page, seconds);
      assert.ok(first == (await look()), `something has moved after ${seconds} seconds`);
    }
    assert.equal(await page.evaluate(() => weather.flash + weather.gust), 0);

    await page.evaluate(() => setWeather(understand({ code: 0, temperature: 39 })));
    await step(page, 0.05);
    const hot = await look();
    assert.notEqual(hot, first);
    await step(page, 3);
    assert.ok(hot == (await look()), 'the air shimmers');
    await page.done();

    const nobody = await start({}, { reducedMotion: 'reduce' });
    await nobody.waitForTimeout(300);
    await step(nobody, 40);
    assert.deepEqual((await sky(nobody)).now, {}, 'and it doesn’t make anything up');
    await nobody.done();
  });

  it('comes in with the words, not before them', async () => {
    const page = await start(REPORTS.clouds, { fades: true });
    await known(page);
    const when = await page.evaluate(() =>
      ['small', 'outside'].map((id) =>
        $(id)
          .getAnimations()
          .filter((one) => one.id == 'appear')
          .map((one) => one.effect.getTiming().delay),
      ),
    );
    assert.deepEqual(when[1], when[0]);
    assert.ok(when[0].length && when[0].every((delay) => delay > 1000));
    await page.done();
  });

  it('has a line at the top that isn’t in the way of anything', async () => {
    const sizes = [
      [320, 568],
      [390, 844],
      [667, 375],
      [844, 390],
      [899, 700],
      [900, 600],
      [1280, 800],
    ];
    const check = (page) =>
      page.evaluate(() => {
        const boxes = (what) => {
          const range = document.createRange();
          range.selectNodeContents(what);
          return [...range.getClientRects()].filter(({ width, height }) => width > 1 && height > 1);
        };
        // there's a lot of room above and below the letters
        const slim = ({ left, right, top, bottom, height }) => {
          return { left, right, top: top + height * 0.2, bottom: bottom - height * 0.2 };
        };
        const touch = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        const line = boxes($('outside')).map(slim);
        const seen = (one) => one.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
        const words = [...document.querySelectorAll('h1, #amount, #company')].filter(seen).flatMap(boxes);
        const things = [...document.querySelectorAll('#tag, #along button, #sun')]
          .filter(seen)
          .map((one) => one.getBoundingClientRect());
        const hits = [...words.map(slim), ...things].filter((box) => line.some((part) => touch(part, box)));
        const inside = line.every(({ left, right, top }) => left >= 0 && right <= innerWidth && top >= 0);
        const { height } = $('outside').querySelector('a').getBoundingClientRect();
        return { words: words.length > 1, hits: hits.length, inside, easy: height >= 24 };
      });
    for (const [width, height] of sizes) {
      const page = await under(REPORTS.clouds, { width, height });
      // the longest line
      await page.selectOption('#what', 'one-way');
      await page.selectOption('#seat', 'premium');
      await step(page, 1);
      assert.deepEqual(
        await check(page),
        { words: true, hits: 0, inside: true, easy: true },
        `${width} × ${height}`,
      );
      await page.done();
      const email = `cloudy-${width}@example.com`;
      const thicket = await thicketUnder(REPORTS.clouds, email, { width, height });
      assert.ok(await thicket.isVisible('#newer'));
      assert.deepEqual(
        await check(thicket),
        { words: true, hits: 0, inside: true, easy: true },
        `a thicket on ${width} × ${height}`,
      );
      await thicket.done();
    }
  });

  it('changes the scene, by day and by night', async () => {
    // How much of the scene is different with only this, in percent.
    const difference = (page) =>
      page.evaluate(() => {
        const { width, height } = canvas;
        const pen = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
        const shoot = (what) => {
          setWeather(what);
          Object.assign(weather.now, weather.next);
          Object.assign(weather, { due: Infinity, from: 'address', thunder: 0, flash: 0 });
          tick(0);
          render();
          if (gl.getError()) throw Error(`WebGL doesn’t like ${Object.keys(what)}`);
          pen.drawImage(canvas, 0, 0);
          return pen.getImageData(0, 0, width, height).data;
        };
        const out = {};
        for (const dark of [false, true]) {
          isNight = () => dark;
          const clear = shoot({});
          for (const what in weather.now) {
            // a few clouds, because a lot of them turn everything grey as well
            const now = shoot({ [what]: what == 'cloud' ? 0.4 : 1 });
            let count = 0;
            for (let i = 0; i < now.length; i += 4)
              if ([i, i + 1, i + 2].some((k) => Math.abs(now[k] - clear[k]) > 6)) count++;
            out[`${what} by ${dark ? 'night' : 'day'}`] = (100 * count) / (width * height);
          }
        }
        return out;
      });
    const least = { cloud: 2, fog: 10, rain: 0.4, snow: 0.1, storm: 20, wind: 1, heat: 20 };
    const pages = {
      'the drawing page': await start(REPORTS.clear),
      'the thicket': await visit({ groves: [{ years: 9, trees: 7 }] }),
    };
    await step(pages['the drawing page'], 9);
    for (const [name, page] of Object.entries(pages)) {
      const found = await difference(page);
      assert.equal(Object.keys(found).length, 14);
      for (const [what, much] of Object.entries(found))
        assert.ok(much > least[what.split(' ')[0]], `${what} on ${name}: ${much.toFixed(2)}%`);
      await page.done();
    }
  });
});
