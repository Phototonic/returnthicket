'use strict';

// The departures board: everything on your tab, and when it's paid back. In a real browser, see browser.js.

const { after, before, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { AT_ONCE, open, step } = require('./browser.js');
const { serve } = require('./local.js');
const { arrive, visit } = require('./visit.js');

const TAB = [320, 770, 2470, 900];
const ROUTES = [
  'London to Lisbon',
  'London to New York',
  'London to Auckland, one way',
  'Tromsø to San Francisco, one way',
];
const OLD = [{ years: 22, trees: 9 }];

// What it says once all the letters have turned.
const read = async (page) => {
  await page.waitForFunction(() => !flaps.size && !flapping, null, { polling: 50 });
  return page.$$eval('#board li', (rows) =>
    rows.map((row) => {
      const [place, year] = [...row.querySelectorAll('.flaps')].map(
        (flaps) =>
        [...flaps.children].map((one) => one.textContent || ' ').join('').trim(), // prettier-ignore
      );
      const [about, remark] = ['.about', '.status'].map((one) => row.querySelector(one).textContent);
      return { place, year, about, remark };
    }),
  );
};

let server;
before(async () => (server = await serve()));
after(() => server?.close());

describe('the departures board', { concurrency: AT_ONCE }, () => {
  it('has every flight, oldest first, with the year it’s paid back', async () => {
    const page = await visit({ groves: OLD, tab: TAB, routes: ROUTES });
    assert.equal(await page.textContent('#fly'), 'Flights');
    await page.click('#fly');
    const rows = await read(page);
    assert.deepEqual(rows.map(({ place }) => place), ['LISBON', 'NEW YORK', 'AUCKLAND', 'SAN FRANCISCO']); // prettier-ignore
    assert.equal(rows[0].about, 'from London and back, 320 kg');
    assert.equal(rows[2].about, 'from London, one way, 2.5 tonnes');
    assert.equal(rows[0].year, 'DONE');
    assert.equal(rows[0].remark, 'Paid off');
    assert.equal(rows[3].remark, 'Delayed');
    // the last one is when the whole tab is done, and one of them is where the page says it is
    assert.equal(rows[3].year, `${Math.floor(await page.evaluate(() => thicket.payday))}`);
    const spot = await page.textContent('#spot');
    assert.equal(rows.filter(({ remark }) => remark == spot).length, 1);
    const years = rows.map(({ year }) => +year || 0);
    assert.deepEqual(years, [...years].sort());

    await page.click('#board .status:not(:disabled)');
    assert.ok(await page.isVisible('#chart'), 'there’s a map of that one');
    await page.done();
  });

  it('takes one off, and puts one on', async () => {
    const page = await visit({ groves: OLD, tab: TAB, routes: ROUTES, height: 600 });
    await page.click('#fly');
    await page.click('#board li:nth-child(2) .remove');
    await page.waitForFunction(() => $('board').children.length == 3, null, { polling: 50 });
    const rows = await read(page);
    assert.deepEqual(rows.map(({ place }) => place), ['LISBON', 'AUCKLAND', 'SAN FRANCISCO']); // prettier-ignore
    assert.equal(await page.textContent('#board li:nth-child(2) .no'), 'RT 02');
    await page.click('#put-on');
    await page.waitForFunction(() => $('board').children.length == 4, null, { polling: 50 });
    assert.equal((await read(page))[3].about, 'from London and back, 770 kg');
    const isInView = await page.evaluate(() => {
      const [row, list] = [board.lastChild, $('on-board')].map((one) => one.getBoundingClientRect());
      return row.top >= list.top - 1 && row.bottom <= list.bottom + 1;
    });
    assert.ok(isInView, 'the new one is where you can see it');
    await page.done();
  });

  it('copes with flights it doesn’t know, other things on the tab, and no trees or flights', async () => {
    const page = await visit({ groves: [{ years: 0 }], tab: [300, 9e5, 400, 500] });
    await page.evaluate(() => {
      Object.assign(thicket.tab[2], { kind: 'drive', added: thicket.tab[2].added + 1 });
      Object.assign(thicket.tab[3], { kind: 'live', added: thicket.tab[3].added + 2 });
    });
    await page.click('#fly');
    let rows = await read(page);
    assert.deepEqual(rows.map(({ place }) => place), ['SOMEWHERE', 'SOMEWHERE', 'THE ROAD', 'HOME']); // prettier-ignore
    assert.equal(rows[0].about, 'A flight, 300 kg');
    assert.equal(rows[0].remark, '0% paid');
    assert.equal(rows[1].year, '----');
    assert.equal(rows[1].remark, 'Not enough trees');

    await page.evaluate(() => (fillThicket({ ...thicket, now: Date.now(), groves: [] }), fillTab()));
    rows = await read(page);
    assert.ok(rows.every(({ year, remark }) => year == '----' && remark == 'No trees yet'));
    await page.evaluate(() => (fillThicket({ ...thicket, now: Date.now(), tab: [] }), fillTab()));
    assert.ok(await page.isVisible('#no-flights'));
    assert.equal(await page.isVisible('#total'), false);
    assert.equal(await page.textContent('#fly'), 'Add a flight');
    await page.done();
  });

  it('has the same flights on every device', async () => {
    // somebody with a thicket, in a browser of their own
    const device = async (prepare) => {
      const page = await open({
        where: `${server.address}#thicket`,
        prepare: () => localStorage.setItem('return-thicket-email', 'flights@example.com'),
      });
      await arrive(page);
      if (prepare) await page.evaluate(prepare);
      await page.click('#fly');
      return page;
    };
    const laptop = await device(async () => {
      const email = thicket.email;
      await store.plant(email, newId(), { strokes: DOODLES[0], floor: 0 }, 3);
      // one from before the server kept where it went, which only this browser knows
      const old = newId();
      const answer = await store.owe(email, old, 'fly', 320, '');
      keepRoute(old, 'London to Lisbon');
      fillThicket(answer);
    });
    await laptop.click('#put-on');
    await laptop.waitForFunction(() => $('board').children.length == 2, null, { polling: 50 });
    assert.match(await laptop.textContent('#only-here'), /where one of these went/);

    const phone = await device();
    assert.equal(await phone.evaluate(() => thicket.email), 'flights@example.com');
    const places = async (page) => (await read(page)).map(({ place }) => place);
    assert.deepEqual(await places(phone), ['SOMEWHERE', 'NEW YORK'], 'nothing old is sent along unasked');
    assert.equal(await phone.isVisible('#only-here'), false, 'there’s nothing this one can add');
    await phone.done();

    await laptop.click('#recall');
    await laptop.waitForFunction(() => $('only-here').hidden, null, { polling: 50 });
    assert.deepEqual(await places(laptop), ['LISBON', 'NEW YORK']);
    await laptop.done();

    const tablet = await device();
    assert.deepEqual(await places(tablet), ['LISBON', 'NEW YORK']);
    assert.ok(
      await tablet.evaluate(() => thicket.tab.every((thing) => tripOf(thing))),
      'so there’s a map as well',
    );
    await tablet.done();
  });

  it('only turns its letters for people who don’t mind', async () => {
    const page = await visit({ groves: OLD, tab: TAB, routes: ROUTES, reducedMotion: 'reduce' });
    await page.click('#fly');
    assert.equal(await page.evaluate(() => flaps.size), 0);
    assert.equal((await read(page))[0].place, 'LISBON');
    await page.done();
  });

  it('fits on any screen', async () => {
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [740, 360],
      [1280, 800],
    ]) {
      const page = await visit({ groves: OLD, tab: TAB, routes: ROUTES, width, height });
      await page.click('#fly');
      await read(page);
      const problems = await page.evaluate(() => {
        const found = [];
        const box = (one) => one.getBoundingClientRect();
        for (const id of ['tab', 'on-board', 'check-in'])
          if ($(id).scrollWidth > $(id).clientWidth) found.push(`${id} scrolls sideways`);
        for (const row of board.children) {
          const parts = [...row.querySelectorAll('.flaps, .about, .status, .remove')];
          parts.forEach((a, i) => {
            if (box(a).right > box(row).right + 1) found.push(`${a.className} sticks out`);
            for (const b of parts.slice(i + 1)) {
              const [one, two] = [box(a), box(b)];
              if (
                one.right > two.left + 1 &&
                two.right > one.left + 1 &&
                one.bottom > two.top + 1 &&
                two.bottom > one.top + 1
              )
                found.push(`${a.className} touches ${b.className}`);
            }
          });
        }
        $('put-on').scrollIntoView();
        if (box($('put-on')).bottom > innerHeight) found.push('the button is off the page');
        return found;
      });
      assert.deepEqual(problems, [], `${width} by ${height}`);
      await page.done();
    }
  });
});
