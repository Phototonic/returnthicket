'use strict';

// How far along your flight the trees have got: in words, on the map, and as what's left of the trail in the
// sky. In a real browser, see browser.js.

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { open, step } = require('./browser.js');
const { arrive, settle, visit } = require('./visit.js');

const SUMMER = Date.parse('2027-07-10T12:30:00+01:00');
const LONDON = 770; // kg, there and back to New York
const SYDNEY = 2358; // and to Sydney

// Opens a thicket with a flight on its tab, a year after the trees went in.
const fly = ({ years = 1, trees = 5, tab = [LONDON], routes = ['London to New York'], ...options } = {}) =>
  visit({ groves: [{ years, trees }], tab, routes, now: SUMMER, ...options });

const ahead = async (page, years, slider = '#years') => {
  await page.$eval(
    slider,
    (slider, years) => {
      slider.value = years;
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    },
    years,
  );
  await step(page, 4);
};

// what it says under the number, and where that leads
const line = (page) =>
  page.evaluate(() => ({
    first: $('sub').textContent.split('\n')[0],
    where: $('spot').hidden ? null : $('spot').textContent,
    lines: Math.round($('sub').offsetHeight / parseFloat(getComputedStyle($('sub')).lineHeight)),
  }));
const card = (page) =>
  page.evaluate(() => ({
    isOpen: chart.open,
    title: $('chart-title').textContent,
    trip: $('chart-trip').textContent,
    flown: `${$('flown').textContent} ${$('flown-of').textContent}`,
    speed: `${$('speed').textContent} ${$('speed-of').textContent}`,
    lands: `${$('lands').textContent} ${$('lands-of').textContent}`,
    later: $('chart-later').textContent,
    pacing: $('pacing').textContent,
  }));

// Which share of the map has that colour, give or take a bit.
const painted = (page, colour) =>
  page.evaluate((colour) => {
    const { width, height } = $('globe');
    const { data } = $('globe').getContext('2d').getImageData(0, 0, width, height);
    const want = [1, 3, 5].map((i) => parseInt(PRINT[colour].slice(i, i + 2), 16));
    let count = 0;
    for (let i = 0; i < data.length; i += 4) count += want.every((v, k) => Math.abs(data[i + k] - v) < 9);
    return count / (width * height);
  }, colour);

