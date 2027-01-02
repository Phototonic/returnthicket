'use strict';

// Visits the thicket like somebody who has just planted some trees.

const { after, before, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { AT_ONCE, look, open, pick, setSlider, step } = require('./browser.js');
const { serve } = require('./local.js');
const { arrive, say, settle, visit } = require('./visit.js');

const SUMMER = Date.parse('2027-07-10T12:30:00+01:00');

// everything there is to see
const peek = (page) =>
  page.evaluate(() => ({
    there: document.body.classList.contains('thicket'),
    hash: location.hash,
    when: $('when').textContent,
    amount: $('amount').textContent,
    big: $('big').textContent,
    sub: $('sub').textContent.split('\n'),
    live: $('live').textContent,
    later: $('later').textContent,
    flag: !$('flag').classList.contains('off'),
    thirsty: !$('water').classList.contains('off'),
    name: $('tag').firstElementChild.textContent,
    sign: $('tag').lastElementChild.textContent,
    card: document.querySelector('dialog[open] h2')?.textContent,
    oops: document.querySelector('dialog[open] .oops:not([hidden] *)')?.textContent,
    groves: thicket.groves.map(({ trees, name, waterings, growth, blooms }) => ({
      ...{ trees, name, waterings, growth, blooms },
    })),
    chosen: thicket.chosen,
    look: thicket.look,
    payday: thicket.payday,
  }));

// Grows the first tree and says some like it have been planted.
async function plant(page, { trees = 5, email, tab = true } = {}) {
  await step(page, 9);
  await page.click('#tag');
  await page.click('#already');
  await page.fill('#number', `${trees}`);
  if (email) await page.fill('#new-email', email);
  await page.setChecked('#on-tab', tab);
  await page.click('#watch');
  await arrive(page);
}

// Nobody goes shopping during these. The checkout can't open a window either, so the page has to ask.
const stayHere = () => {
  window.open = () => null;
  addEventListener('click', (e) => {
    if (e.target.closest('a')) e.preventDefault();
  });
};
// what the open card asks, and the number that's filled in
const question = (page) =>
  page.evaluate(() => {
    const card = document.querySelector('dialog[open]');
    return card && [card.querySelector('h2').textContent, $('done').hidden ? '' : $('number').value];
  });

// Has the next animal turn up right now. That takes hours, and the server has a clock of its own.
const bring = (page) =>
  page.evaluate(async () => {
    const [count, usual] = [() => Object.keys(thicket.book.guests).length, dueAt];
    const before = count();
    dueAt = () => 0;
    for (let i = 0; i < 400 && count() == before; i++) {
      yard.wait = 0;
      tick(1 / 20);
    }
    dueAt = usual;
    await asked; // the store has it now
  });

const setYears = (page, value) =>
  page.$eval(
    '#years',
    (slider, value) => {
      slider.value = value;
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.dispatchEvent(new Event('change', { bubbles: true }));
    },
    value,
  );

// Right after planting, the number depends on the real time and season of whoever runs this.
const doing = /^Your thicket, (hard at work|breathing out|asleep till April)$/;
const soFar = /^([\d.]+ (milli)?grams|Nothing yet)$/;
const tabOf = (page) => page.evaluate(() => Math.round(owed()));

const flights = (page) =>
  page.$$eval('#board .remove', (all) => all.map((one) => one.ariaLabel.replace('Remove ', '')));

let server;
before(async () => (server = await serve()));
after(() => server?.close());

for (const [kept, where] of [
  ['in the browser', () => undefined],
  ['on the server', () => server.address],
])
  describe(`a thicket kept ${kept}`, { concurrency: AT_ONCE }, () => {
    const start = (options) => open({ where: where(), ...options });

    it('shows the trees you planted, and is still there tomorrow', async () => {
      const page = await start();
      await plant(page, { trees: 20, email: 'one@example.com' });
      await step(page, 0.5);
      let now = await peek(page);
      assert.ok(now.look > 5, 'it starts with the trees fully grown');
      assert.equal(now.hash, '#thicket');
      assert.match(now.sub[0], /^Nearly half of planted trees die young/, 'why the date is later here');
      await step(page, 7);
      now = await peek(page);
      assert.equal(now.look, 0, 'and goes back to today');
      assert.match(now.when, doing);
      assert.equal(now.amount, '20 trees, planted today');
      assert.match(now.big, soFar);
      assert.equal(await tabOf(page), 770);
      assert.match(now.sub[1], /^Paid off in 20\d\d, give or take \d years\.$/);
      assert.equal(now.name, 'Name us');

      const later = await open({ context: page.context(), where: page.url() });
      await arrive(later);
      await step(later, 4);
      now = await peek(later);
      assert.deepEqual(now.groves.map(({ trees }) => trees), [20]); // prettier-ignore
      assert.equal(await tabOf(later), 770);
      await later.done();
    });

    it('lets you name, water, take out and put back', async () => {
      const page = await start();
      await plant(page, { email: 'two@example.com', tab: false });
      await step(page, 7);
      assert.ok((await peek(page)).thirsty);
      await page.click('#water');
      await say(page, 'They like you now');
      await step(page, 2);
      let now = await peek(page);
      assert.equal(now.groves[0].waterings, 1);
      assert.ok(now.groves[0].blooms > 0.9, 'there’s a flower');
      assert.ok(!now.thirsty);

      await page.click('#tag');
      await page.fill('#name', '  The   Baggage ');
      assert.ok(await page.isDisabled('#water-them'));
      await page.press('#name', 'Enter');
      now = await peek(page);
      assert.equal(now.card, undefined);
      assert.equal(now.name, 'The Baggage');

      await page.click('#tag');
      assert.equal(await page.inputValue('#name'), 'The Baggage');
      await page.click('#take-out');
      await page.waitForSelector('#put-back');
      await step(page, 0.2);
      now = await peek(page);
      assert.equal(now.card, 'They’re out');
      assert.equal(now.groves.length, 0);
      assert.equal(now.big, 'An empty hill');
      await page.click('#put-back');
      await page.waitForFunction(() => !$('order').open, null, { polling: 50 });
      await step(page, 3);
      now = await peek(page);
      assert.deepEqual([now.groves[0].name, now.groves[0].waterings], ['The Baggage', 1]);
      await page.done();
    });

    it('keeps a tab, and says what more trees would do for it', async () => {
      const page = await start();
      await plant(page, { trees: 3, email: 'three@example.com' });
      await step(page, 7);
      const before = (await peek(page)).payday;
      await page.click('#fly');
      assert.deepEqual(await flights(page), ['London to New York']);
      await pick(page, 'tab-from', 'Vancouver');
      await pick(page, 'tab-to', 'Calgary');
      assert.equal(await page.inputValue('#tab-seat'), 'economy');
      const button = await page.textContent('#put-on');
      assert.match(button, /^Put \d+ kg on the tab$/);
      const weight = async () => +(await page.textContent('#put-on')).match(/\d+/)[0];
      const both = await weight();
      await page.selectOption('#tab-way', 'one-way');
      assert.ok(Math.abs((await weight()) * 2 - both) < 2, 'one way is half of it');
      await page.click('#put-on');
      await page.waitForFunction(() => $('board').children.length == 2, null, { polling: 50 });
      assert.deepEqual(await flights(page), ['London to New York', 'Vancouver to Calgary, one way']);
      await page.click('#board li:last-child .remove');
      await page.waitForFunction(() => $('board').children.length == 1, null, { polling: 50 });
      await page.selectOption('#tab-way', 'fly');
      await page.selectOption('#tab-seat', 'business');
      assert.notEqual(await page.textContent('#put-on'), button, 'it goes up');
      await page.click('#put-on');
      await page.waitForFunction(() => $('board').children.length == 2, null, { polling: 50 });
      assert.deepEqual(await flights(page), ['London to New York', 'Vancouver to Calgary, business class']);
      let now = await peek(page);
      assert.ok(now.payday > before, 'it takes longer now');

      await page.click('#speed-up');
      assert.equal((await peek(page)).card, 'Return the thicket');
      for (let i = 0; i < 4; i++) await page.click('#greater');
      assert.equal(await page.inputValue('#how-many'), '20');
      const promise = await page.textContent('#sooner');
      assert.match(
        promise,
        /^That pays off your tab in 20\d\d, \d+ years sooner\. There’d be room for five visitors at a time\.$/,
      );
      await page.click('#already');
      assert.ok(!(await page.isVisible('#new-email')), 'it knows who you are');
      assert.ok(!(await page.isVisible('#on-tab')));
      await page.click('#watch');
      await say(page, 'off your tab');
      now = await peek(page);
      assert.deepEqual(now.groves.map(({ trees }) => trees), [3, 20]); // prettier-ignore
      assert.equal(now.chosen, 1);
      assert.equal(`${Math.floor(now.payday)}`, promise.match(/20\d\d/)[0], 'it keeps its promise');

      await page.click('#fly');
      await page.click('#board li:last-child .remove');
      await page.waitForFunction(() => $('board').children.length == 1, null, { polling: 50 });
      assert.deepEqual(await flights(page), ['London to New York']);
      await page.done();
    });

    it('lets you out and back in with nothing but your email', async () => {
      const page = await start();
      await plant(page, { email: 'four@example.com' });
      await step(page, 7);
      await page.click('#me');
      assert.match(await page.textContent('#account'), /logged in as four@example\.com/);
      await page.click('#log-out');
      await step(page, 1);
      assert.ok(!(await peek(page)).there);
      assert.equal((await peek(page)).hash, '');
      assert.equal((await look(page)).mode, 'grown', 'the drawing is still there');

      await page.click('#mine');
      assert.equal((await peek(page)).card, 'Your thicket');
      await page.fill('#email', 'four@');
      await page.press('#email', 'Enter');
      assert.match((await peek(page)).oops, /doesn’t look like an email/);
      await page.fill('#email', 'nobody@example.com');
      await page.click('#enter');
      await say(page, 'no trees under that email');
      await page.fill('#email', ' Four@Example.com ');
      await page.press('#email', 'Enter');
      await arrive(page);
      await step(page, 4);
      const now = await peek(page);
      assert.equal(now.groves.length, 1);
      assert.equal(await tabOf(page), 770, 'the tab is there too');
      await page.click('#fly');
      assert.deepEqual(await flights(page), ['London to New York'], 'and so is where you went');
      await page.done();
    });

    it('asks again if the page was gone by the time you had paid', async () => {
      const page = await start({ prepare: stayHere });
      const trees = async () => (await peek(page)).groves.map(({ trees }) => trees);
      await step(page, 9);
      await setSlider(page, 6);
      await page.click('#tag');
      await page.click('#buy');
      assert.deepEqual(await question(page), ['Did you plant them?', '10']);
      await page.reload();
      assert.deepEqual(await question(page), ['Did you plant them?', '10']);
      assert.equal(await page.evaluate(() => document.activeElement.id), 'order-title');
      assert.equal(await page.textContent('#on-tab-name'), 'Put the flight on my tab too');
      await page.fill('#new-email', 'eleven@example.com');
      await page.click('#watch');
      await arrive(page);
      await step(page, 9);
      assert.deepEqual(await trees(), [10]);
      await page.click('#fly');
      assert.deepEqual(await flights(page), ['London to New York']);

      // that's all settled then
      await page.reload();
      await arrive(page);
      await step(page, 9);
      assert.equal(await question(page), null);

      // in the thicket too
      await page.click('#more');
      await page.fill('#how-many', '1');
      await page.click('#buy');
      await page.reload();
      await arrive(page);
      assert.deepEqual(await question(page), ['Did you plant it?', '1']);
      assert.ok(!(await page.isVisible('#for-tab')), 'there’s no flight with this one');
      await page.click('#watch');
      await say(page, 'Planted');
      assert.deepEqual(await trees(), [10, 1]);

      // once you've said no, or after a week, it doesn't bring it up again
      const answers = [
        () => page.click('#not-now'),
        () => page.keyboard.press('Escape'),
        () => page.evaluate(() => ((basket.at -= 8 * DAY), keepBasket())),
      ];
      for (const answer of answers) {
        await page.click('#more');
        await page.click('#buy');
        await answer();
        await page.waitForFunction(() => !keptBasket() || basket.at < Date.now() - DAY, null, {
          polling: 50,
        });
        await page.reload();
        await arrive(page);
        assert.equal(await question(page), null);
        await step(page, 9);
      }
      assert.deepEqual(await trees(), [10, 1]);
      await page.done();
    });

    it('lets you add trees that it has never heard of', async () => {
      const page = await start();
      await step(page, 9);
      await page.click('#mine');
      await page.fill('#email', 'eight@example.com');
      await page.click('#enter');
      await say(page, 'no trees under that email');
      await page.click('#add-some');
      assert.deepEqual(await question(page), ['Nice. How many?', '1']);
      assert.equal(await page.inputValue('#new-email'), 'eight@example.com');
      await page.fill('#number', '3');
      await page.setChecked('#on-tab', false);
      await page.click('#watch');
      await arrive(page);
      await step(page, 9);
      const now = await peek(page);
      assert.deepEqual([now.sign, now.hash], ['3 trees', '#thicket']);
      assert.equal(await tabOf(page), 0);
      await page.done();
    });

    it('remembers which animals have been, and what’s on the menu for them', async () => {
      const page = await start();
      await plant(page, { trees: 1, email: 'seven@example.com' });
      await step(page, 7);
      await settle(page);
      const book = async () => {
        const { guests, menu } = await page.evaluate(() => thicket.book);
        return [Object.keys(guests).toSorted(), menu];
      };
      assert.deepEqual(await book(), [[], 'seeds'], 'nobody knows about it yet');
      await bring(page);
      assert.deepEqual(await book(), [['pigeon'], 'seeds']);
      await settle(page);
      await page.click('#guests');
      const saved = page.waitForFunction(() => asked.then(() => true), null, { polling: 50 });
      await page.selectOption('#menu', 'water');
      await saved;
      await page.click('#arrivals .shut');
      await settle(page);
      assert.deepEqual(await book(), [['pigeon'], 'water'], 'that doesn’t bring anybody sooner');
      await bring(page);
      const [kinds] = await book();
      assert.equal(kinds.length, 2);

      // in another tab, and after logging out and in again
      await page.reload();
      await arrive(page);
      await step(page, 4);
      assert.deepEqual(await book(), [kinds, 'water']);
      await page.click('#me');
      await page.click('#log-out');
      await step(page, 1);
      await page.click('#mine');
      await page.fill('#email', 'seven@example.com');
      await page.click('#enter');
      await arrive(page);
      await step(page, 4);
      assert.deepEqual(await book(), [kinds, 'water']);
      assert.equal(await page.textContent('#guests'), '2 arrivals');

      // whoever deletes everything starts again
      await page.click('#me');
      await page.click('#burn');
      await page.click('#burn');
      await page.waitForSelector('#gone li');
      assert.deepEqual(await book(), [[], 'seeds']);
      await page.click('#gone button');
      await page.waitForFunction(() => thicket.groves.length == 1, null, { polling: 50 });
      await page.keyboard.press('Escape');
      await step(page, 4);
      await bring(page);
      assert.deepEqual(await book(), [['pigeon'], 'seeds'], 'and it’s a pigeon again');
      await page.done();
    });

    it('deletes the lot, and lets you change your mind', async () => {
      const page = await start();
      await plant(page, { trees: 7, email: 'five@example.com' });
      await step(page, 7);
      await page.click('#me');
      await page.click('#burn');
      assert.equal(await page.textContent('#burn'), 'Sure? Press it again');
      assert.equal((await peek(page)).groves.length, 1, 'nothing has happened yet');
      await page.click('#burn');
      await page.waitForSelector('#gone li');
      const gone = await page.$$eval('#gone li', (rows) => rows.map((row) => row.innerText));
      assert.equal(gone.length, 2);
      assert.ok(gone.some((row) => row.startsWith('7 trees')));
      assert.ok(gone.some((row) => row.startsWith('London to New York')));
      assert.ok(!(await page.isVisible('#burn')));
      assert.equal((await peek(page)).groves.length, 0);
      await page.click('#gone button[aria-label="Put back 7 trees"]');
      await page.waitForFunction(() => thicket.groves.length == 1, null, { polling: 50 });
      assert.equal(await page.$$eval('#gone li', (rows) => rows.length), 1);

      // the flight is still off the tab, so whoever plants a tree for it wants it on there again
      const isTicked = async () => {
        await page.keyboard.press('Escape');
        await page.click('#back');
        await page.waitForFunction(() => !thicket.open, null, { polling: 50 });
        await page.reload();
        await step(page, 9);
        await page.click('#tag');
        await page.click('#already');
        const ticked = await page.isChecked('#on-tab');
        await page.keyboard.press('Escape');
        return ticked;
      };
      assert.ok(await isTicked());
      await page.click('#mine');
      await arrive(page);
      await step(page, 4);
      await page.click('#me');
      await page.click('#gone button[aria-label="Put back London to New York"]');
      await page.waitForFunction(() => thicket.tab.length == 1, null, { polling: 50 });
      assert.ok(!(await isTicked()), 'it’s on there already');
      await page.done();
    });
  });

describe('the thicket', { concurrency: AT_ONCE }, () => {
  it('says before you pay what your thicket will say afterwards', async () => {
    const page = await open();
    await step(page, 9);
    // which doodle, how big, what for, how far along the slider, and whether to let it fix the number
    const tries = [
      [0, 1, 'fly', 0, false],
      [0, 1, 'fly', 0, true],
      [1, 0.8, 'fly', 6, false],
      [2, 1.1, 'drive', 1, true],
      [0, 0.7, 'live', 4, false],
      [1, 1.2, 'live', 9, false],
      [0, 0.5, 'fly', 0, true],
    ];
    const seen = new Set();
    for (const [i, [doodle, size, what, slider, fix]] of tries.entries()) {
      await page.selectOption('#what', what);
      await page.evaluate(
        ([doodle, size]) =>
          grow(
            DOODLES[doodle].map((line) => line.map(([x, y]) => [x * size, y * size])),
            true,
          ),
        [doodle, size],
      );
      await setSlider(page, slider);
      await step(page, 1);
      await page.click('#tag');
      if (fix && (await page.isVisible('#enough'))) {
        const more = (await page.textContent('#enough')).match(/^Make it (\d+)$/)[1];
        await page.click('#enough');
        assert.equal(await page.textContent('#order-title'), `Plant ${more} trees for real`);
      }
      const before = await page.textContent('#odds');
      const count = await page.evaluate(() => basket.count);
      await page.click('#already');
      await page.fill('#new-email', `try${i}@example.com`);
      await page.click('#watch');
      await arrive(page);
      await step(page, 12);
      const after = (await peek(page)).sub[1];
      const year = before.match(/paid off in (20\d\d)\.$/)?.[1];
      const takes = Number(before.match(/takes[ \xa0]([\d,]+)/)?.[1].replace(',', ''));
      seen.add(year ? 'enough' : takes > 20 ? 'far too few' : 'too few');
      if (year) assert.ok(after.startsWith(`Paid off in ${year}, give or take`), `${before} Then: ${after}`);
      else assert.ok(after.startsWith(`You’re ${takes - count} tree`), `${before} Then: ${after}`);
      assert.equal(await page.isVisible('#enough'), false);
      await page.evaluate(() => (leaveThicket(), logOut()));
      await step(page, 1);
    }
    assert.equal(seen.size, 3, [...seen].join());
    await page.done();
  });

  it('closes whatever card is open when you go back', async () => {
    const page = await open();
    await plant(page, { email: 'someone@example.com' });
    await step(page, 9);
    for (const button of ['#me', '#fly', '#more', '#tag']) {
      await page.click(button);
      if (button == '#tag') await page.fill('#name', 'Greta');
      await page.goBack();
      await page.waitForFunction(() => !document.body.classList.contains('thicket'), null, { polling: 50 });
      await step(page, 1);
      assert.equal((await peek(page)).card, undefined, button);
      assert.match(await page.textContent('#tag'), /for real/, 'the drawing page has the tag back');
      await page.goForward();
      await arrive(page);
      await step(page, 5);
    }
    await page.done();
  });

  it('opens "How it works" at the part about your thicket', async () => {
    for (const width of [390, 1280]) {
      const page = await visit({ groves: [{ years: 1 }], width });
      for (let i = 0; i < 2; i++) {
        await page.click('#why');
        const [heading, first] = await page.evaluate(() => {
          const text = $('sums').lastElementChild;
          const { top } = text.getBoundingClientRect();
          return [...$('about-thicket').children].map((part) => part.getBoundingClientRect().top - top);
        });
        assert.equal(await page.textContent('#about-thicket h3'), 'Your thicket');
        assert.ok(heading >= 0 && first < 60, `${heading} and ${first}`);
        // it does that even if you've read on since
        await page.$eval('#sums > div', (text) => (text.scrollTop += 300));
        await page.keyboard.press('Escape');
      }
      await page.done();
    }
  });

  it('works in browsers from a few years ago', async () => {
    const page = await open({
      where: server.address,
      prepare: () => {
        delete AbortSignal.timeout;
        delete AbortSignal.any;
        delete Promise.withResolvers;
        delete Object.groupBy;
        delete crypto.randomUUID;
        for (const name of ['toReversed', 'toSorted', 'toSpliced', 'with']) delete Array.prototype[name];
      },
    });
    await plant(page, { email: 'nine@example.com' });
    await step(page, 9);
    await page.click('#fly');
    await page.click('#put-on');
    await page.waitForFunction(() => $('board').children.length == 2, null, { polling: 50 });
    await page.click('#board li:last-child .remove');
    await page.waitForFunction(() => $('board').children.length == 1, null, { polling: 50 });
    await page.keyboard.press('Escape');
    await page.click('#me');
    assert.ok(await page.isVisible('#gone button'));
    await page.done();
  });

  it('opens whatever people send in under your email', async () => {
    const strange = [
      { strokes: [[[0, -9], [1, -8]]], floor: 0 }, // prettier-ignore
      { strokes: [[[0, 0], [1e9, 1]]], floor: 0 }, // prettier-ignore
      { strokes: [[]], floor: 0 },
      { strokes: 'a tree' },
      null,
    ];
    const page = await visit({ groves: strange.map((drawing) => ({ drawing })) });
    const heights = await page.evaluate(() => thicket.groves.map(({ tree }) => Math.round(tree.height)));
    assert.equal(heights.length, 5);
    assert.equal(new Set(heights).size, 1, 'they get the first doodle instead');
    await page.done();
  });

  it('counts up while you watch, and looks ahead', async () => {
    const page = await visit({
      groves: [
        { years: 4.2, name: 'Greta' },
        { years: 2.5, trees: 20, doodle: 1 },
      ],
      tab: [1240, 163],
      now: SUMMER,
    });
    const before = await peek(page);
    assert.equal(before.when, 'Your thicket, hard at work');
    assert.match(before.amount, /^21 trees, the first planted on \d+ \w+ 20\d\d$/);
    assert.match(before.big, /^\d+\.\d+ kg$/);
    assert.match(before.sub[0], /^of 1\.4 tonnes soaked up\.$/);
    assert.ok(before.flag);
    await page.waitForTimeout(400);
    await step(page, 0.1);
    const after = await peek(page);
    assert.ok(parseFloat(after.big) > parseFloat(before.big), `${after.big} after ${before.big}`);

    const paidOff = before.payday - 2027;
    let last = before;
    for (const years of [5, Math.ceil(paidOff) + 1, 30]) {
      await setYears(page, years);
      await step(page, 3);
      const now = await peek(page);
      assert.equal(now.look, years);
      assert.match(now.when, /^Your thicket in 20\d\d$/);
      assert.equal(now.later, `In ${years} years`);
      assert.match(now.sub[0], /^of 1\.4 tonnes soaked up\.$/);
      const wait = /^Paid off in 20\d\d, give or take \d+ years\.$/;
      const done = /^Paid off, with [\d.]+ (kg|tonnes) to spare\.$/;
      assert.match(now.sub[1], years < paidOff ? wait : done);
      assert.ok(now.live.startsWith(now.when), 'it’s read out');
      now.groves.forEach(({ growth }, i) => assert.ok(growth > last.groves[i].growth, 'they grow'));
      last = now;
    }
    await setYears(page, await page.getAttribute('#years', 'max'));
    await step(page, 3);
    const grown = await peek(page);
    assert.equal(grown.later, 'All fully grown');
    for (const { growth } of grown.groves) assert.ok(growth > 0.99);
    await setYears(page, 0);
    await step(page, 3);
    assert.equal((await peek(page)).when, before.when);
    await page.done();
  });

  it('keeps the hours and the seasons of real trees', async () => {
    const [spring, summer, winter] = [0, 1, 3];
    const visits = [
      ['2027-07-10T12:30:00+01:00', 'Europe/London', 'hard at work', summer],
      ['2027-07-10T23:30:00+01:00', 'Europe/London', 'breathing out', summer],
      ['2027-04-20T12:30:00+01:00', 'Europe/London', 'hard at work', spring],
      ['2027-01-10T12:30:00Z', 'Europe/London', 'asleep till April', winter],
      ['2027-01-10T12:30:00+13:00', 'Pacific/Auckland', 'hard at work', summer],
      ['2027-07-10T12:30:00+12:00', 'Pacific/Auckland', 'asleep till October', winter],
      ['2027-01-10T12:30:00+08:00', 'Asia/Singapore', 'hard at work', summer],
    ].map(async ([time, timezoneId, what, season]) => {
      const now = Date.parse(time);
      const page = await visit({ groves: [{ years: 4.2, trees: 20 }], tab: [770], now, timezoneId });
      const grams = () => page.evaluate(() => 1000 * soakedUp(thicket.groves, 0));
      const first = await peek(page);
      const before = await grams();
      assert.equal(first.when, `Your thicket, ${what}`, time);
      assert.equal((await look(page)).settled, season, time);
      await page.evaluate(() => later(60 * 60 * 1000));
      await step(page, 0.1);
      const hour = (await grams()) - before;
      if (what == 'hard at work') assert.ok(hour > 1, `${time}: ${hour} g`);
      if (what == 'breathing out') assert.ok(hour < -1, `${time}: ${hour} g`);
      if (season == winter) assert.ok(Math.abs(hour) < 0.5, `${time}: ${hour} g`);
      const [growth] = (await peek(page)).groves.map((grove) => grove.growth);
      assert.ok(growth >= first.groves[0].growth, 'nobody shrinks overnight');

      // the drawing page doesn't mind what you do to the sun over here
      await page.evaluate(() => nextSeason());
      await step(page, 3);
      assert.equal((await look(page)).settled, (season + 1) % 4);
      await page.click('#back');
      await step(page, 9);
      assert.equal((await look(page)).settled, season);
      await page.done();
    });
    await Promise.all(visits);
  });

  it('gives new trees till the morning, or till spring', async () => {
    const plant = (time, trees) => visit({ groves: [{ trees }], tab: [770], now: Date.parse(time) });
    const night = await plant('2027-07-10T23:30:00+01:00', 5);
    let now = await peek(night);
    assert.deepEqual([now.big, now.sub[0]], ['Nothing yet', 'They start in the morning.']);
    assert.match(now.sub[1], /^Paid off in 20\d\d, give or take \d+ years\.$/);
    await night.evaluate(() => openCare());
    assert.match(await night.textContent('#facts'), /^They’ve soaked up nothing so far\./);
    await night.keyboard.press('Escape');
    await night.evaluate(() => later(10 * 60 * 60 * 1000));
    await step(night, 0.1);
    now = await peek(night);
    assert.match(now.big, /^[\d.]+ grams$/);
    assert.deepEqual([now.when, now.sub[0]], ['Your thicket, hard at work', 'of 770 kg soaked up.']);

    const snow = await plant('2027-01-10T23:30:00Z', 1);
    now = await peek(snow);
    assert.deepEqual([now.big, now.sub[0]], ['Nothing yet', 'It’s winter. Give it till April.']);
    await Promise.all([night.done(), snow.done()]);
  });

  it('says how many trees are missing, until there are enough', async () => {
    const page = await visit({ groves: [{ years: 1 }], tab: [5000] });
    const line = async () => (await peek(page)).sub[1];
    const sooner = () => page.textContent('#sooner');
    assert.equal(await line(), 'You’re 6 trees short of paying it off.');
    assert.ok(!(await peek(page)).flag);
    await page.click('#more');
    assert.equal(await page.inputValue('#how-many'), '6', 'enough of them');
    const company = 'There’d be room for four visitors at a time.';
    assert.match(await sooner(), new RegExp(`^That would pay off your tab in 20\\d\\d\\. ${company}$`));
    await page.click('#fewer');
    assert.equal(await sooner(), `You’d still be 1 tree short of paying off your tab. ${company}`);
    await page.click('#fewer');
    assert.equal(await sooner(), `You’d still be 2 trees short of paying off your tab. ${company}`);
    await page.click('#already');
    await page.click('#watch');
    await page.waitForFunction(() => thicket.groves.length == 2, null, { polling: 50 });
    await step(page, 9);
    assert.equal(await line(), 'You’re 2 trees short of paying it off.');
    await page.click('#more');
    assert.equal(await page.inputValue('#how-many'), '2');
    await page.click('#already');
    await page.click('#watch');
    await say(page, 'That does it. Paid off in 20');
    await step(page, 5);
    assert.match(await line(), /^Paid off in 20\d\d, give or take \d+ years\.$/);
    assert.ok((await peek(page)).flag);
    await page.done();
  });

  it('shows as many trees as you have, today and later', async () => {
    const thickets = [
      [[1], '1 tree'],
      [[20], '20 trees'],
      [[1, 100], '1 of 101 trees'],
    ];
    const visits = thickets.map(async ([counts, sign]) => {
      const page = await visit({ groves: counts.map((trees) => ({ trees })) });
      const all = counts.reduce((a, b) => a + b);
      for (const years of [0, 10, 30]) {
        await setYears(page, years);
        await step(page, 3);
        const drawn = await page.evaluate(() => {
          const { groves, copies, shown } = thicket;
          return groves.length + Math.min(Math.round(shown), copies.far.count + copies.near.count);
        });
        assert.equal(drawn, all, `${sign}, in ${years} years`);
        assert.equal((await peek(page)).sign, sign);
      }
      await page.done();
    });
    await Promise.all(visits);
  });

  it('lets you type how many more to plant', async () => {
    const page = await visit({ groves: [{ years: 1 }], tab: [5000] });
    const count = () => page.inputValue('#how-many');
    const button = () => page.textContent('#buy');
    await page.click('#more');
    await page.click('#how-many');
    await page.keyboard.type('1');
    assert.equal(await count(), '1', 'it replaces the number that was there');
    assert.equal(await button(), 'Plant a tree');
    assert.equal(await page.textContent('#price'), 'US$1');
    assert.match(await page.getAttribute('#buy', 'href'), /:1\?ref=returnthicket$/);
    assert.match(
      await page.textContent('#sooner'),
      /^You’d still be 5 trees short of paying off your tab\. /,
    );

    // the buttons go on from there
    await page.fill('#how-many', '12');
    await page.click('#greater');
    assert.equal(await count(), '15');
    await page.fill('#how-many', '12');
    await page.click('#fewer');
    assert.equal(await count(), '10');

    for (const typed of ['', '0', '-3']) {
      await page.fill('#how-many', typed);
      assert.equal(await button(), 'Plant 10 trees');
      await page.press('#how-many', 'Tab');
      assert.equal(await count(), '10', 'that wasn’t a number of trees');
    }
    await page.fill('#how-many', '501');
    assert.equal(await page.textContent('#sooner'), '500 at a time, please. You can do this again.');
    assert.equal(await button(), 'Plant 500 trees');
    await page.press('#how-many', 'Tab');
    assert.equal(await count(), '500');

    await page.fill('#how-many', '1');
    await page.click('#already');
    assert.equal(await page.inputValue('#number'), '1');
    await page.click('#watch');
    await say(page, 'Planted. Now for the slow bit.');
    const now = await peek(page);
    assert.deepEqual(now.groves.map(({ trees }) => trees), [1, 1]); // prettier-ignore
    assert.equal(now.sign, '1 of 2 trees');
    await page.done();
  });

  it('has an address of its own, so the back button works', async () => {
    const page = await open();
    await step(page, 9);
    await page.evaluate(() => (location.hash = '#thicket'));
    await page.waitForSelector('#login');
    await page.evaluate(() => visitThicket()); // it's open already
    await page.keyboard.press('Escape'); // nobody was logged in
    await page.waitForFunction(() => location.hash == '', null, { polling: 50 });
    await plant(page, { email: 'someone@example.com' });
    await step(page, 6);
    await page.goBack();
    await page.waitForFunction(() => !document.body.classList.contains('thicket'), null, { polling: 50 });
    await step(page, 0.5);
    assert.equal((await look(page)).mode, 'grown');
    await page.goForward();
    await arrive(page);
    await step(page, 3);
    assert.equal((await peek(page)).groves.length, 1);
    await page.click('#back');
    const now = await peek(page);
    assert.deepEqual([now.there, now.hash], [false, '']);
    await page.done();
  });

  it('lets you walk along the row with a finger, the arrows or a tap', async () => {
    const page = await visit({
      groves: [
        { years: 9, name: 'first' },
        { years: 8, name: 'second', doodle: 1 },
        { years: 7, name: 'third', doodle: 2 },
      ],
    });
    const middle = async () => {
      await step(page, 2);
      return (await peek(page)).name;
    };
    const arrows = () => page.$$eval('#along button', (all) => all.map((one) => !one.disabled));
    assert.equal(await middle(), 'first');
    assert.deepEqual(await arrows(), [false, true]);
    await page.click('#newer');
    assert.equal(await middle(), 'second');
    assert.deepEqual(await arrows(), [true, true]);
    await page.mouse.move(700, 300);
    await page.mouse.down();
    await page.mouse.move(560, 300, { steps: 6 });
    await page.mouse.up();
    assert.equal(await middle(), 'third');
    await page.mouse.move(500, 300);
    await page.mouse.down();
    await page.mouse.move(520, 300, { steps: 3 });
    await page.mouse.up();
    assert.equal(await middle(), 'third', 'that wasn’t far enough');

    const tapTree = async (i) => {
      const at = await page.evaluate((i) => {
        const grove = thicket.groves[i];
        return [trunkOf(grove), view.ground - (grove.tall * zoom()) / 2];
      }, i);
      await page.mouse.click(...at);
    };
    await tapTree(1);
    assert.equal(await middle(), 'second');
    assert.equal((await peek(page)).card, undefined);
    await tapTree(1);
    assert.equal((await peek(page)).card, undefined);
    assert.equal(await page.evaluate(() => shaking.things.length), 1, 'the one in the middle gets shaken');
    await page.click('#tag');
    assert.equal((await peek(page)).card, 'One tree');
    await page.done();
  });

  it('works with only a keyboard, and without movement for people who ask for that', async () => {
    const page = await open({ reducedMotion: 'reduce' });
    await step(page, 0.1);
    await page.focus('#tag');
    await page.keyboard.press('Enter');
    await page.focus('#already');
    await page.keyboard.press('Enter');
    await page.focus('#new-email');
    await page.keyboard.type('someone@example.com');
    await page.keyboard.press('Enter');
    await arrive(page);
    await step(page, 0.1);
    let now = await peek(page);
    assert.equal(now.look, 0, 'it’s today straight away');
    assert.equal(now.groves.length, 1);

    const reached = new Set();
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press('Tab');
      reached.add(await page.evaluate(() => document.activeElement.id));
    }
    for (const id of ['sun', 'why', 'share', 'me', 'back', 'years', 'fly', 'more', 'water', 'tag'])
      assert.ok(reached.has(id), `the Tab key never gets to #${id}`);
    for (const id of ['undo', 'go', 'mine', 'many', 'what', 'older', 'newer'])
      assert.ok(!reached.has(id), `#${id} shouldn’t be there`);

    await page.focus('#years');
    await page.keyboard.press('End');
    await step(page, 0.1);
    now = await peek(page);
    assert.equal(now.later, 'All fully grown');
    assert.ok(now.groves[0].growth > 0.99, 'at once');
    await page.keyboard.press('Home');
    await step(page, 0.1);
    await page.focus('#water');
    await page.keyboard.press('Enter');
    await say(page, 'It likes you now');
    await step(page, 0.1);
    assert.equal((await peek(page)).groves[0].blooms, 1);

    // one card on top of another: Escape only closes the top one
    const focused = () => page.evaluate(() => document.activeElement.id);
    await page.focus('#fly');
    await page.keyboard.press('Enter');
    await page.focus('#tab-to');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Reykjavik');
    await page.keyboard.press('Enter');
    assert.equal(await focused(), 'tab-to');
    assert.match(await page.textContent('#tab-to'), /^Reykjav/);
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    assert.equal((await peek(page)).card, 'Departures');
    await page.keyboard.press('Escape');
    assert.equal((await peek(page)).card, undefined);
    assert.equal(await focused(), 'fly');
    await page.done();
  });

  it('says so when something goes wrong, and never plants twice', async () => {
    const page = await open({ where: server.address });
    let answer = (route) => route.abort();
    await page.route('**/api/**', (route) => answer(route));
    await step(page, 9);
    await page.click('#tag');
    await page.click('#already');
    await page.fill('#number', '0');
    await page.fill('#new-email', 'someone');
    const problem = async () => {
      await page.click('#watch');
      await page.waitForFunction(() => !$('watch').dataset.busy, null, { polling: 50 });
      return (await peek(page)).oops;
    };
    assert.match(await problem(), /At least one/);
    await page.fill('#number', '501');
    assert.match(await problem(), /500 at a time/);
    await page.fill('#number', '4');
    assert.match(await problem(), /doesn’t look like an email/);
    await page.fill('#new-email', 'six@example.com');
    assert.match(await problem(), /Check your connection/);
    answer = (route) => route.fulfill({ status: 502, body: '<html>nope' });
    assert.match(await problem(), /Something broke on our side/);
    // this one does get planted, but the answer goes missing
    answer = async (route) => {
      await route.fetch();
      await route.abort();
    };
    assert.match(await problem(), /Check your connection/);
    answer = (route) => route.continue();
    await page.click('#watch');
    await arrive(page);
    await step(page, 7);
    const now = await peek(page);
    assert.deepEqual(now.groves.map(({ trees }) => trees), [4]); // prettier-ignore
    assert.equal(await tabOf(page), 770);

    // whatever didn't get kept goes back to how it was
    await settle(page);
    answer = (route) => route.abort();
    await page.click('#water');
    await say(page, 'Check your connection');
    await step(page, 1);
    assert.ok((await peek(page)).thirsty, 'you can try again');
    await page.click('#tag');
    await page.fill('#name', 'Greta');
    await page.press('#name', 'Enter');
    await page.waitForFunction(() => $('tag').textContent.includes('Name us'), null, { polling: 50 });
    await page.done();
  });

  it('plants once, however often you have to try, and counts the last number', async () => {
    const page = await open({ where: server.address });
    let lose = true;
    await page.route('**/api/plant', async (route) => {
      if (!lose) return route.continue();
      await route.fetch(); // they do get planted
      await route.abort();
    });
    const trees = async () => (await peek(page)).groves.map(({ trees }) => trees);
    const tryIt = async (number) => {
      await page.fill('#number', number);
      await page.click('#watch');
    };
    await step(page, 9);
    await page.click('#tag');
    await page.click('#already');
    await page.fill('#new-email', 'ten@example.com');
    await tryIt('7');
    await say(page, 'Check your connection');
    await page.keyboard.press('Escape');
    await page.click('#tag');
    await page.click('#already');
    await tryIt('8');
    await say(page, 'Check your connection');
    await page.keyboard.press('Escape');
    await page.reload();
    assert.deepEqual(await question(page), ['Did you plant them?', '8']);
    assert.equal(await page.inputValue('#new-email'), 'ten@example.com');
    lose = false;
    await tryIt('9');
    await arrive(page);
    assert.deepEqual(await trees(), [9]);

    // it can take a while, and then you may have moved on
    await step(page, 9);
    let answer;
    await page.unroute('**/api/plant');
    await page.route('**/api/plant', (route) => (answer = () => route.continue()));
    await page.click('#more');
    await page.click('#already');
    await tryIt('2');
    await page.keyboard.press('Escape');
    await page.click('#back');
    await step(page, 1);
    answer();
    await page.waitForFunction(() => thicket.groves.length == 2, null, { polling: 50 });
    await step(page, 1);
    const now = await peek(page);
    assert.deepEqual([now.there, now.card], [false, undefined]);
    assert.deepEqual(await trees(), [9, 2]);
    await page.done();
  });

  it('works for as long as it’s open when the browser keeps nothing', async () => {
    const page = await open({
      prepare: () =>
        Object.defineProperty(window, 'localStorage', {
          get() {
            throw Error('blocked');
          },
        }),
    });
    await plant(page, { trees: 2, email: 'someone@example.com' });
    await step(page, 6);
    await page.click('#back');
    await step(page, 0.5);
    await page.click('#mine');
    await arrive(page);
    assert.deepEqual((await peek(page)).groves.map(({ trees }) => trees), [2]); // prettier-ignore
    await page.done();
  });

  for (const [width, height] of [
    [1440, 900],
    [820, 1180],
    [390, 844],
    [390, 664], // the same phone with the browser's own bars showing
    [360, 640],
    [844, 390],
    [667, 375],
  ])
    it(`fits a screen of ${width} by ${height}`, async () => {
      const page = await visit({
        groves: [
          { trees: 1, years: 3, name: 'Wwwwwwwwwwwwwwwwww', doodle: 1 },
          { trees: 500, years: 2, doodle: 2 },
          { trees: 20, years: 0.02 },
        ],
        tab: [128000, 4300, 163],
        now: Date.parse('2027-07-10T12:30:00+12:00'), // "asleep till October" is the longest it gets
        timezoneId: 'Pacific/Auckland',
        width,
        height,
        night: width == 390,
      });
      const check = async (what) => {
        const problems = await page.evaluate(() => {
          const texts = ['when', 'amount', 'big', 'sub'];
          const others = ['later', 'years', 'why', 'me', 'back', 'fly', 'more', 'dig'];
          const sometimes = ['tag', 'water', 'older', 'newer'].filter((id) =>
            $(id).checkVisibility({ opacityProperty: true, visibilityProperty: true }),
          );
          const boxes = [...texts, ...others, ...sometimes].map((id) => {
            const words = document.createRange();
            words.selectNodeContents($(id));
            return [id, (texts.includes(id) ? words : $(id)).getBoundingClientRect()];
          });
          const found = [];
          boxes.forEach(([id, a], i) => {
            if (a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight)
              found.push(`${id} is off the page`);
            for (const [other, b] of boxes.slice(i + 1)) {
              if (id == 'later' && other == 'years') continue; // the touch area is meant to overlap its label
              const apart =
                a.right <= b.left + 1 ||
                b.right <= a.left + 1 ||
                a.bottom <= b.top + 1 ||
                b.bottom <= a.top + 1;
              if (!apart) found.push(`${id} touches ${other}`);
            }
          });
          if ($('tag').scrollWidth > $('tag').clientWidth) found.push('the name sticks out of the tag');
          if (document.documentElement.scrollWidth > innerWidth) found.push('it scrolls sideways');
          return found;
        });
        assert.deepEqual(problems, [], `${what} at ${width} by ${height}`);
      };
      for (const at of ['first', 'second', 'third']) {
        await check(`the ${at} one`);
        if (at != 'third') await page.click('#newer');
        await step(page, 2);
      }
      await setYears(page, 25);
      await step(page, 3);
      await check('in 25 years');
      await setYears(page, 0);
      await step(page, 3);
      for (const [button, card] of [
        ['#fly', '#tab'],
        ['#more', '#order'],
        ['#tag', '#order'],
        ['#me', '#door'],
        ['#why', '#sums'],
      ]) {
        await page.click(button);
        const box = await page.$eval(card, (box) => ({
          ...box.getBoundingClientRect().toJSON(),
          sideways: box.scrollWidth > box.clientWidth,
        }));
        assert.ok(box.left >= 0 && box.right <= width && box.top >= 0 && box.bottom <= height, card);
        assert.ok(!box.sideways, `${card} doesn’t scroll sideways`);
        const cross = await page.$eval(`${card} .shut`, (cross) => cross.getBoundingClientRect().toJSON());
        assert.ok(cross.top >= 0 && cross.right <= width, 'the close button is on the page');
        await page.keyboard.press('Escape');
      }
      await page.done();
    });
});
