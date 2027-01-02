'use strict';

// Checks the animals that drop in on your thicket: who comes, what they say, and that they never ask for
// anything.

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { AT_ONCE, pick, step } = require('./browser.js');
const { DAY, VISITORS, arrive, comeBack, say, settle, visit } = require('./visit.js');

const HOUR = DAY / 24;
const MORNING = Date.parse('2027-03-01T10:00Z');

// everything there is to see of them
const peek = (page) =>
  page.evaluate(() => {
    return {
      company: $('company').hidden ? '' : $('company').innerText,
      here: yard.here.filter(({ leaving }) => !leaving).map(({ who }) => who.kind),
      been: Object.keys(thicket.book.guests),
      menu: thicket.book.menu,
      bowl: $('bowl').getAttribute('aria-label'),
      thought:
        yard.talker &&
        $('thought')
          .innerText.trim()
          .split(/\s*\n\s*/),
      talker: yard.talker?.who.kind,
      live: $('live').textContent,
      dark: state.dark,
      water: !$('water').classList.contains('off'),
      card: document.querySelector('dialog[open] h2')?.textContent,
    };
  });

// Puts the clock forward, by hours.
const wait = (page, hours) => page.evaluate((time) => later(time), hours * HOUR);

const tap = (page, kind) =>
  page.evaluate((kind) => yard.here.find(({ who }) => who.kind == kind).button.click(), kind);

// Everybody with something in common.
const fans = (...likes) => VISITORS.filter((who) => likes.includes(who.likes)).map(({ kind }) => kind);
const everybody = async (page, days = 3) =>
  page.evaluate(
    (then) => {
      thicket.book.guests = Object.fromEntries(VISITORS.map(({ kind }, i) => [kind, then - i * DAY]));
      gather();
      fillCompany();
    },
    MORNING - days * DAY,
  );