describe('the route', { concurrency: 2 }, () => {
  it('finds the flight again by its name', async () => {
    const page = await fly();
    const found = await page.evaluate(() => {
      const ask = (name, kg) => {
        const trip = findTrip(name, kg);
        return trip && [trip.from, trip.to].map(({ name, country }) => `${name} ${country.code}`).join(' - ');
      };
      const all = [];
      const wrong = [];
      // every city with a name it shares, and a few hundred others, in every kind of seat
      const count = {};
      for (const { name } of CITIES) count[name] = (count[name] ?? 0) + 1;
      const some = CITIES.filter(({ name }, i) => count[name] > 1 || i % 12 == 0 || / to |, /.test(name));
      const seats = [...$('seat').options].map(({ value }) => value);
      some.forEach((from, i) => {
        const to = some[(i * 7 + 3) % some.length];
        if (from == to) return;
        const trip = { from, to, oneWay: i % 3 == 0, seat: seats[i % 4] };
        const kg = Math.round(flightDebt(trip).kg);
        const back = findTrip(routeName(trip), kg);
        all.push(trip);
        // the same name and the same weight is as good as it gets
        const isSame =
          back?.from.name == from.name &&
          back.to.name == to.name &&
          back.oneWay == trip.oneWay &&
          Math.abs(flightDebt(back).kg - kg) < 1;
        if (!isSame) wrong.push(routeName(trip));
      });
      return {
        wrong,
        count: all.length,
        big: ask('London to New York', 1),
        small: ask(
          'London to Vancouver',
          Math.round(
            flightDebt({
              from: CITIES.find(({ name, country }) => name == 'London' && country.code == 'CA'),
              to: CITIES.find(({ name }) => name == 'Vancouver'),
              seat: 'economy',
            }).kg,
          ),
        ),
        none: ask('Atlantis to New York', 770),
      };
    });
    assert.deepEqual(found.wrong, []);
    assert.ok(found.count > 400, found.count);
    assert.equal(found.big, 'London GB - New York US');
    assert.equal(found.small, 'London CA - Vancouver CA');
    assert.equal(found.none, null);
    await page.done();
  });

  it('says where they’ve got to, all the way there and back', async () => {
    const page = await fly();
    const said = await page.evaluate(() => {
      const one = distance(...['London', 'New York'].map((name) => findTrip(`${name} to Oslo`, 0).from));
      const trip = { ...findTrip('London to New York', 770), one, total: one * 2 };
      const at = (km) => whereNow({ ...trip, gone: km, share: km / trip.total });
      const single = { ...trip, oneWay: true, total: one };
      return {
        start: [0, 0.05, 0.5, 2, 10, 40].map(at),
        middle: [one * 0.45, one - 30, one, one + 40, one * 1.55, one * 2 - 50, one * 2].map(at),
        landed: whereNow({ ...single, gone: one, share: 1 }),
        sydney: [0.2, 0.5, 0.8].map((t) => {
          const far = findTrip('London to Sydney', 0);
          const one = distance(far.from, far.to);
          return whereNow({ ...far, one, total: one * 2, gone: one * t, share: t / 2 });
        }),
      };
    });
    assert.deepEqual(said.start, [
      'Now boarding',
      'Still at the gate',
      'Taxiing',
      'Still on the runway',
      'Just off the ground',
      'Leaving London',
    ]);
    assert.deepEqual(said.middle, [
      'Over the Atlantic',
      'Landing in New York',
      'Landed in New York',
      'Landed in New York',
      'Back over the Atlantic',
      'Nearly home',
      'Home again',
    ]);
    assert.equal(said.landed, 'Landed in New York');
    for (const where of said.sydney) assert.match(where, /^(Over|Near|Off) \p{Lu}?\p{L}/u);
    await page.done();
  });

  it('knows land from sea, on both sides of the date line', async () => {
    const page = await fly();
    const found = await page.evaluate(() => ({
      dry: [[2, 47], [-100, 40], [135, -25], [178, 67], [-176, 66], [0, -85], [175.5, -39]].map(isLand), // prettier-ignore
      wet: [[-40, 45], [-160, 20], [51, 42], [179, 20], [0, 88], [-85, 60], [5, 39]].map(isLand), // prettier-ignore
      names: [[-40, 45], [-160, 30], [18, 35], [75, -20], [3, 57], [0, 88]].map((spot) => below(onGlobe(...spot))), // prettier-ignore
    }));
    assert.deepEqual(new Set(found.dry), new Set([true]), 'land');
    assert.deepEqual(new Set(found.wet), new Set([false]), 'sea');
    assert.deepEqual(found.names, [
      'over the Atlantic',
      'over the Pacific',
      'over the Mediterranean',
      'over the Indian Ocean',
      'over the North Sea',
      'over the Arctic',
    ]);
    await page.done();
  });

  it('opens a map that goes along with the slider', async () => {
    const page = await fly();
    assert.deepEqual(await line(page), {
      first: 'of 770 kg soaked up. Just off the ground',
      where: 'Just off the ground',
      lines: 2,
    });
    await page.click('#spot');
    await step(page, 0.1);
    let now = await card(page);
    assert.ok(now.isOpen);
    assert.deepEqual([now.title, now.trip, now.later], [
      'Just off the ground',
      'London to New York and back',
      'Look ahead',
    ]); // prettier-ignore
    assert.match(now.flown, /^\d+ km of 11,100$/);
    assert.match(now.speed, /^[\d.]+ m an hour$/);
    assert.match(now.lands, /^20\d\d give or take \d+$/);
    const year = Math.floor(await page.evaluate(() => thicket.payday));
    assert.equal(parseInt(now.lands), year, 'the same year as under the number');
    assert.ok((await painted(page, 'land')) > 0.1);
    const before = await painted(page, 'pop');

    await ahead(page, 20, '#chart-years');
    now = await card(page);
    assert.equal(now.later, 'In 20 years');
    assert.equal(await page.evaluate(() => thicket.look), 20);
    assert.match(now.title, /^Back /);
    assert.ok((await painted(page, 'pop')) > before * 2, 'more of it is flown');
    assert.match(await page.getAttribute('#chart-years', 'aria-valuetext'), /: Back /);

    await ahead(page, 50, '#chart-years');
    now = await card(page);
    assert.deepEqual([now.title, now.speed], ['Home again', 'Parked for good']);
    assert.match(now.flown, /^11,100 km of 11,100$/);
    await page.click('#chart .shut');
    await step(page, 0.5);
    assert.equal((await card(page)).isOpen, false);
    assert.equal((await line(page)).where, 'Home again');
    await page.done();
  });

  it('has the land where it belongs', async () => {
    const page = await fly();
    const share = async (name) => {
      await page.evaluate((name) => (routes['flight 0'] = name), name);
      await ahead(page, 12);
      await page.evaluate(() => openChart());
      await step(page, 0.1);
      const land = await painted(page, 'land');
      await page.keyboard.press('Escape');
      return land;
    };
    for (const name of ['Sydney to Los Angeles', 'Auckland to Honolulu', 'Santiago to Sydney'])
      assert.ok((await share(name)) < 0.3, name);
    for (const name of ['Nairobi to Cairo', 'Denver to Chicago', 'Moscow to Beijing'])
      assert.ok((await share(name)) > 0.5, name);
    await page.done();
  });

  it('starts out at the airport', async () => {
    const page = await fly({ years: 3 / 365.25 });
    assert.equal((await line(page)).where, 'Taxiing');
    await page.click('#spot');
    await step(page, 0.1);
    assert.ok((await painted(page, 'runway')) > 0.04, 'there’s a runway');
    assert.match((await card(page)).flown, /^0\.\d\d km of 11,100$/);
    await ahead(page, 5);
    assert.ok((await painted(page, 'runway')) < 0.01, 'and then it’s gone');
    await page.done();
  });

  it('pays off one flight after the other', async () => {
    const page = await fly({
      trees: 7,
      tab: [158, SYDNEY],
      routes: ['Sydney to Brisbane', 'London to Sydney'],
    });
    await page.click('#spot');
    await step(page, 0.1);
    assert.equal((await card(page)).trip, '1 of 2 on your tab: Sydney to Brisbane and back');
    await ahead(page, 20);
    const now = await card(page);
    assert.equal(now.trip, '2 of 2 on your tab: London to Sydney and back');
    const [year, payday] = await page.evaluate(() => [parseInt($('lands').textContent), thicket.payday]);
    assert.equal(year, Math.floor(payday));
    // whatever went on the tab first goes first, wherever it is in the list
    await page.evaluate(() => (thicket.tab[0].added += 1000));
    await ahead(page, 0);
    assert.equal((await card(page)).trip, '1 of 2 on your tab: London to Sydney and back');
    await page.done();
  });

  it('says so if the trees won’t get there', async () => {
    const page = await fly({ trees: 1, tab: [SYDNEY], routes: ['London to Sydney'] });
    await page.click('#spot');
    await step(page, 0.1);
    const now = await card(page);
    const short = await page.evaluate(() => $('sub').textContent.match(/(\d+) trees? short/)[0]);
    assert.equal(now.lands, `Never ${short}`);
    assert.match(now.pacing, / It gives up (back )?(over|near|off) \p{L}[^.]+\.$/u);
    await page.done();
  });

  it('leaves it at the number if it doesn’t know the flight', async () => {
    const page = await fly({ routes: [] });
    assert.deepEqual(await line(page), { first: 'of 770 kg soaked up.', where: null, lines: 2 });
    await page.evaluate(() => openChart());
    await step(page, 0.1);
    assert.equal((await card(page)).isOpen, false, 'there’s no map either');

    // driving isn’t a flight, whatever it’s called
    await page.evaluate(() => {
      thicket.tab[0].kind = 'drive';
      routes['flight 0'] = 'London to New York';
    });
    await step(page, 0.1);
    assert.equal((await line(page)).where, null);
    await page.done();
  });

  it('leaves a trail in the sky until it’s paid off', async () => {
    const trail = async (options) => {
      const page = await fly(options);
      await page.evaluate(() => {
        window.trails = [];
        const draw = drawTrail;
        drawTrail = (trail, along, paid, ...rest) => {
          trails.push(paid);
          draw(trail, along, paid, ...rest);
        };
      });
      const shares = [];
      for (const years of [0, 10, 20, 50]) {
        await ahead(page, years);
        shares.push(await page.evaluate(() => (trails.splice(0).at(-1) ?? null)?.toFixed(4)));
      }
      await page.done();
      return shares;
    };
    // on a phone that has never heard of the flight it’s the same
    const [known, unknown] = await Promise.all([trail(), trail({ routes: [] })]);
    assert.deepEqual(unknown, known);
    assert.ok(known[0] < 0.01 && known[1] > 0.05 && known[2] > known[1] + 0.2, known.join());
    assert.equal(known[3], undefined);
  });

  it('keeps to two lines, and the card fits a phone', async () => {
    for (const [width, height] of [
      [320, 568],
      [360, 640],
      [390, 844],
    ]) {
      const page = await fly({ width, height, hasTouch: true, isMobile: true });
      const wide = await page.evaluate(() => {
        const found = [];
        const places = ['Back over the Southern Ocean', 'Back over the United States', 'Still on the runway'];
        for (const all of ['94 kg', '770 kg', '12.4 tonnes'])
          for (const place of [...places, 'Near Blagoveshchensk', 'Taxiing']) {
            thicket.tab[0].kg = all.endsWith('kg') ? parseInt(all) : 12400;
            const usual = whereNow;
            whereNow = () => place;
            tellThicket();
            whereNow = usual;
            const lines = $('sub').offsetHeight / parseFloat(getComputedStyle($('sub')).lineHeight);
            if (Math.round(lines) > 2) found.push(`${$('sub').textContent} ${lines}`);
          }
        thicket.tab[0].kg = 770;
        return found;
      });
      assert.deepEqual(wide, [], `${width}`);
      await step(page, 0.1);
      await page.tap('#spot');
      await step(page, 0.1);
      const box = await page.evaluate(() => {
        const { left, right, top, bottom } = chart.getBoundingClientRect();
        const body = chart.lastElementChild;
        return [left >= 0, right <= innerWidth, top >= 0, bottom <= innerHeight, body.scrollWidth <= body.clientWidth]; // prettier-ignore
      });
      assert.deepEqual(new Set(box), new Set([true]), `${width}: ${box}`);
      await page.done();
    }
  });

  it('knows the flight you’ve just added', async () => {
    const page = await fly({ tab: [], routes: [] });
    await page.evaluate(() => openTab());
    await page.click('#put-on');
    await page.keyboard.press('Escape');
    await step(page, 0.1);
    assert.equal((await line(page)).where, 'Just off the ground');
    await page.reload();
    await arrive(page);
    await step(page, 1);
    await settle(page);
    assert.equal((await line(page)).where, 'Just off the ground', 'and it still does the next time');
    await page.done();
  });

  it('knows the flight you’ve just planted for', async () => {
    const page = await open();
    await step(page, 9);
    await page.click('#tag');
    await page.click('#already');
    await page.fill('#number', '5');
    await page.fill('#new-email', 'someone@example.com');
    await page.click('#watch');
    await arrive(page);
    // it has something else to say first
    await page.reload();
    await arrive(page);
    await ahead(page, 10);
    assert.equal((await line(page)).where, 'Over the Atlantic');
    await page.done();
  });
});
