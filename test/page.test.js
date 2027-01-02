'use strict';

// Opens the real page in a browser and tries every control.

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { AT_ONCE, doodle, draw, flight, look, loop, open, pick, setSlider, step } = require('./browser.js');
const { clock, say } = require('./visit.js');

describe('the page', { concurrency: AT_ONCE }, () => {
  it('grows a tree by itself and gives an answer', async () => {
    const page = await open();
    let now = await look(page);
    assert.equal(now.mode, 'grow');
    assert.match(now.big, /^20\d\d$/);
    assert.match(now.sub, /^\d+% soaked up$/);
    await step(page, 9);
    now = await look(page);
    assert.equal(now.mode, 'grown');
    assert.match(now.big, /^Paid off in 20\d\d$/);
    assert.match(now.sub, /^One tree\. \d+ years, give or take \d+\.\nAll for \d+ hours on a plane\.$/);
    assert.ok(now.dial);
    const typefaces = await page.evaluate(() => [...document.fonts].map(({ status }) => status));
    assert.deepEqual(typefaces, ['loaded', 'loaded']);
    assert.ok(now.live.startsWith(now.big), 'the answer is read out');
    await page.done();
  });

  it('draws its first frame, however early that comes', async () => {
    const page = await open();
    await page.evaluate(() => {
      tick(0.004);
      render();
    });
    await page.done();
  });

  it('does the same with its own clock running', async () => {
    const page = await open({ width: 390, height: 640, clockRuns: true });
    await page.waitForFunction(() => /^Paid off in 20\d\d$/.test($('big').textContent));
    await page.done();
  });

  it('lets you draw, undo, grow, skip and come back later', async () => {
    const page = await open();
    await step(page, 9);
    const { height } = await look(page);

    await draw(page, doodle.slice(0, 1));
    let now = await look(page);
    assert.deepEqual([now.mode, now.lines, now.undo, now.dial], ['draw', 1, true, false]);
    await page.click('#undo');
    now = await look(page);
    assert.deepEqual(
      [now.mode, now.height],
      ['grown', height],
      'undoing the only line brings the old tree back',
    );

    await page.click('#go');
    now = await look(page);
    assert.deepEqual([now.mode, now.big, now.undo], ['empty', 'Your turn', true]);
    await draw(page, doodle);
    assert.equal((await look(page)).lines, 3);
    await page.keyboard.press('Control+z');
    assert.equal((await look(page)).lines, 2);
    await draw(page, doodle.slice(2));

    await page.click('#go');
    assert.equal((await look(page)).mode, 'grow');
    await step(page, 2);
    await page.click('#go');
    now = await look(page);
    assert.equal(now.mode, 'grown');
    assert.match(now.big, /^(Paid off in|Covers) /);
    assert.equal(now.go, 'Draw another');

    await setSlider(page, 4);
    now = await look(page);
    const again = await open({ context: page.context() });
    const later = await look(again);
    assert.deepEqual([later.mode, later.go, later.big], ['grown', 'Draw another', now.big]);
    assert.equal(later.sub, now.sub);
    assert.equal(later.live, `${now.big}. ${now.sub}`);
    await step(again, 4);
    assert.match(await again.innerText('#tag'), /^Plant 5\s+for real, US\$5$/);
    await page.done();
    await again.done();
  });

  it('grows a tree you can see from a small shape high in the sky', async () => {
    const page = await open();
    await step(page, 9);
    await draw(page, [loop(800, 210, 22, 16)]);
    await page.click('#go');
    await step(page, 10);
    const green = await page.evaluate(() => {
      render();
      const pixels = new Uint8Array(20 * 20 * 4);
      gl.readPixels(
        790 * view.dpr,
        canvas.height - 220 * view.dpr,
        20,
        20,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        pixels,
      );
      let count = 0;
      for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 1] > pixels[i]) count++;
      return count / 400;
    });
    assert.ok(green > 0.6, `only ${green * 100}% of the drawing has leaves on it`);
    await page.done();
  });

  it('changes the season when you tap the sun, and nothing when you tap the sky', async () => {
    const page = await open();
    await step(page, 9);
    await page.mouse.click(640, 300);
    let now = await look(page);
    assert.deepEqual([now.mode, now.heading], ['grown', 1]);
    await page.mouse.click(...(await page.evaluate(() => view.sun.slice(0, 2))));
    await step(page, 3);
    now = await look(page);
    assert.deepEqual([now.mode, now.settled], ['grown', 2]);
    await page.done();
  });

  it('starts out in the season you’re really having', async () => {
    const [spring, summer, autumn, winter] = [0, 1, 2, 3];
    const visits = [
      ['2027-12-15T12:00:00-05:00', 'America/New_York', winter],
      ['2027-12-15T12:00:00+13:00', 'Pacific/Auckland', summer],
      ['2027-04-15T12:00:00+01:00', 'Europe/London', spring],
      ['2027-10-15T12:00:00+13:00', 'Pacific/Auckland', spring],
      ['2027-10-15T12:00:00+01:00', 'Europe/London', autumn],
      ['2027-12-15T12:00:00+08:00', 'Asia/Singapore', summer],
    ].map(async ([time, timezoneId, season]) => {
      const page = await open({ night: null, prepare: clock(Date.parse(time)), timezoneId });
      const now = () => page.evaluate(() => [state.mode, state.season % 4]);
      const what = `${timezoneId}, ${time}`;
      assert.deepEqual(await now(), ['grow', season], what);
      await step(page, 9);
      assert.deepEqual(await now(), ['grown', season], `${what}, when the tree is done`);
      await page.focus('#sun');
      await page.keyboard.press('Enter');
      await step(page, 3);
      assert.deepEqual(await now(), ['grown', (season + 1) % 4], `${what}, after tapping the sun`);
      await page.done();
    });
    await Promise.all(visits);
  });

  it('has day and night by the sun where you are, and not by dark mode', async () => {
    const days = [
      // when it's noon in Auckland, UTC still has the night before
      ['2027-01-15T12:21:00+13:00', 'Pacific/Auckland', 'dark', false],
      // a few minutes before and after the sun goes down there, and after it comes up in New York
      ['2027-01-15T20:39:00+13:00', 'Pacific/Auckland', 'dark', false],
      ['2027-01-15T20:50:00+13:00', 'Pacific/Auckland', 'light', true],
      ['2027-01-05T16:15:00+00:00', 'Europe/London', 'light', true],
      ['2027-07-10T19:20:00+08:00', 'Asia/Singapore', 'light', true],
      ['2027-07-10T05:51:00-04:00', 'America/New_York', 'dark', false],
    ];
    await Promise.all(
      days.map(async ([time, timezoneId, colorScheme, dark]) => {
        const prepare = clock(Date.parse(time));
        const what = `${time}, and the device likes it ${colorScheme}`;

        // right from the start, when nothing else has loaded
        const blank = await open({ where: 'about:blank', night: null, timezoneId, colorScheme });
        const context = blank.context();
        await context.route(/\/js\/(?!zones\.js|light\.js)/, (route) => route.abort());
        const early = await open({ context, prepare, night: null });
        const words = await early.$eval('#stage', (one) => getComputedStyle(one).color);
        assert.equal(words, dark ? 'rgb(253, 243, 228)' : 'rgb(23, 48, 43)', what);
        await early.done();

        const page = await open({ prepare, night: null, timezoneId, colorScheme });
        await step(page, 9);
        const now = await page.evaluate(() => {
          const sky = new Uint8Array(4 * 40 * 40);
          render();
          gl.readPixels(0, canvas.height - 40, 40, 40, gl.RGBA, gl.UNSIGNED_BYTE, sky);
          return {
            dark: state.dark,
            words: getComputedStyle($('trip')).color,
            arrow: getComputedStyle($('what')).backgroundImage.match(/%23(\w{6})/)[1],
            sky: sky.filter((_, i) => i % 4 < 3).reduce((sum, n) => sum + n, 0) / (3 * 40 * 40),
          };
        });
        assert.equal(now.dark, dark, what);
        assert.equal(now.words, dark ? 'rgb(253, 243, 228)' : 'rgb(23, 48, 43)', what);
        assert.equal(now.arrow, dark ? 'fdf3e4' : '17302b', what);
        assert.ok(dark ? now.sky < 60 : now.sky > 120, `${what}: a sky of ${now.sky}`);
        await page.done();
      }),
    );
  });

  it('gets dark and light again while you’re at it', async () => {
    // ten minutes before it gets dark, because this clock goes on while a slow computer is still at it
    const page = await open({ prepare: clock(Date.parse('2027-07-10T21:10:00+01:00')), night: null });
    await step(page, 9);
    await draw(page, doodle.slice(0, 1));
    const line = () =>
      page.evaluate(() => {
        const { data } = ink.getContext('2d').getImageData(0, 0, ink.width, ink.height);
        const solid = [];
        for (let i = 0; i < data.length; i += 4) if (data[i + 3] == 255) solid.push(data[i]);
        return solid.sort((a, b) => a - b)[solid.length >> 1];
      });
    const peek = async () => {
      await step(page, 0.1);
      const [dark, mode, lines] = await page.evaluate(() => [state.dark, state.mode, state.strokes.length]);
      assert.deepEqual([mode, lines], ['draw', 1], 'nothing gets lost');
      return [dark, (await line()) > 128];
    };
    assert.deepEqual(await peek(), [false, false], 'a dark line by day');
    await page.evaluate(() => later(15 * 60 * 1000));
    assert.deepEqual(await peek(), [true, true], 'and a light one at night');
    await page.evaluate(() => later(10 * 60 * 60 * 1000));
    assert.deepEqual(await peek(), [false, false]);
    await page.done();
  });

  it('leaves the cards light at night, scrollbars and all', async () => {
    const page = await open({ night: true });
    // the departures board is always dark, apart from the bit where you add a flight
    const light = ':is(dialog, dialog *):not(#tab, #tab > *, #tab header *, #on-board, #on-board *)';
    const [scene, ...cards] = await page.evaluate(
      (light) =>
        [document.body, ...document.querySelectorAll(light)].map((part) => {
          const { colorScheme, scrollbarColor } = getComputedStyle(part);
          return `${colorScheme}, ${scrollbarColor}`;
        }),
      light,
    );
    assert.equal(scene, 'dark, auto');
    assert.deepEqual([...new Set(cards)], ['light, rgba(23, 48, 43, 0.4) rgba(0, 0, 0, 0)']);
    await page.done();
  });

  it('has the right words for every country', async () => {
    const page = await open();
    await step(page, 9);
    await page.selectOption('#what', 'live');
    const example = () => page.textContent('#example');
    const choose = async (land) => {
      await page.selectOption('#land', land);
      const the = (await page.isVisible('#the')) ? 'the ' : '';
      return `in ${the}${await page.$eval('#land', (menu) => menu.selectedOptions[0].text)}`;
    };

    assert.equal(await choose('France'), 'in France');
    assert.equal(await example(), 'Iceland');
    assert.equal(await choose('United Kingdom'), 'in the United Kingdom');
    assert.equal(await choose('World'), 'in the world, on average');
    assert.equal(await example(), 'Iceland', 'none of these leave out imports');
    assert.equal(await choose('Iraq'), 'in Iraq');
    assert.equal(await example(), 'Iraq');
    assert.equal(await choose('Bahamas'), 'in the Bahamas');
    assert.equal(await example(), 'the Bahamas');

    // every one of them gives a proper answer
    const broken = await page.evaluate(() =>
      [...$('land').options]
        .map((option) => {
          option.selected = true;
          return [option.value, ...verdict()].join(' | ');
        })
        .filter((words) => /NaN|undefined|Infinity|\b0 (year|day|hour)/.test(words)),
    );
    assert.deepEqual(broken, []);

    // typing in the menu finds a country by the start of its name, even one that needs a "the"
    await page.focus('#land');
    const typed = async () => {
      await page.keyboard.type('bah');
      return page.$eval('#land', (menu) => menu.value);
    };
    // menus forget what you typed after a second, and a slow computer can need longer than that
    let found = await typed();
    for (let i = 0; i < 4 && found != 'Bahamas'; i++) {
      await page.waitForTimeout(1500);
      found = await typed();
    }
    assert.equal(found, 'Bahamas');
    await page.done();
  });

  it('says what the train would do, if there is one', async () => {
    const page = await open();
    await step(page, 9);
    const line = (from, to, more = {}) =>
      page.evaluate(
        ([from, to, more]) => {
          Object.assign(state, { from: AIRPORTS.get(from), to: AIRPORTS.get(to), oneWay: false, ...more });
          const [big, sub] = verdict();
          const second = sub.split('\n')[1];
          return { second, sooner: big.match(/\d+$/)[0] - (second.match(/done by (\d+)\.$/)?.[1] ?? NaN) };
        },
        [from, to, more],
      );
    const there = await line('LHR', 'EDI');
    assert.match(there.second, /^By train: 4 hours each way, done by 20\d\d\.$/);
    assert.ok(there.sooner > 3, `${there.sooner} years sooner`);
    assert.match((await line('LHR', 'EDI', { oneWay: true })).second, /^By train: 4 hours, done by/);
    assert.match((await line('SYD', 'BNE')).second, /^Full train: 14 hours each way, done by/);
    assert.match((await line('LHR', 'JFK')).second, /^All for 14 hours on a plane\.$/);
    await page.done();
  });

  it('says how far it is and how much CO₂ that makes', async () => {
    const page = await open();
    const line = () => page.textContent('#amount');
    assert.equal(await line(), '5,540 km each way, 770 kg of CO₂ in all');
    await pick(page, 'from', 'Vancouver');
    await pick(page, 'to', 'Calgary');
    assert.equal(await line(), '687 km each way, 152 kg of CO₂ in all');
    await pick(page, 'to', 'Edmonton');
    assert.equal(await line(), '809 km each way, 163 kg of CO₂ in all');
    await pick(page, 'from', 'Auckland');
    assert.equal(await line(), '12,166 km each way, 1.7 tonnes of CO₂ in all');
    await page.selectOption('#what', 'drive');
    assert.equal(await line(), '1.7 tonnes of CO₂');
    await page.selectOption('#what', 'live');
    await page.selectOption('#land', 'World');
    assert.equal(await line(), '4.7 tonnes of CO₂');
    await page.done();
  });

  it('flies you one way too', async () => {
    const page = await open();
    await page.evaluate(() =>
      grow(
        DOODLES[2].map((line) => line.map(([x, y]) => [2 * x, 2 * y])),
        true,
      ),
    );
    const answer = async (kind) => {
      await page.selectOption('#what', kind);
      const { big, sub } = await look(page);
      const line = await page.textContent('#amount');
      return page.evaluate(
        ([big, sub, line]) => [debt().kg, payday(), sub.split('\n').at(-1), line],
        [big, sub, line],
      );
    };
    const [both, bothTake, bothHours] = await answer('fly');
    const [one, oneTakes, oneHours, line] = await answer('one-way');
    assert.equal(line, '5,540 km and 385 kg of CO₂');
    assert.equal(one, both / 2);
    assert.ok(oneTakes < bothTake);
    assert.deepEqual([bothHours, oneHours], ['All for 14 hours on a plane.', 'All for 7 hours on a plane.']);
    assert.ok(await page.isVisible('#trip'), 'you still pick where from and where to');
    await pick(page, 'to', 'Rome');
    await page.selectOption('#seat', 'business');
    assert.match(await page.textContent('#amount'), /^1,4\d\d km and \d+ kg of CO₂$/);

    // what goes on the tab, and what comes up on a small tree
    assert.equal(await page.evaluate(() => tripName()), 'London to Rome, one way, business class');
    await pick(page, 'to', 'Sydney');
    await page.evaluate(() => grow([[[0, 0], [0.1, 1.2], [0, 2.2]]], true)); // prettier-ignore
    const [minutes, all] = await page.evaluate(() => [
      +verdict()[1].match(/It’s good for (\d+) minutes? of the flight/)[1],
      (state.tree.kg / flightKg(distance(state.from, state.to), 'business')) * debt().hours * 60,
    ]);
    assert.equal(minutes, Math.max(1, Math.round(all)));

    // it's still one way tomorrow
    await page.reload();
    assert.equal(await page.inputValue('#what'), 'one-way');
    assert.match(await page.textContent('#amount'), /^17,0\d\d km and 3\.4 tonnes of CO₂$/);
    await page.selectOption('#what', 'fly');
    assert.match(await page.textContent('#amount'), /^17,0\d\d km each way, 6\.8 tonnes of CO₂ in all$/);
    await page.done();
  });

  it('lets you pick a seat, and puts the good ones on the bill', async () => {
    const page = await open();
    await step(page, 9);
    const kg = () => page.evaluate(() => debt().kg);
    const economy = await kg();
    let last = economy;
    for (const seat of ['premium', 'business', 'first']) {
      await page.selectOption('#seat', seat);
      assert.ok((await kg()) > last * 1.3, seat);
      last = await kg();
    }
    assert.ok(last > economy * 3.8);
    assert.match(await page.textContent('#amount'), /km each way, 3\.0 tonnes of CO₂ in all$/);
    const menu = await page.$eval('#seat', (menu) => menu.getBoundingClientRect().width);
    const words = await page.evaluate(() => {
      const pen = document.createElement('canvas').getContext('2d');
      pen.font = getComputedStyle($('seat')).font;
      return pen.measureText('first class').width;
    });
    assert.ok(menu > words && menu < words + 40, 'the menu is as wide as what it says');

    // what you get for it
    await pick(page, 'to', 'Rome');
    for (const [seat, treat] of [
      ['economy', 'on a plane'],
      ['premium', 'of extra legroom'],
      ['business', 'of free champagne'],
      ['first', 'of free caviar'],
    ]) {
      await page.selectOption('#seat', seat);
      assert.ok((await look(page)).sub.endsWith(`\nAll for 4 hours ${treat}.`), seat);
    }

    // a short hop is a short hop
    await pick(page, 'from', 'Edinburgh');
    await pick(page, 'to', 'Glasgow');
    const first = await kg();
    await page.selectOption('#seat', 'economy');
    assert.equal(await kg(), first);

    // it's still there after something else, and tomorrow
    await page.selectOption('#seat', 'business');
    await page.selectOption('#what', 'drive');
    assert.ok(!(await page.isVisible('#seat')));
    await page.reload();
    await page.selectOption('#what', 'fly');
    assert.equal(await page.inputValue('#seat'), 'business');
    await page.done();
  });

  it('never makes more trees take longer', async () => {
    const page = await open();
    await step(page, 9);
    const years = [];
    for (let i = 0; i <= 16; i++) {
      await setSlider(page, i);
      const { big, sub } = await look(page);
      years.push(+big.match(/^Paid off in (\d+)$/)[1]);
      if (i)
        assert.match(
          sub,
          /^\d+ trees\. \d+ years?, give or take (\d+|a few months)\.\n[\d.,]+\s(square\smetres|tennis\scourts|football\spitches) of land\.$/,
        );
    }
    assert.deepEqual(
      years,
      [...years].sort((a, b) => b - a),
    );
    assert.ok(years[0] > years[16]);

    // the example in docs/how-it-works.md
    for (const [trees, wait, orSo] of [
      [1, 39, 13],
      [10, 15, 5],
      [100, 6, 2],
    ]) {
      await setSlider(page, await page.evaluate((trees) => MANY.indexOf(trees), trees));
      const count = trees == 1 ? 'One tree' : `${trees} trees`;
      const { sub } = await look(page);
      assert.ok(sub.startsWith(`${count}. ${wait} years, give or take ${orSo}.\n`), sub);
    }
    await setSlider(page, 16);

    await page.focus('#many');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.$eval('#many', (slider) => slider.getAttribute('aria-valuetext')), '300 trees');
    await page.done();
  });

  it('has the right words for every question and every size of tree', async () => {
    const page = await open();
    const plant = async (lines) => {
      if ((await look(page)).mode == 'grown') await page.click('#go');
      await draw(page, lines);
      await page.click('#go');
      await step(page, 9);
    };
    const answer = async (what, { from, to, land } = {}) => {
      await page.selectOption('#what', what);
      if (from) await pick(page, 'from', from);
      if (to) await pick(page, 'to', to);
      if (land) await page.selectOption('#land', land);
      return (await look(page)).sub;
    };
    await step(page, 9);

    await plant([doodle[0], loop(640, 335, 190, 150)]);
    assert.match(await answer('fly', { from: 'Edinburgh', to: 'Glasgow' }), /All for 1 hour on a plane\.$/);
    assert.match(await answer('drive'), /All for 10,000 km in a car\.$/);
    assert.match(await answer('live', { land: 'India' }), /All for one person’s year\.$/);

    await plant([doodle[0], loop(640, 380, 80, 70)]);
    assert.match(
      await answer('fly', { from: 'London', to: 'Sydney' }),
      /^By 20\d\d it gets you [\d,]+\skm\. Bring a parachute\.\n(\w+) of them would do it\.$/,
    );
    assert.match(
      await answer('drive'),
      /^By 20\d\d it gets you [\d,]+\skm\. Bring good shoes\.\n\w+ of them would do it\.$/,
    );
    assert.match(
      await answer('live', { land: 'United Kingdom' }),
      /^By 20\d\d it gets you to \d+\s(January|February|March)\. Then hold your breath\.\n\w+ of them would do it\.$/,
    );

    const twig = [
      [640, 573],
      [642, 535],
      [640, 505],
    ];
    await plant([twig]);
    assert.match(
      await answer('fly', { from: 'London', to: 'Sydney' }),
      /^That’s a twig\. It’s good for \d+ minutes? of the flight\.\nIt would take [\d,]{3,} of them\.$/,
    );
    assert.match(
      await answer('drive'),
      /^That’s a twig\. It gets you [\d.]+\skm down the road\.\nIt would take [\d,]{3,} of them\.$/,
    );
    assert.match(
      await answer('live', { land: 'India' }),
      /^That’s a twig\. It gets you \d+ (hour|day)s? into the year\.\nIt would take [\d,]{3,} of them\.$/,
    );
    await page.done();
  });

  it('knows how many trees would do it, when one doesn’t', async () => {
    const page = await open();
    await step(page, 9);
    const wrong = await page.evaluate(() => {
      const wrong = [];
      const seen = new Set();
      const numbers = Array.from({ length: 11 }, (_, i) => inWords(i));
      for (const size of [0.9, 0.7, 0.5, 0.35, 0.25]) {
        grow(DOODLES[1].map((line) => line.map(([x, y]) => [x * size, y * size])), true); // prettier-ignore
        for (const what of ['fly', 'drive', 'live']) {
          $('what').value = what;
          ask();
          const [big, sub] = verdict();
          const said = sub.match(/(\S+) of them would do it\.$|It would take (\S+) of them\.$/)?.slice(1);
          if (big.startsWith('Paid off')) {
            if (said) wrong.push(sub);
            continue;
          }
          const word = said.find(Boolean).toLowerCase();
          const count = numbers.includes(word) ? numbers.indexOf(word) : +word.replace(',', '');
          seen.add(count);
          if (count * state.tree.kg < debt().kg) wrong.push(`${sub} But that’s not enough`);
          if ((count - 1) * state.tree.kg >= debt().kg) wrong.push(`${sub} But fewer would do`);
          // the slider says the same thing
          for (let i = 1; i < 17; i++) {
            $('many').value = i;
            const [big, sub] = verdict();
            const paid = big.startsWith('Paid off');
            if (paid != howMany() >= count) wrong.push(`${big} with ${howMany()}, and it takes ${count}`);
            if (!paid && !sub.endsWith(`It takes ${digits(count)} of them.`)) wrong.push(sub);
          }
          $('many').value = 0;
        }
      }
      return [wrong, seen.size > 5];
    });
    assert.deepEqual(wrong, [[], true]);
    await page.done();
  });

  it('hangs a tag on the tree once it has grown, for planting real ones', async () => {
    const page = await open();
    const showing = () => page.$eval('#tag', (tag) => getComputedStyle(tag).visibility == 'visible');
    const words = () => page.$eval('#tag', (tag) => tag.innerText.replace(/\s+/g, ' ').trim());
    await step(page, 5);
    assert.ok(!(await showing()), 'not while the tree is growing');
    await step(page, 5);
    assert.ok(await showing());
    assert.equal(await words(), 'Plant it for real, US$1');

    // the number of trees on the slider is the number to plant
    await setSlider(page, 6);
    assert.equal(await words(), 'Plant 10 for real, US$10');
    await step(page, 2);
    await page.click('#tag');
    assert.equal(await page.textContent('#order-title'), 'Plant 10 trees for real');
    assert.equal(await page.textContent('#price'), 'US$10, a dollar each');
    assert.match(
      await page.textContent('#plant p'),
      /won’t cancel the flight\. It’s still 10 more trees than/,
    );
    assert.ok(!(await page.isVisible('#bill')));
    const link = await page.$eval('#buy', ({ href, target, rel, textContent }) => [
      href,
      target,
      rel,
      textContent,
    ]);
    const checkout = 'https://onetreeplanted.org/cart/31367539621950:10?ref=returnthicket';
    assert.deepEqual(link, [checkout, '_blank', 'noopener', 'Plant 10 trees']);
    await page.keyboard.press('Escape');

    await page.selectOption('#what', 'drive');
    await setSlider(page, 0);
    await step(page, 2);
    await page.click('#tag');
    assert.match(
      await page.textContent('#plant p'),
      /won’t cancel the driving\. It’s still one more tree than/,
    );
    await page.keyboard.press('Escape');

    await draw(page, doodle);
    assert.ok(!(await showing()), 'not while you draw');
    await page.done();
  });

  it('keeps the tag small, with everything on it', async () => {
    for (const [width, height, most] of [
      [320, 568, 90],
      [390, 844, 90],
      [1280, 800, 105],
    ]) {
      const page = await open({ width, height });
      await step(page, 10);
      for (const position of [0, 6, 100]) {
        await setSlider(page, position);
        const { tag, words } = await page.evaluate(() => ({
          tag: $('tag').offsetWidth,
          words: [...$('tag').children].map((one) => one.offsetWidth),
        }));
        assert.ok(tag <= most, `${tag} px on a page of ${width}`);
        assert.ok(Math.max(...words) <= tag - 6, `${words} on ${tag}, at ${position}`);
      }
      await page.done();
    }
  });

  it('hangs the tag clear of the grass and the person, whatever the tree', async () => {
    const shapes = `[...DOODLES, [[[0, 0], [0.05, 0.6], [0, 1.1]]], [[[-5, 0], [-5.2, 6]], [[-7, 6], [-5, 9], [-3, 6]]]]`;
    for (const [width, height] of [
      [390, 844],
      [844, 390],
      [1280, 800],
    ]) {
      const page = await open({ width, height });
      const found = await page.evaluate((shapes) => {
        const overlap = (a, b) =>
          a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        return new Function(`return ${shapes}`)().map((strokes, i) => {
          grow(strokes, true);
          for (let t = 0; t < 2; t += 1 / 20) tick(1 / 20);
          const [tag, you] = [$('tag'), $('you')].map((part) => part.getBoundingClientRect());
          const problems = [];
          if (tag.left < 0 || tag.right > innerWidth) problems.push('off the page');
          if (tag.bottom > groundY((tag.left + tag.right) / 2) - 5) problems.push('in the grass');
          if (tag.top < view.words) problems.push('on the sentence');
          if (i < DOODLES.length && innerHeight > 500 && overlap(tag, you)) problems.push('on the person');
          return problems.join(', ');
        });
      }, shapes);
      assert.deepEqual(found, Array(8).fill(''), `${width} by ${height}`);
      await page.done();
    }
  });

  it('adds up a year of private jets, and sends the bill', async () => {
    const page = await open();
    await step(page, 10);
    await page.selectOption('#what', 'jets');
    const people = await page.evaluate(() => JET_SET);
    for (const { name, year, jets, flights, tonnes, note } of people) {
      await page.selectOption('#who', name);
      const line = await page.textContent('#amount');
      const written = tonnes.toLocaleString('en-GB');
      assert.equal(line, `At least ${flights} flights and ${written} tonnes of CO₂ in ${year}`);

      await step(page, 8);
      const now = await look(page);
      assert.match(now.big, /^Paid off in [\d,]+ AD$/);
      assert.match(
        now.sub,
        /^One tree after another, [\d,]+ in a row\.\n(That long ago|Humans haven’t) .+\.$/,
      );
      assert.ok(now.live.startsWith(now.big), 'the date has stopped racing');

      await page.click('#tag');
      assert.equal(await page.textContent('#order-title'), `The bill for ${name}`);
      assert.match(await page.textContent('#price'), /^About US\$[\d,.]+( million)?$/);
      const [first] = await page.$$eval('#bill p', (parts) => parts.map((part) => part.textContent));
      assert.ok(
        first.startsWith(
          `That’s ${written} tonnes from ${jets.length == 1 ? 'one jet' : 'two jets'} in ${year}`,
        ),
      );
      assert.equal(await page.isVisible('#fair'), !!note);
      assert.ok(!(await page.isVisible('#plant')));
      await page.keyboard.press('Escape');
    }

    // more trees never take longer, and the last few get there in one go
    const dates = [];
    for (let i = 0; i <= 16; i++) {
      await setSlider(page, i);
      await step(page, 6);
      const { big, sub } = await look(page);
      dates.push(+big.match(/^Paid off in ([\d,]+)( AD)?$/)[1].replaceAll(',', ''));
      const last = /^1,000,000 trees\. \d+ years, give or take \d+\.\n.+ of land\.$/;
      if (i > 0) assert.match(sub, i < 16 ? /^[\d,]+ trees/ : last);
    }
    assert.deepEqual(
      dates,
      [...dates].sort((a, b) => b - a),
    );
    assert.ok(dates[0] > 10000 && dates[16] < 2100);

    await page.click('#tag');
    await page.click('#yours');
    assert.equal(await page.$eval('#what', (menu) => menu.value), 'fly');
    assert.equal(await page.$eval('#many', (slider) => slider.value), '0');
    assert.ok(!(await page.$eval('#order', (box) => box.open)));
    await page.done();
  });

  it('knows what the world was like a long time ago', async () => {
    const page = await open();
    const said = await page.evaluate(() =>
      [100, 599, 600, 2052, 2053, 4700, 11700, 40000, 299999, 300000, 65999999, 66000000].map(longAgo),
    );
    const ends = [
      '',
      '',
      'book.',
      'book.',
      'Empire.',
      'yet.',
      'age.',
      'Neanderthals.',
      'Neanderthals.',
      'long.',
      'long.',
    ];
    assert.deepEqual(
      said.map((text) => text.split(' ').at(-1)),
      [...ends, 'dinosaurs.'],
    );
    await page.done();
  });

  it('lets you pick a country and then any of its cities, for flights that never leave it', async () => {
    const page = await open();
    await step(page, 9);
    const names = (part) =>
      page.$$eval(`#cities .${part} [role=option]`, (all) => all.map((o) => o.textContent));
    const city = (name) => page.getByRole('option', { name, exact: true });

    await page.click('#from');
    assert.equal(await page.textContent('#picker-title'), 'Where from?');
    await page.selectOption('#nation', { label: 'Canada' });
    const [big, rest] = [await names('big'), await names('rest')];
    assert.deepEqual(big.slice(0, 3), ['Toronto', 'Montreal', 'Calgary']);
    assert.deepEqual(rest, [...rest].sort(new Intl.Collator('en').compare), 'the rest are in order');
    assert.equal(big.length + rest.length, await page.evaluate(() => COUNTRIES.get('CA').cities.length));
    await city('Vancouver').click();

    // the other end offers the same country, so it only takes one more click
    await page.click('#to');
    assert.equal(await page.textContent('#picker-title'), 'Where to?');
    assert.equal(await page.textContent('#near'), 'or Canada');
    await page.click('#near button');
    assert.ok(!(await page.isVisible('#near')));
    await city('Calgary').click();

    assert.deepEqual(await flight(page), ['Vancouver', 'Calgary']);
    assert.match(await page.textContent('#trip'), /from\s+Vancouver\s+to\s+Calgary/);
    const { sub } = await look(page);
    assert.match(sub, /^One tree\. \d+ years, give or take \d+\.\nAll for 3 hours on a plane\.$/);

    // a country with a short list gets one plain list
    await page.click('#from');
    await page.selectOption('#nation', { label: 'Iceland' });
    assert.deepEqual(await names('big'), []);
    assert.ok((await names('rest')).includes('Akureyri'));

    // two places with the same name say which is which
    await page.selectOption('#nation', { label: 'United States' });
    const albanies = (await names('rest')).filter((name) => name.startsWith('Albany'));
    assert.deepEqual(albanies, ['Albany Georgia', 'Albany New York']);
    await page.done();
  });

  it('finds a city as you type, with only a keyboard', async () => {
    const page = await open();
    const { keyboard } = page;
    const isOpen = () => page.$eval('#picker', (box) => box.open);
    const focused = () => page.evaluate(() => document.activeElement.id);
    const pointed = () => page.$eval('#cities .on', (option) => option.textContent);

    await page.focus('#to');
    await keyboard.press('Enter');
    assert.equal(await focused(), 'search');
    await keyboard.type('reykjav');
    assert.equal(await pointed(), 'Reykjavik Iceland');
    await keyboard.press('Enter');
    assert.ok(!(await isOpen()));
    assert.equal(await focused(), 'to');
    assert.deepEqual(await flight(page), ['London', 'Reykjavik']);

    // the arrow keys go through what was found
    await keyboard.press('Enter');
    await keyboard.type('portland');
    assert.equal(await pointed(), 'Portland Oregon, United States');
    await keyboard.press('ArrowDown');
    assert.equal(await pointed(), 'Portland Maine, United States');
    await keyboard.press('ArrowUp');
    await keyboard.press('Enter');
    assert.equal(await page.evaluate(() => state.to.region), 'Oregon');

    // and through a country's list, where up and down move a whole row
    await page.focus('#from');
    await keyboard.press('Enter');
    await keyboard.press('ArrowDown');
    assert.equal(await pointed(), 'London');
    const second = await page.$eval('#cities .big :nth-child(2)', (option) => option.textContent);
    const below = await page.$eval('#cities .big :nth-child(5)', (option) => option.textContent);
    await keyboard.press('ArrowRight');
    assert.equal(await pointed(), second);
    await keyboard.press('ArrowDown');
    assert.equal(await pointed(), below);

    // nothing found, so Enter does nothing, and Escape changes nothing
    await keyboard.type('zzzz');
    assert.match(await page.textContent('#found'), /^Nothing there\./);
    await keyboard.press('Enter');
    assert.ok(await isOpen());
    await keyboard.press('Escape');
    assert.ok(!(await isOpen()));
    assert.deepEqual(await flight(page), ['London', 'Portland']);
    await page.done();
  });

  it('works with a finger, without bringing up the keyboard', async () => {
    const page = await open({ width: 390, height: 844, hasTouch: true, isMobile: true });
    await page.tap('#to');
    assert.notEqual(await page.evaluate(() => document.activeElement.id), 'search');
    await page.selectOption('#nation', { label: 'New Zealand' });
    await page.getByRole('option', { name: 'Queenstown', exact: true }).tap();
    assert.deepEqual(await flight(page), ['London', 'Queenstown']);
    await page.done();
  });

  it('never flies you from a city to itself', async () => {
    const page = await open();
    assert.deepEqual(await flight(page), ['London', 'New York']);
    await pick(page, 'from', 'New York');
    assert.deepEqual(await flight(page), ['New York', 'London'], 'it swaps them');
    await pick(page, 'to', 'New York');
    assert.deepEqual(await flight(page), ['London', 'New York']);
    await page.done();
  });

  it('remembers your flight, even one saved before there were this many cities', async () => {
    const page = await open();
    await pick(page, 'from', 'Portland Maine');
    await pick(page, 'to', 'Nadi');
    const again = await open({ context: page.context() });
    assert.deepEqual(await flight(again), ['Portland', 'Nadi']);
    assert.equal(await again.evaluate(() => state.from.region), 'Maine');
    await page.done();
    await again.done();

    for (const [saved, expected] of [
      [{ from: 'Crete', to: 'Zurich' }, ['Heraklion', 'Zurich']],
      [{ from: 'Paris', to: 'Paris' }, ['London', 'New York']],
      [{ from: 5, to: {} }, ['London', 'New York']],
    ]) {
      const old = await open({
        prepare: `localStorage.setItem('return-thicket-1', ${JSON.stringify(JSON.stringify(saved))})`,
      });
      assert.deepEqual(await flight(old), expected);
      await old.done();
    }
  });

  it('opens and closes every card', async () => {
    const page = await open();
    await step(page, 12);
    for (const [button, card] of [
      ['#why', '#sums'],
      ['#share', '#brag'],
      ['#from', '#picker'],
      ['#tag', '#order'],
    ]) {
      const isOpen = () => page.$eval(card, (box) => box.open);
      for (const close of [
        () => page.keyboard.press('Escape'),
        () => page.click(`${card} .shut`),
        () => page.mouse.click(20, 400), // outside it
      ]) {
        await page.click(button);
        if (card == '#brag') await page.waitForFunction(() => $('brag').open, null, { polling: 50 });
        assert.ok(await isOpen());
        await close();
        assert.ok(!(await isOpen()));
      }
    }
    await page.done();
  });

  it('explains itself on a wide card with the headings at the side, if there’s room for one', async () => {
    const page = await open();
    await page.click('#why');
    const read = () =>
      page.evaluate(() => {
        const text = $('sums').lastElementChild;
        const top = text.getBoundingClientRect().top;
        return {
          width: $('sums').offsetWidth,
          parts: [...text.children].map((part) => {
            const [heading, first] = [...part.children].map((one) => one.getBoundingClientRect());
            text.scrollTop = 0;
            text.scrollTop = part.getBoundingClientRect().top - top + 60; // one line into it
            return {
              beside:
                heading.width > 0 && heading.right < first.left && Math.abs(heading.top - first.top) < 8,
              above: heading.bottom <= first.top,
              stays: Math.round(part.firstElementChild.getBoundingClientRect().top - top),
            };
          }),
          // how many letters there are to a line in the long ones. The small print at the end can have more
          letters: [...text.querySelectorAll('p:not(.tiny)')]
            .filter((p) => p.textContent.length > 300)
            .map((p) => p.textContent.length / (p.offsetHeight / parseFloat(getComputedStyle(p).lineHeight))),
        };
      });
    const wide = await read();
    assert.ok(wide.width > 900);
    assert.equal(wide.parts.length, 10);
    assert.ok(wide.parts.every(({ beside }) => beside));
    assert.deepEqual([...new Set(wide.parts.slice(0, -1).map(({ stays }) => stays))], [34]); // the last one can't
    assert.ok(wide.letters.length > 9 && Math.max(...wide.letters) < 80, `${wide.letters}`);

    // and it starts at the top again every time
    await page.keyboard.press('Escape');
    await page.click('#why');
    assert.equal(await page.$eval('#sums > div', (text) => text.scrollTop), 0);

    await page.setViewportSize({ width: 1000, height: 800 });
    assert.deepEqual(await read(), wide, 'there’s just enough room');
    await page.setViewportSize({ width: 999, height: 800 });
    const narrow = await read();
    assert.equal(narrow.width, 560);
    assert.ok(!(await page.isVisible('text=Weighing a doodle')), 'the title is right above it');
    assert.ok(narrow.parts.slice(1, -1).every(({ above, stays }) => above && stays < 0));
    await page.done();
  });

  it('links to its own code without getting in the way', async () => {
    const page = await open({ width: 320, height: 640 });
    await page.click('#why');
    const isOpen = () => page.$eval('#sums', (box) => box.open);
    assert.ok((await isOpen()) && (await page.isVisible('#source')));
    const lines = await page.$eval('#sums-title', (title) =>
      Math.round(title.offsetHeight / parseFloat(getComputedStyle(title).lineHeight)),
    );
    assert.equal(lines, 1);
    await page.keyboard.press('Enter'); // it's the button that has the focus, so this doesn't go anywhere
    assert.ok(!(await isOpen()));
    await page.done();
  });

  it('saves a picture', async () => {
    const page = await open({ width: 900, height: 700, deviceScaleFactor: 2 });
    await step(page, 9);
    await page.click('#share');
    await say(page, 'Show it off');
    await page.click('#swap'); // no boarding pass, just the tree
    await say(page, 'Make it a boarding pass');
    assert.match(await page.getAttribute('#shot', 'alt'), /^The picture\. Paid off in 20\d\d\./);
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#keep')]);
    assert.equal(download.suggestedFilename(), 'my-tree.png');
    const file = fs.readFileSync(await download.path());
    assert.equal(file.toString('latin1', 1, 4), 'PNG');
    assert.deepEqual([file.readUInt32BE(16), file.readUInt32BE(20)], [1800, 1400]);
    const colours = await page.evaluate(async (data) => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
      const pen = new OffscreenCanvas(image.width, image.height).getContext('2d');
      pen.drawImage(image, 0, 0);
      return new Set(new Uint32Array(pen.getImageData(0, 0, image.width, image.height).data.buffer)).size;
    }, file.toString('base64'));
    assert.ok(colours > 2000, `the picture has only ${colours} colours, so something is missing`);

    // the picture writes the sentence out itself, so check that it says the same as the page
    const [written, sizes] = await page.evaluate(async () => {
      const lines = [];
      const sizes = {};
      const { fillText } = CanvasRenderingContext2D.prototype;
      CanvasRenderingContext2D.prototype.fillText = function (line, ...at) {
        lines.push(line);
        sizes[line] = parseFloat(this.font);
        fillText.call(this, line, ...at);
      };
      $('what').value = 'live';
      $('land').value = 'Bahamas';
      ask();
      await picture();
      const living = lines.splice(0).join(' ');
      $('what').value = 'jets';
      ask();
      await picture();
      return [[living, lines.join(' ')], sizes];
    });
    assert.match(
      written[0],
      /^Draw a tree to soak up a year of living in the Bahamas \d\.\d tonnes of CO₂ (Covers|Paid off).+ returnthicket\.com$/,
    );
    const headline = Object.keys(sizes).find((line) => /^(Covers|Paid off)/.test(line));
    assert.ok(sizes[headline] >= 38, `"${headline}" is ${sizes[headline]} pixels high`);
    const name = await page.evaluate(() => JET_SET[0].name);
    assert.match(
      written[1],
      new RegExp(
        `^Draw a tree to soak up a year of private jets, courtesy of ${name} At least .+ AD One tree`,
      ),
    );
    await page.done();
  });

  it('shares the picture where that’s possible, and has a link that asks the same question', async () => {
    const page = await open({
      width: 390,
      height: 844,
      prepare: () => {
        window.sent = [];
        navigator.canShare = ({ files }) => files.length == 1;
        navigator.share = async (what) => {
          sent.push([Object.keys(what), what.files[0].name, what.files[0].type, what.files[0].size > 1e4]);
          if (sent.length > 1)
            throw new DOMException('', sent.length == 2 ? 'AbortError' : 'NotAllowedError');
        };
        Object.defineProperty(navigator, 'clipboard', {
          value: { writeText: async (text) => (copied = text) },
        });
        window.copied = '';
      },
    });
    await step(page, 9);
    const share = async () => {
      await page.click('#share');
      await page.waitForFunction(() => brag.open, null, { polling: 50 });
    };
    await share();
    await page.click('#send');
    assert.deepEqual(await page.evaluate(() => sent), [[['files'], 'boarding-pass.png', 'image/png', true]]);

    // it only saves it instead when that went wrong, and not because you changed your mind
    let downloads = 0;
    page.on('download', () => downloads++);
    await page.click('#send');
    await page.waitForTimeout(200);
    assert.equal(downloads, 0);
    await Promise.all([page.waitForEvent('download'), page.click('#send')]);

    await page.click('#copy');
    await say(page, 'Copied');
    assert.equal(await page.evaluate(() => copied), 'https://returnthicket.com/?from=LHR&to=JFK');
    await page.evaluate(() => (navigator.clipboard.writeText = () => Promise.reject(new Error('no'))));
    await page.click('#copy');
    const link = 'returnthicket.com/?from=LHR&to=JFK';
    await page.waitForFunction((link) => `${getSelection()}` == link, link, { polling: 50 });
    assert.equal(await page.textContent('#link'), link);
    await page.keyboard.press('Escape');
    // Firefox can refuse the next picture as long as the old one is still in there
    await page.waitForFunction(() => !$('shot').hasAttribute('src'), null, { polling: 50 });

    // whoever opens it gets the same question, and nothing else of yours
    const [where] = page.url().split('?');
    const question = () => ({
      ...{ what: $('what').value, from: state.from.name, to: state.to.name, seat: state.seat },
      ...{ land: $('land').value, who: $('who').value, amount: $('amount').textContent },
    });
    const asks = [
      ['fly', { from: 'Auckland', to: 'Singapore', seat: 'business' }],
      ['fly', { from: 'Kuala Lumpur', to: 'Bali' }],
      ['one-way', { from: 'Vancouver', to: 'Calgary' }],
      ['one-way', { from: 'Lima', to: 'Cusco', seat: 'business' }],
      ['drive', {}],
      ['live', { land: 'Côte d’Ivoire' }],
      ['live', { land: 'Bosnia and Herzegovina' }],
      ['jets', { who: 'Taylor Swift' }],
    ];
    for (const [what, { from, to, seat, land, who }] of asks) {
      await page.selectOption('#what', what);
      if (from) await pick(page, 'from', from);
      if (to) await pick(page, 'to', to);
      if (from) await page.selectOption('#seat', seat ?? 'economy');
      if (land) await page.selectOption('#land', land);
      if (who) await page.selectOption('#who', who);
      await step(page, 1);
      await share();
      const { search } = new URL(await page.getAttribute('#link', 'href'));
      assert.ok(
        await page.$eval('#copy', (one) => one.scrollWidth <= one.clientWidth),
        `Copy fits, ${search}`,
      );
      await page.keyboard.press('Escape');
      const mine = await page.evaluate(question);

      const friend = await open({ where: where + search });
      const theirs = await friend.evaluate(question);
      const same = { live: ['land'], jets: ['who'], drive: [] }[what] ?? ['from', 'to', 'seat'];
      for (const key of ['what', 'amount', ...same]) assert.equal(theirs[key], mine[key], `${search} ${key}`);
      assert.equal(friend.url(), where, 'the address is clean again');

      // what they change it to is still there after a reload
      await step(friend, 9);
      await friend.selectOption('#what', what == 'drive' ? 'live' : 'drive');
      await friend.reload();
      assert.equal((await friend.evaluate(question)).what, what == 'drive' ? 'live' : 'drive');
      await friend.done();
    }

    // and nonsense does no harm
    for (const search of [
      '?from=XXX&to=<b>',
      '?from=LHR&to=LHR',
      '?from=LHR&to=JFK&way=out',
      '?way=one',
      '?live=Atlantis',
      '?jets=Nobody&many=99',
      '?utm_source=x',
    ]) {
      const friend = await open({ where: where + search });
      const theirs = await friend.evaluate(question);
      const usual = ['London', 'New York', 'economy'];
      assert.deepEqual([theirs.from, theirs.to, theirs.seat], usual, search);
      assert.notEqual(theirs.what, 'one-way', search);
      assert.match(theirs.amount, /CO₂/);
      await step(friend, 9);
      assert.equal((await look(friend)).mode, 'grown');
      await friend.done();
    }
    await page.done();
  });

  it('keeps the keyboard on the button while a tree gets drawn and grown', async () => {
    const page = await open();
    await step(page, 9);
    await page.focus('#go');
    const press = async () => {
      await page.keyboard.press('Enter');
      await step(page, 0.1);
      await page.waitForTimeout(60); // browsers only let go of a hidden button once they've drawn the page
      return page.evaluate(() => [state.mode, document.activeElement.id]);
    };
    assert.deepEqual(await press(), ['empty', 'go']);
    assert.deepEqual(await press(), ['hand', 'go'], 'it draws one for you');
    assert.deepEqual(await press(), ['grow', 'go'], 'unless you skip that');
    assert.deepEqual(await press(), ['grown', 'go'], 'and this');
    await page.done();
  });

  it('works with only a keyboard, and without movement for people who ask for that', async () => {
    const page = await open({ reducedMotion: 'reduce' });
    assert.equal((await look(page)).mode, 'grown', 'the answer is there at once');
    const reached = new Set();
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      reached.add(await page.evaluate(() => document.activeElement.id));
    }
    for (const id of ['sun', 'what', 'from', 'to', 'why', 'share', 'mine', 'many', 'go', 'tag'])
      assert.ok(reached.has(id), `the Tab key never gets to #${id}`);
    await page.focus('#sun');
    await page.keyboard.press('Enter');
    assert.equal((await look(page)).settled, 2);
    await page.focus('#go');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    const now = await look(page);
    assert.equal(now.mode, 'grown');
    assert.ok(now.lines > 0);
    await page.done();
  });

  it('guesses where you live', async () => {
    const guess = async (options) => {
      const page = await open(options);
      const places = await page.evaluate(() => [state.from.name, state.to.name, $('land').value]);
      await page.done();
      return places;
    };
    assert.deepEqual(await guess({ timezoneId: 'America/New_York', locale: 'en-US' }), [
      'New York',
      'London',
      'United States',
    ]);
    assert.deepEqual(await guess({ timezoneId: 'Europe/Dublin', locale: 'en-IE' }), [
      'Dublin',
      'New York',
      'Ireland',
    ]);
    assert.deepEqual(await guess({ timezoneId: 'Asia/Kolkata', locale: 'xx' }), [
      'Kolkata',
      'New York',
      'India',
    ]);
    // a small town, in a zone named after it
    assert.deepEqual(await guess({ timezoneId: 'America/Indiana/Knox', locale: 'en-US' }), [
      'Indianapolis',
      'London',
      'United States',
    ]);
    // nowhere near an airport, so it goes by the language
    assert.deepEqual(await guess({ timezoneId: 'Antarctica/Troll', locale: 'nb-NO' }), [
      'Oslo',
      'New York',
      'Norway',
    ]);
    // a country whose figure leaves out imports, and a place with no figure at all
    assert.deepEqual(await guess({ timezoneId: 'Atlantic/Reykjavik', locale: 'is-IS' }), [
      'Reykjavik',
      'New York',
      'Iceland',
    ]);
    assert.deepEqual(await guess({ timezoneId: 'Europe/Isle_of_Man', locale: 'en-GB' }), [
      'Isle of Man',
      'New York',
      'World',
    ]);
    // islands whose time zones are named like cities in the US
    assert.deepEqual(await guess({ timezoneId: 'Pacific/Norfolk', locale: 'en-AU' }), [
      'Norfolk Island',
      'New York',
      'World',
    ]);
    assert.deepEqual(await guess({ timezoneId: 'Pacific/Chatham', locale: 'en-NZ' }), [
      'Chatham Islands',
      'New York',
      'New Zealand',
    ]);
    assert.deepEqual(await guess({ timezoneId: 'UTC', locale: 'xx' }), [
      'London',
      'New York',
      'United Kingdom',
    ]);
  });

  it('copes when the browser remembers nothing, or nonsense', async () => {
    const blocked = await open({
      prepare: () =>
        Object.defineProperty(window, 'localStorage', {
          get() {
            throw Error('blocked');
          },
        }),
    });
    await step(blocked, 9);
    assert.equal((await look(blocked)).mode, 'grown');
    await blocked.done();

    for (const nonsense of [
      '{"mine":true,"strokes":[[["x"]]],"what":"zzz","many":"9e9"}',
      '[]',
      '7',
      'null',
      '{',
    ]) {
      const page = await open({
        prepare: `localStorage.setItem('return-thicket-1', ${JSON.stringify(nonsense)})`,
      });
      await step(page, 9);
      const now = await look(page);
      assert.equal(now.mode, 'grown', nonsense);
      assert.match(now.big, /^Paid off in/, nonsense);
      await page.done();
    }
  });

  it('says so when there are no graphics', async () => {
    const context = (await open({ where: 'about:blank', night: null })).context();
    await context.route('**/*.woff2', async (route) => {
      await new Promise((ready) => setTimeout(ready, 300));
      await route.continue();
    });
    const page = await open({
      context,
      prepare: () => {
        const real = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
          return kind == 'webgl2' ? null : real.call(this, kind, ...rest);
        };
      },
    });
    assert.equal((await look(page)).big, 'No WebGL here');
    assert.match(await page.textContent('#trip'), /London\s+to\s+New York/);
    assert.ok(!(await page.isVisible('#go')));
    assert.ok(await page.isVisible('#why'));
    // the menus are as wide as their words, even though the typefaces took a moment
    const [now, right] = await page.evaluate(() => {
      const widths = () => [...document.querySelectorAll('select')].map((menu) => menu.offsetWidth);
      const now = widths();
      fitMenus();
      return [now, widths()];
    });
    assert.deepEqual(now, right);
    await page.done();
  });

  for (const [width, height] of [
    [360, 640],
    [390, 844],
    [844, 390],
    [667, 375],
    [768, 1024],
    [1280, 800],
    [1920, 1080],
  ])
    it(`fits a ${width} by ${height} screen`, async () => {
      const page = await open({ width, height, night: width == 390 });
      await step(page, 9);
      await setSlider(page, 14);
      // the widest names there are
      await pick(page, 'from', 'Petropavlovsk-Kamchatsky');
      await pick(page, 'to', 'Santa Isabel do Rio Negro');
      for (const what of ['fly', 'one-way', 'drive', 'live', 'jets']) {
        await page.selectOption('#what', what);
        if (what == 'live') await page.selectOption('#land', 'Saint Vincent and the Grenadines');
        if (what == 'jets') {
          // the longest name, and a twig, which takes the longest
          await page.evaluate(() => {
            const longest = (a, b) => b.name.length - a.name.length;
            $('who').value = [...JET_SET].sort(longest)[0].name;
            grow([[[0, 0], [0.1, 1.2], [0, 2.2]]], true); // prettier-ignore
            ask();
          });
        }
        await step(page, 8);
        const problems = await page.evaluate(() => {
          const ids = ['head', 'big', 'sub', 'count', 'many', 'why', 'share', 'mine', 'go', 'tag'];
          const boxes = ids.map((id) => [id, $(id).getBoundingClientRect()]);
          const found = [];
          boxes.forEach(([id, a], i) => {
            if (a.left < -1 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1)
              found.push(`${id} is off the page`);
            for (const [other, b] of boxes.slice(i + 1)) {
              if (id == 'count' && other == 'many') continue; // the slider's touch area is meant to overlap its label
              const apart =
                a.right <= b.left + 1 ||
                b.right <= a.left + 1 ||
                a.bottom <= b.top + 1 ||
                b.bottom <= a.top + 1;
              if (!apart) found.push(`${id} touches ${other}`);
            }
          });
          for (const part of document.querySelectorAll(
            'h1 select, #trip > span, #country, #flyer, #tag > *',
          )) {
            const { left, right } = part.getBoundingClientRect();
            if (left < 0 || right > innerWidth) found.push(`"${part.textContent}" is cut off`);
          }
          const line = document.createRange();
          line.selectNodeContents($('amount'));
          const { left, right } = line.getBoundingClientRect();
          if (left < 8 || right > innerWidth - 8) found.push(`"${line}" is cut off`);
          if (document.documentElement.scrollWidth > innerWidth) found.push('it scrolls sideways');
          return found;
        });
        assert.deepEqual(problems, [], `${what} at ${width} by ${height}`);
      }
      await page.selectOption('#what', 'fly');
      for (const [button, card] of [
        ['#why', '#sums'],
        ['#to', '#picker'],
        ['#tag', '#order'],
      ]) {
        if (button == '#tag') await step(page, 3);
        await page.click(button);
        const cross = await page.$eval(`${card} .shut`, (cross) => cross.getBoundingClientRect().toJSON());
        assert.ok(cross.top >= 0 && cross.right <= width, 'the close button is on the page');
        await page.keyboard.press('Escape');
      }

      // no name in any country sticks out of the card or into the next one
      await page.click('#to');
      const cut = await page.evaluate(() => {
        const found = [];
        for (const country of COUNTRIES.values()) {
          goTo(country);
          for (const part of [$('where'), cityList, ...cityList.querySelectorAll('[role=option]')])
            if (part.scrollWidth > part.clientWidth)
              found.push(`${country.name}: ${part.textContent.trim()}`);
        }
        return found;
      });
      assert.deepEqual(cut, []);
      await page.done();
    });
});