describe('the visitors', { concurrency: AT_ONCE }, () => {
  it('take their time, and a reload doesn’t bring somebody else', async () => {
    const page = await visit({ groves: [{}], guests: {}, now: MORNING });
    await step(page, 60);
    assert.equal((await peek(page)).company, '', 'nobody knows about it yet');
    const news = async () => {
      await page.click('#bowl');
      const news = await page.textContent('#menu-news');
      await page.keyboard.press('Escape');
      return news;
    };
    assert.equal(await news(), 'Somebody new should turn up any minute now.');
    await wait(page, 3 / 60);
    await step(page, 7);
    let now = await peek(page);
    assert.equal(now.company, '1 arrival so far');
    assert.deepEqual([now.been, now.here], [['pigeon'], ['pigeon']], 'it’s always a pigeon first');
    assert.deepEqual(now.thought, ['Could have flown.', 'Took the Tube.']);
    assert.equal(now.live, 'Pigeon: Could have flown. Took the Tube.', 'it’s read out');
    assert.ok(!now.water, 'one thought at a time');
    await settle(page);
    now = await peek(page);
    assert.equal(now.thought, null, 'it goes away by itself');
    assert.ok(now.water);
    assert.match(await news(), /^Somebody new should turn up (later today|this evening)\.$/);

    // flowers don't bring anybody sooner, and neither does something else to eat
    await page.click('#water');
    await say(page, 'Here’s a flower');
    await page.evaluate(() => {
      $('menu').value = 'fruit';
      $('menu').dispatchEvent(new Event('change'));
    });
    await step(page, 60);
    assert.deepEqual((await peek(page)).been, ['pigeon']);

    const again = async (hours) => {
      await comeBack(page, hours * HOUR);
      return peek(page);
    };
    assert.deepEqual((await again(4)).been, ['pigeon']);
    const { been } = await again(9);
    assert.equal(been.length, 2);
    now = await again(10);
    assert.deepEqual(now.been, been, 'the same one');
    assert.deepEqual(now.here.toSorted(), been.toSorted());
    now = await again(9 + 24);
    assert.equal(now.been.length, 3);
    assert.deepEqual(now.been.slice(0, 2), been);
    assert.equal(now.company, '3 arrivals so far');
    await page.done();
  });

  it('can all be met with one tree, but not in a hurry, and nobody is ever taken off the list', async () => {
    const page = await visit({ groves: [{ waterings: 1 }], guests: {}, now: MORNING });
    // looks in every morning and every night, puts out something else every day, and has a week off now
    // and then
    const diary = await page.evaluate(async () => {
      const diary = [];
      const menus = Object.keys(MENU);
      for (let i = 0; i < 200 && diary.at(-1)?.been.length != VISITORS.length; i++) {
        const day = Math.floor(i / 2);
        leaveThicket();
        later(HOUR * 12 + (i % 2 == 0 && day % 7 == 6 ? 7 * DAY : 0));
        await visitThicket();
        const { away } = yard;
        if (i % 2 == 0) {
          $('menu').value = menus[day % 4];
          $('menu').dispatchEvent(new Event('change'));
        }
        for (let j = 0; j < 900 && (yard.shown < 1 || nextOne()); j++) {
          yard.wait = 0;
          hush();
          tick(1 / 20);
        }
        const { menu, guests } = thicket.book;
        const [been, when] = [Object.keys(guests), Object.values(guests)];
        diary.push({ been, when, menu, dark: isNight(), away, day: Date.now() / DAY });
        await asked; // the store has it now
      }
      return diary;
    });
    const last = diary.at(-1);
    assert.equal(last.been.length, 25);
    const days = Math.round(last.day - diary[0].day);
    assert.ok(days > 28 && days < 90, `it takes ${days} days`);

    const likes = await page.evaluate(() => Object.fromEntries(VISITORS.map((who) => [who.kind, who.likes])));
    diary.slice(1).forEach(({ been, when, menu, dark, away }, i) => {
      const before = diary[i];
      assert.deepEqual(been.slice(0, before.been.length), before.been, 'nobody gets lost');
      before.when.forEach((time, j) => assert.ok(Math.abs(when[j] - time) < 6e4, 'it keeps the first date'));
      const fresh = been.slice(before.been.length);
      assert.ok(fresh.length <= (away >= 5 ? 2 : 1), `${fresh} after ${away} days`);
      assert.ok(fresh.filter((kind) => likes[kind] == 'quiet').length <= 1, 'one shy one at a time');
      for (const kind of fresh) {
        const why = likes[kind];
        const fits = { dark, quiet: away >= 5, flowers: true, anything: true }[why] ?? menu == why;
        assert.ok(fits, `${kind} came for ${why}, with ${menu} out, dark: ${dark}, after ${away} days`);
      }
      if (!fresh.length || !before.when.length || away >= 5) return;
      const hours = (when.at(-1) - Math.max(...before.when)) / HOUR;
      const least = 0.75 * (5 + 1.9 * before.when.length);
      assert.ok(hours >= least, `number ${when.length} came after ${hours.toFixed(1)} hours`);
    });
    await page.done();
  });

  it('can tell that you were away, even if the page was open all along', async () => {
    const guests = { pigeon: 40, jay: 39 };
    const page = await visit({ groves: [{ years: 2, trees: 3 }], guests, now: MORNING });
    await settle(page);
    const { been } = await peek(page);
    const shy = fans('quiet');
    assert.ok(!been.some((kind) => shy.includes(kind)));
    await wait(page, 6 * 24);
    await settle(page);
    const fresh = (await peek(page)).been.slice(been.length);
    assert.ok(shy.includes(fresh[0]), `${fresh} came while nobody was looking`);
    await page.done();
  });

  it('don’t mind if you never look after anything', async () => {
    const guests = { pigeon: 320, jay: 310 };
    const page = await visit({ groves: [{ years: 2, trees: 3 }], guests, away: 300, now: MORNING });
    await settle(page);
    const now = await peek(page);
    assert.deepEqual(now.been.slice(0, 2), ['pigeon', 'jay'], 'they’re still on the list');
    assert.equal(now.been.length, 5, 'and three more came by while it was quiet');
    const shy = fans('quiet');
    assert.equal(now.been.filter((kind) => shy.includes(kind)).length, 1, 'one of them only comes then');
    assert.equal(now.card, undefined, 'no telling off');
    assert.deepEqual(
      await page.evaluate(() => thicket.groves.map(({ trees, growth }) => [trees, growth > 0])),
      [[3, true]],
      'and the trees are fine',
    );
    await page.done();
  });

  it('leave when there are no trees left, and come back when there are', async () => {
    const guests = { pigeon: 0, jay: 0, crow: 2 };
    const page = await visit({ groves: [{ years: 0.1 }], guests, now: MORNING });
    await tap(page, 'pigeon');
    assert.equal((await peek(page)).here.length, 2);
    await page.click('#tag');
    await page.click('#take-out');
    await page.waitForSelector('#put-back');
    await step(page, 2);
    await page.keyboard.press('Escape');
    let now = await peek(page);
    assert.deepEqual([now.here, now.thought], [[], null]);
    assert.equal(now.company, '3 arrivals so far', 'they have still been');
    await page.click('#guests');
    assert.equal(
      await page.textContent('#room'),
      'Nobody lands on an empty hill. One tree has room for two visitors.',
    );
    await page.selectOption('#menu', 'fruit');
    assert.equal(await page.textContent('#menu-news'), 'Word will get round.');
    assert.equal(await page.textContent('#make-room'), 'Plant some');
    await page.click('#make-room');
    assert.ok(await page.isVisible('#prompt, #what'), 'that starts with a new drawing');
    await page.click('#mine');
    await arrive(page);
    await page.click('#me');
    await page.click('#gone button');
    await page.waitForFunction(() => thicket.groves.length == 1, null, { polling: 50 });
    await page.keyboard.press('Escape');
    await step(page, 3);
    await settle(page);
    now = await peek(page);
    assert.deepEqual(now.been, ['pigeon', 'jay', 'crow']);
    assert.deepEqual(now.here.length, 2);
    assert.equal(now.menu, 'fruit');
    await page.done();
  });

  it('come for what’s in the bowl', async () => {
    const regulars = fans('seeds', 'anything', 'flowers');
    const guests = Object.fromEntries(regulars.map((kind, i) => [kind, i + 1]));
    const page = await visit({ groves: [{ waterings: 1 }], guests, now: MORNING });
    let now = await peek(page);
    assert.deepEqual([now.menu, now.bowl], ['seeds', 'A bowl of seeds']);
    await page.click('#bowl');
    assert.equal((await peek(page)).card, 'Arrivals');
    const news = () => page.textContent('#menu-news');
    assert.equal(await news(), 'Everybody who likes seeds has been. Try something else.');
    await page.selectOption('#menu', 'water');
    assert.equal(await news(), 'Somebody’s on their way.');
    assert.equal(await page.isVisible('#arrivals .oops:not(:empty)'), false);
    await step(page, 5);
    assert.ok(!(await peek(page)).thought, 'they wait until you can see them');
    await page.click('#arrivals .shut');
    await settle(page);
    now = await peek(page);
    assert.deepEqual([now.menu, now.bowl], ['water', 'A bowl of water']);
    const fresh = now.been.filter((kind) => !regulars.includes(kind));
    assert.equal(fresh.length, 1);
    assert.ok(fans('water').includes(fresh[0]), `${fresh} came for the water`);
    assert.ok(now.here.includes(fresh[0]));

    // somebody came today, so this takes until tomorrow
    await page.click('#bowl');
    await page.selectOption('#menu', 'nothing');
    assert.equal(await news(), 'Word will get round. Somebody new should turn up tomorrow.');
    await page.click('#arrivals .shut');
    await step(page, 0.1);
    assert.equal((await peek(page)).bowl, 'An empty bowl');
    await page.reload();
    await arrive(page);
    await step(page, 4);
    now = await peek(page);
    assert.equal(now.menu, 'nothing', 'it’s still like that');
    assert.equal(now.been.length, regulars.length + 1);
    await page.done();
  });

  it('bring up the weather, once', async () => {
    const page = await visit({
      groves: [{ years: 2, trees: 3 }],
      guests: { pigeon: 0, cat: 1 },
      now: MORNING,
    });
    // both of them have to be there to be asked, so nobody goes off for a bit
    await page.evaluate(() => (yard.stir = Infinity));
    const water = () => page.textContent('#water');
    const turn = async (kind) => {
      await page.evaluate((kind) => setWeather({ ...KINDS[kind] }), kind);
      const said = [];
      for (let i = 0; i < 30; i++) {
        await step(page, 1);
        const words = await page.evaluate(() => yard.talker && $('thought').innerText.trim());
        if (words && words != said.at(-1)) said.push(words);
      }
      return said;
    };
    const theirs = (sky) =>
      page.evaluate(
        (sky) =>
          VISITORS.filter(({ kind }) => ['pigeon', 'cat'].includes(kind)).map((who) => who.weather[sky]),
        sky,
      );
    assert.deepEqual(await turn('clear'), [], 'there’s nothing to say about that');
    assert.equal(await water(), 'Water them?');
    for (const [sky, asks] of [
      ['rain', 'Water them anyway?'],
      ['heat', 'Phew. Water them?'],
    ]) {
      const said = await turn(sky);
      assert.equal(said.length, 1, `only one of them, about the ${sky}: ${said}`);
      const lines = await theirs(sky);
      assert.ok(lines.includes(said[0]), said[0]);
      assert.equal(await water(), asks);
      // the other one does as well, if you ask, and then they have other things to say
      const all = await page.evaluate(() =>
        yard.here.map((guest) => [remark(guest).text, remark(guest).text]),
      );
      const rest = all.flat().filter((text) => lines.includes(text));
      assert.equal(rest.length, 1);
      assert.notEqual(rest[0], said[0]);
      await turn('clear');
    }
    assert.deepEqual(await turn('rain'), [], 'they’ve said so');
    // in winter it all comes down as snow, with or without the thunder
    await page.evaluate(() => {
      goToSeason(3, true);
      setWeather(KINDS.storm);
    });
    await step(page, 12);
    assert.equal(await page.evaluate(() => smallTalk()), 'snow');
    await page.evaluate(() => {
      goToSeason(1, true);
      setWeather(KINDS.rain);
    });
    await step(page, 12);
    await page.click('#water');
    await say(page, 'Watered, in the rain. Thorough. Here’s a flower.');
    await page.done();
  });

  it('come for the flowers once there are any', async () => {
    const guests = Object.fromEntries(fans('seeds', 'anything').map((kind, i) => [kind, i + 1]));
    const page = await visit({ groves: [{ years: 0.1 }], guests, now: MORNING });
    await settle(page);
    const before = (await peek(page)).been;
    assert.equal(before.length, Object.keys(guests).length, 'there’s nothing here for anybody else');
    await page.click('#water');
    await say(page, 'Here’s a flower');
    await settle(page);
    const fresh = (await peek(page)).been.filter((kind) => !before.includes(kind));
    assert.equal(fresh.length, 1);
    assert.ok(fans('flowers').includes(fresh[0]), `${fresh} came for the flowers`);
    await page.done();
  });

  it('say roughly when to expect the next one', async () => {
    const page = await visit({ groves: [{ years: 0.1 }], now: MORNING });
    const said = await page.evaluate(() => {
      const said = {};
      const tell = () => menuNews().match(/^Somebody new should turn up (.*)\.$/)?.[1];
      for (const hours of [0.05, 0.5, 5, 9, 20, 50]) {
        dueAt = () => rightNow() + hours * HOUR;
        said[hours] = tell();
      }
      // if only the ones who wait until dark are left, it takes at least until then
      for (const { kind, likes } of VISITORS) if (likes != 'dark') thicket.book.guests[kind] ??= rightNow();
      dueAt = () => rightNow() + 2 * HOUR;
      said.dark = tell();
      dueAt = () => rightNow() - 30 * HOUR;
      said.late = tell();
      return said;
    });
    assert.deepEqual(said, {
      0.05: 'any minute now',
      0.5: 'within the hour',
      5: 'later today',
      9: 'this evening',
      20: 'tomorrow',
      50: 'in a couple of days',
      dark: 'once it’s dark',
      late: 'once it’s dark',
    });
    await page.done();
  });

  it('go off for a bit now and then, so somebody else gets a turn', async () => {
    const guests = { pigeon: 3, jay: 4, crow: 5, goose: 6 };
    const page = await visit({ groves: [{ years: 0.1 }], guests, now: MORNING });
    const turn = () =>
      page.evaluate(() => {
        const run = (seconds) => {
          for (let t = 0; t < seconds; t += 1 / 10) tick(1 / 10);
        };
        const names = () => yard.here.filter(({ leaving }) => !leaving).map(({ who }) => who.kind);
        yard.wait = Infinity; // nobody new for now
        run(10);
        const before = names();
        yard.stir = 0;
        run(0.1);
        const gone = yard.here.filter(({ leaving }) => leaving).map(({ who }) => who.kind);
        yard.stir = Infinity;
        run(35);
        return { before, gone, after: names(), all: yard.here.length };
      });
    const seen = new Set();
    for (let i = 0; i < 8; i++) {
      const { before, gone, after, all } = await turn();
      assert.equal(before.length, 2);
      assert.equal(gone.length, 1, 'one at a time');
      assert.ok(before.includes(gone[0]) && !after.includes(gone[0]), `the ${gone[0]} let somebody else sit`);
      assert.deepEqual([after.length, all], [2, 2]);
      for (const kind of [...before, ...after]) seen.add(kind);
    }
    assert.equal(seen.size, 4, 'everybody gets a turn');
    await page.done();
  });

  for (const [name, canFly] of [
    ['flap their wings, and put them away when they land', true],
    ['walk, hop or crawl if they can’t fly', false],
  ])
    it(name, async () => {
      const page = await visit({ groves: [{ waterings: 4, trees: 5 }], now: MORNING });
      const problems = await page.evaluate((canFly) => {
        const found = new Set();
        const frame = 1 / 30;
        // every part back where it was drawn, and the wings put away
        const isWhole = ({ rig }) =>
          rig.wings.every(({ gone }) => gone) &&
          rig.parts.every(({ one, name, gone }) => {
            const { a, b, c, d, e, f } = one.transform.baseVal.consolidate()?.matrix ?? new DOMMatrix();
            const off = [a - 1, b, c, d - 1, e, f].reduce((sum, n) => sum + Math.abs(n), 0);
            return gone ? name in EXTRAS : off < 0.1;
          });
        for (const who of VISITORS.filter(({ moves }) => (moves == 'fly') == canFly)) {
          const { kind, sits, acts = [] } = who;
          isNight = () => who.likes == 'dark';
          thicket.book.guests = { [kind]: rightNow() - DAY };
          closeYard();
          openYard();
          Object.assign(yard, { slot: slotOf(rightNow()), stir: Infinity, wait: Infinity });
          setLight();
          for (let i = 0; i < 200 && yard.shown < 1; i++) tick(frame);
          const [guest] = yard.here;
          const { button, rig } = guest;
          // runs until something is true, has a close look at every frame, and counts the poses
          const watch = (what, most, isDone) => {
            const poses = new Set();
            let last = null;
            for (let time = 0; time < most && !isDone(); time += frame) {
              tick(frame);
              const { x, y } = guest;
              if (last && Math.hypot(x - last.x, y - last.y) > 90) found.add(`the ${kind} jumps: ${what}`);
              last = { x, y };
              const drawing = button.innerHTML;
              if (/NaN|undefined|Infinity/.test(drawing)) found.add(`the ${kind} falls apart: ${what}`);
              poses.add(drawing);
            }
            if (!isDone()) found.add(`the ${kind} takes too long: ${what}`);
            return poses.size;
          };
          // the owl breathes, so it's never quite as it was drawn
          const canCheck = canFly && !FLOATING.includes(sits) && kind != 'owl';
          const checkRest = (what) => {
            guest.rest = Infinity;
            do tick(frame);
            while (blinkAt(guest.clock) > 1e-6);
            if (canCheck && !isWhole(guest)) found.add(`the ${kind} isn’t itself again: ${what}`);
          };

          if (kind == 'snail') guest.trip = 1; // it was there all along
          let flaps = 0;
          const poses = watch('coming', 16, () => {
            flaps += rig.wings.some(({ gone }) => !gone);
            return guest.trip >= 1;
          });
          if (poses < 25 && kind != 'snail') found.add(`the ${kind} gets dragged in: ${poses} poses`);
          if (canFly && flaps < 40) found.add(`the ${kind} hardly uses its wings: ${flaps} times`);
          guest.rest = Infinity;
          let left = 3 / frame;
          watch('sitting down', 9, () => left-- <= 0);
          checkRest('here');
          for (const act of new Set(acts)) {
            Object.assign(guest, { act, done: 0 });
            if (watch(act, 6, () => !guest.act) < 5) found.add(`the ${kind} does nothing: ${act}`);
            checkRest(act);
          }
          yard.out.set(kind, Infinity);
          gather();
          watch('leaving', 16, () => !yard.here.length);
          const isOff = guest.x < 0 || guest.x > innerWidth || guest.y < 0;
          if (!isOff && button.style.opacity > 0.1) found.add(`the ${kind} vanishes in plain sight`);
        }
        return [...found];
      }, canFly);
      assert.deepEqual(problems, []);
      await page.done();
    });

  it('have more room the more trees there are, but nobody makes you plant any', async () => {
    const rooms = [
      [1, 2, 2],
      [2, 3, 3],
      [5, 4, 4],
      [10, 5, 4],
      [25, 6, 4],
      [500, 6, 4],
    ];
    const visits = [
      [1280, 800, 1],
      [390, 844, 2],
    ].map(async ([width, height, column]) => {
      const page = await visit({ groves: [{ years: 0.1 }], now: MORNING, width, height });
      for (const row of rooms) {
        const [trees, room] = [row[0], row[column]];
        await page.evaluate((trees) => (thicket.groves[0].trees = trees), trees);
        await everybody(page);
        await step(page, 2);
        assert.equal((await peek(page)).here.length, room, `${trees} trees at ${width}`);
        await page.click('#guests');
        const line = await page.textContent('#room');
        const most = rooms.every((other) => other[column] <= room);
        if (most)
          assert.match(line, /^There’s room for \w+ visitors at a time\. Any more and it’s an airport\.$/);
        else
          assert.match(
            line,
            /ha(s|ve) room for \w+ visitors, so the .+ and \w+ others are still circling\. \w+ trees have room for \w+\.$/,
          );
        assert.equal(await page.isVisible('#make-room'), !most);
        if (trees == 1) {
          assert.match(line, /^One tree has room for two visitors, .* Two trees have room for three\.$/);
          await page.click('#make-room');
          assert.equal((await peek(page)).card, 'Return the thicket');
          assert.match(await page.textContent('#sooner'), /There’d be room for four visitors at a time\.$/);
        }
        await page.keyboard.press('Escape');
      }
      await page.done();
    });
    await Promise.all(visits);
  });

  it('say what they think, and then what they think of your trees', async () => {
    const guests = { crow: 0, pigeon: 2 };
    const page = await visit({ groves: [{ years: 0.1 }], guests, now: MORNING });
    assert.equal((await peek(page)).thought, null, 'they’ve said hello before');
    await tap(page, 'crow');
    assert.deepEqual((await peek(page)).thought, [
      'Your flights are measured as I fly.',
      'I’ve never flown straight in my life.',
    ]);
    await tap(page, 'crow');
    assert.deepEqual((await peek(page)).thought, [
      'One tree isn’t a thicket.',
      'It’s a stick with ambition.',
      'Plant more',
    ]);
    await page.keyboard.press('Escape');
    assert.equal((await peek(page)).thought, null, 'not now, crow');
    await tap(page, 'pigeon');
    assert.equal((await peek(page)).thought[0], 'I’d sit in the tree.', 'the pigeon was here before');
    await page.click('#thought button');
    let now = await peek(page);
    assert.deepEqual([now.card, now.thought], ['Return the thicket', null]);

    // it says so when you do
    await page.fill('#how-many', '9');
    await page.click('#already');
    await page.click('#watch');
    await page.waitForFunction(() => thicket.groves.length == 2, null, { polling: 50 });
    const said = [];
    let hops = 0;
    for (let i = 0; i < 40; i++) {
      await step(page, 0.25);
      const { thought } = await peek(page);
      if (thought) said.push(thought.join(' '));
      hops = Math.max(hops, await page.evaluate(() => yard.here.filter(({ hops }) => hops).length));
    }
    assert.equal(said[0], 'That’s more like it.');
    assert.equal(hops, 2, 'and everybody hops');

    // they've got a tip as well, once everybody who likes what's out has been
    await page.evaluate((kinds) => {
      for (const kind of kinds) thicket.book.guests[kind] ??= Date.now() - DAY;
    }, fans('seeds'));
    await tap(page, 'pigeon');
    now = await peek(page);
    assert.deepEqual(now.thought, ['Seeds again?', 'Try fruit. You’ll meet people.', 'Change the menu']);
    await page.click('#thought button');
    assert.equal((await peek(page)).card, 'Arrivals');
    await page.done();
  });

  it('have an opinion about flights', async () => {
    const page = await visit({ groves: [{ years: 0.1 }], now: MORNING });
    const fly = async (city) => {
      const before = await page.evaluate(() => thicket.tab.length);
      await page.click('#fly');
      await pick(page, 'tab-to', city);
      await page.click('#put-on');
      await page.waitForFunction((n) => thicket.tab.length > n, before, { polling: 50 });
      await step(page, 1);
      assert.equal((await peek(page)).thought, null, 'not while the card is open');
      await page.keyboard.press('Escape');
      await page.mouse.move(5, 5); // or it waits until you've read it
      await step(page, 1);
      return (await peek(page)).thought;
    };
    assert.deepEqual(await fly('Calgary'), ['You know some of us', 'do that for free.', 'Plant more']);
    await settle(page);
    assert.deepEqual(await fly('Reykjavik'), ['Another one?', 'We’ll need a bigger thicket.', 'Plant more']);
    await settle(page);
    await page.evaluate(() => (thicket.trip.oneWay = true));
    assert.deepEqual(await fly('Lima'), ['One way?', 'Was it something we said?', 'Plant more']);
    await settle(page);
    assert.deepEqual((await fly('Cusco'))[0], 'Another one?', 'the joke is over');
    await settle(page);
    const now = await peek(page);
    assert.deepEqual([now.thought, now.card], [null, undefined], 'and leave it at that');
    await page.done();
  });

  it('are on a list, with where they came from, and only an outline until they’ve been', async () => {
    const guests = { cat: 1, tern: 3, pigeon: 2 };
    const page = await visit({ groves: [{ years: 0.1 }], guests: { ...guests, crow: 0 }, now: MORNING });
    await page.click('#guests');
    assert.equal(await page.textContent('#met'), '4 of 25 so far, and not one litre of fuel.');
    const rows = await page.$$eval('#been li', (rows) => rows.map((row) => row.innerText.split(/\s*\n\s*/)));
    assert.deepEqual(rows, [
      ['Crow', 'Never once straight', 'the long way', '0 kg'],
      ['Cat', 'Lives next door', '1 fence', '0 kg'],
      ['Pigeon', 'Took the Tube', '5 stops', '0 kg'],
      ['Arctic tern', 'Antarctica and back', '96,000 km', '0 kg'],
    ]);
    const links = await page.$$eval('#been a', (all) => all.map((a) => [a.protocol, a.target, a.rel]));
    assert.deepEqual(links, Array(3).fill(['https:', '_blank', 'noopener']));
    const hints = await page.$$eval('#to-come li', (rows) =>
      rows.map((row) => [row.innerText.trim(), row.querySelectorAll('svg').length]),
    );
    assert.deepEqual(hints, [
      ['Two who like seeds', 2],
      ['Somebody who likes fruit', 1],
      ['Four who come for the water', 4],
      ['Three who come when there’s nothing out', 3],
      ['Two who like flowers, so water the trees', 2],
      ['Somebody who comes and goes', 1],
      ['Five who wait until dark', 5],
      ['Three who would rather you went away for a week', 3],
    ]);
    const card = await page.innerText('#arrivals');
    const strangers = await page.evaluate(() =>
      VISITORS.filter(({ kind }) => !thicket.book.guests[kind]).map(({ name }) => name),
    );
    assert.equal(strangers.length, 21);
    for (const name of strangers) assert.ok(!card.includes(name), `${name} is still a surprise`);
    assert.match(card, /The visits are made up/);

    await page.keyboard.press('Escape');
    await everybody(page);
    await page.click('#guests');
    assert.equal(await page.textContent('#met'), 'All 25 of them, and not one litre of fuel.');
    assert.equal(await page.$$eval('#to-come li', (rows) => rows.length), 0);
    assert.equal(await page.textContent('#menu-news'), '', 'no use trying something else');
    await page.done();
  });

  it('come out at night, when the sun is down', async () => {
    // everybody who'd come for what's here has been, except for the ones who wait until dark
    const regulars = fans('seeds', 'anything').map((kind, i) => [kind, i + 1]);
    const guests = { owl: 9, toad: 8, ...Object.fromEntries(regulars) };
    const evening = Date.parse('2027-03-01T17:36:00Z'); // a last bit of sun
    const page = await visit({ groves: [{ trees: 5 }], guests, now: evening });
    const scheme = () => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme);
    await settle(page);
    let now = await peek(page);
    assert.equal(now.dark, false);
    assert.equal(await scheme(), 'light');
    assert.ok(!now.here.includes('owl') && !now.here.includes('toad'));
    const before = now.been;
    assert.equal(before.length, Object.keys(guests).length);

    await wait(page, 0.2);
    await settle(page);
    now = await peek(page);
    assert.equal(now.dark, true);
    assert.equal(await scheme(), 'dark', 'the words are light now');
    const [fresh, ...others] = now.been.filter((kind) => !before.includes(kind));
    assert.deepEqual(others, []);
    assert.ok(fans('dark').includes(fresh), `${fresh} waited for this`);

    await page.click('#back');
    await step(page, 0.1);
    assert.equal((await peek(page)).dark, true, 'it’s just as dark on the other page');
    assert.equal(await scheme(), 'dark');
    await page.click('#mine');
    await arrive(page);
    await step(page, 3);
    assert.equal((await peek(page)).dark, true);

    await wait(page, 13.1);
    await settle(page);
    now = await peek(page);
    assert.equal(now.dark, false, 'it’s five to seven');
    assert.equal(await scheme(), 'light');
    const nocturnal = fans('dark');
    assert.deepEqual(now.here.filter((kind) => nocturnal.includes(kind)), []); // prettier-ignore
    await page.done();
  });

  it('have a new day every day in the far north, even if the sun never sets', async () => {
    const guests = Object.fromEntries(
      VISITORS.filter(({ likes }) => likes != 'dark').map(({ kind }) => [kind, 9]),
    );
    const page = await visit({
      groves: [{ trees: 9 }],
      guests,
      now: Date.parse('2027-06-20T10:00Z'),
      timezoneId: 'Arctic/Longyearbyen',
    });
    await settle(page);
    assert.equal((await peek(page)).dark, false);
    await page.click('#bowl');
    assert.equal(
      await page.textContent('#menu-news'),
      'Somebody new should turn up once the nights are back.',
    );
    await page.keyboard.press('Escape');
    const slots = await page.evaluate((HOUR) => {
      const slots = [];
      for (let i = 0; i < 48; i++) slots.push(slotOf(rightNow() + i * HOUR));
      return slots;
    }, HOUR);
    assert.equal(new Set(slots).size, 3, 'it starts at midnight by the sun');
    assert.ok(slots.every((slot) => slot.startsWith('day')));
    await page.done();
  });

  it('answer to a finger on a phone, and don’t go on forever', async () => {
    const page = await visit({
      groves: [{ years: 0.1 }],
      guests: { crow: 0, pigeon: 1 },
      now: MORNING,
      width: 390,
      height: 844,
      isMobile: true,
      hasTouch: true,
    });
    const talker = async () => (await peek(page)).talker;
    await page.tap('#visitors [aria-label="Pigeon"]');
    assert.equal(await talker(), 'pigeon');
    await step(page, 10);
    assert.equal(await talker(), undefined, 'it’s gone without another tap');
    await page.tap('#visitors [aria-label="Crow"]');
    await step(page, 0.5);
    assert.equal(await talker(), 'crow');
    await page.tap('#thought p');
    assert.equal(await talker(), undefined, 'a tap gets rid of it too');
    await page.tap('#visitors [aria-label="Crow"]');
    await page.tap('#thought button');
    assert.equal((await peek(page)).card, 'Return the thicket');
    await page.done();
  });

  it('keep still for people who ask for that, and can be reached with a keyboard', async () => {
    const guests = { swift: 0, monarch: 2, pigeon: 1 };
    const groves = [{ trees: 2, waterings: 1 }];
    const page = await visit({ groves, guests, now: MORNING, reducedMotion: 'reduce' });
    const looks = () => page.evaluate(() => yard.here.map(({ button }) => button.outerHTML));
    const before = await looks();
    assert.equal(before.length, 3);
    await page.evaluate(() => (yard.stir = 0));
    await step(page, 5);
    assert.deepEqual(await looks(), before, 'nobody moves a feather, or goes anywhere');
    assert.equal(await page.evaluate(() => yard.dots.length), 0);

    await page.focus('#sun');
    const reached = [];
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab');
      reached.push(
        await page.evaluate(
          () => document.activeElement.getAttribute('aria-label') ?? document.activeElement.id,
        ),
      );
    }
    for (const name of ['Pigeon', 'Swift', 'Monarch', 'A bowl of seeds', 'guests'])
      assert.ok(reached.includes(name), `the Tab key never gets to ${name}`);
    await page.focus('#visitors [aria-label="Swift"]');
    await page.keyboard.press('Enter');
    assert.equal((await peek(page)).talker, 'swift');
    await page.focus('#visitors [aria-label="Pigeon"]');
    await page.keyboard.press('Enter');
    await page.focus('#thought button');
    await step(page, 60);
    assert.equal((await peek(page)).talker, 'pigeon', 'it waits while you’re on the button');
    await page.keyboard.press('Enter');
    assert.equal((await peek(page)).card, 'Return the thicket');
    await page.keyboard.press('Escape');
    await page.focus('#guests');
    await page.keyboard.press('Enter');
    await page.focus('#menu');
    await page.keyboard.press('Escape');
    assert.equal((await peek(page)).card, undefined);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'guests');
    await page.done();
  });

  for (const [width, height] of [
    [1440, 900],
    [820, 1180],
    [390, 844],
    [375, 667],
    [360, 640],
    [320, 568],
    [844, 390],
  ])
    it(`fit on a screen of ${width} by ${height}`, async () => {
      const page = await visit({
        groves: [{ years: 0.1, trees: 500, name: 'Wwwwwwwwwww' }],
        now: MORNING,
        width,
        height,
      });
      const problems = await page.evaluate(() => {
        const found = new Set();
        const box = (one) => one.getBoundingClientRect();
        const wait = (seconds) => {
          for (let t = 0; t < seconds; t += 1 / 20) tick(1 / 20);
        };
        const outside = ({ left, right, top, bottom }) =>
          left < -1 || top < -1 || right > innerWidth + 1 || bottom > view.ground + view.dip + 12;
        const words = () => {
          const range = document.createRange();
          range.selectNodeContents($('head'));
          return box(range).bottom;
        };
        const meet = (kinds, night) => {
          isNight = () => night;
          thicket.book.guests = Object.fromEntries(kinds.map((kind, i) => [kind, rightNow() - i * DAY]));
          closeYard();
          openYard();
          Object.assign(yard, { slot: slotOf(rightNow()), stir: Infinity, wait: Infinity });
          setLight();
          wait(1);
          for (let i = 0; i < 16 && yard.here.some(({ trip }) => trip < 1); i++) wait(1);
          fillCompany();
        };

        // every one of them on its own, with everything it says
        for (const { kind, likes, sits, weather } of VISITORS) {
          meet([kind], likes == 'dark');
          const [guest] = yard.here;
          if (!guest) {
            found.add(
              `no place for the ${kind} ${JSON.stringify([yard.shown, thicket.settled, thicket.look, chosenGrove().risen, yard.slot, slotOf(rightNow()), thicket.book.guests, lookAround()])}`,
            );
            continue;
          }
          // whoever is always on the move has to stay in view
          if (FLOATING.includes(sits))
            for (let i = 0; i < 80; i++) {
              wait(0.25);
              const { top, left, right, bottom } = box(guest.button);
              if (left < -1 || right > innerWidth + 1 || top < words() - 1 || bottom > view.ground + 1)
                found.add(`the ${kind} wanders off: ${[left, top, right, bottom].map(Math.round)}`);
            }
          guest.remarks = 0;
          const more = Object.values(weather).map((text) => ({ text }));
          for (const line of [null, null, null, ...more]) {
            think(guest, line);
            wait(0.6);
            const bubble = box($('thought'));
            const said = $('thought').innerText;
            if (outside(bubble)) found.add(`off the page, the ${kind}: ${said}`);
            if (bubble.top < words()) found.add(`over the title, the ${kind}: ${said}`);
            const it = box(guest.button);
            const tag = box($('tag'));
            const isOverIt = bubble.right > tag.left && bubble.left < tag.right && bubble.bottom > tag.top;
            if (innerWidth > 1200 && GROUND.includes(guest.spot) && isOverIt)
              found.add(`over the sign, the ${kind}: ${said}`);
            if (Math.min(bubble.bottom, it.bottom) - Math.max(bubble.top, it.top) > 1)
              found.add(`the ${kind} is behind its own words: ${said}`);
            if (outside(it)) found.add(`the ${kind} sticks out`);
          }
        }

        // and all sorts of crowds
        for (let i = 0; i < 40; i++) {
          const night = i % 2 == 1;
          const some = VISITORS.filter(({ likes }) => night || likes != 'dark');
          meet(shuffled(some, `${i}`).map(({ kind }) => kind), night); // prettier-ignore
          if (yard.here.length < mostHere() - 1) found.add(`only ${yard.here.length} fit in crowd ${i}`);
          const standing = yard.here.filter(({ who }) => !FLOATING.includes(who.sits));
          const { left, right } = box($('you').querySelector('svg') ?? $('you'));
          standing.forEach((a, j) => {
            const one = box(a.button);
            if (outside(one)) found.add(`the ${a.who.kind} sticks out of crowd ${i}`);
            for (const b of standing.slice(j + 1)) {
              const other = box(b.button);
              const across = Math.min(one.right, other.right) - Math.max(one.left, other.left);
              const down = Math.min(one.bottom, other.bottom) - Math.max(one.top, other.top);
              const most = 0.3 * Math.min(one.width, other.width);
              if (across > most && down > 0.3 * Math.min(one.height, other.height))
                found.add(`the ${a.who.kind} is in the way of the ${b.who.kind}`);
            }
          });
        }
        return [...found];
      });
      assert.deepEqual(problems, []);

      await page.click('#guests');
      const card = await page.$eval('#arrivals', (card) => ({
        ...card.getBoundingClientRect().toJSON(),
        sideways: [card, ...card.querySelectorAll('*')]
          .filter((one) => !one.closest('svg') && one.scrollWidth > one.clientWidth + 1 && one.clientWidth)
          .map((one) => one.outerHTML.slice(0, 60)),
      }));
      assert.ok(card.left >= 0 && card.right <= width && card.top >= 0 && card.bottom <= height);
      assert.deepEqual(card.sideways, []);
      await page.done();
    });
});
