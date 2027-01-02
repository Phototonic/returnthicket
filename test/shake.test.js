'use strict';

// Shakes the tree until everything has fallen out of it.

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { open, step } = require('./browser.js');
const { serve } = require('./local.js');
const { arrive, visit } = require('./visit.js');

const NOON = Date.parse('2027-06-20T12:00Z');
const three = (years) => [{ years, trees: 3, name: 'Wilbur' }];

// With nobody around to interrupt.
async function stand({ years = 9, ...rest } = {}) {
  const page = await visit({ groves: three(years), now: NOON, ...rest });
  await page.evaluate(() => Object.assign(yard, { stir: Infinity, wait: Infinity }));
  await step(page, 2);
  return page;
}

// The middle of the crown, on the page.
const crown = (page) =>
  page.evaluate(() => {
    const grove = chosenGrove();
    const x = trunkOf(grove);
    const r = stage.getBoundingClientRect();
    return [r.left + x, r.top + groundY(x) - grove.tall * zoom() * 0.6];
  });

const fallen = (page) => page.evaluate(() => shaking.things.map(({ what }) => what.kind));

describe('what falls out of the tree', () => {
  it('has a drawing that fits, a way to fall and a few words for everything', async () => {
    const page = await stand();
    const wrong = await page.evaluate(() => {
      const wrong = [];
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      document.body.append(svg);
      const all = [...JUNK.filter(({ kind }) => kind != 'crop'), ...Object.values(CROPS)];
      for (const { name, line, art, size, falls = 'drop', cm } of all) {
        if (!name || !line) wrong.push(`${name}: no words`);
        if (name.length > 32 || Math.max(...line.split('\n').map((part) => part.length)) > 44)
          wrong.push(`${name}: too long`);
        if (!FALLS[falls]) wrong.push(`${name}: falls like ${falls}`);
        svg.innerHTML = sketch(art);
        if (/NaN|undefined/.test(svg.innerHTML)) wrong.push(`${name}: a shape or a colour that isn't there`);
        const box = svg.getBBox();
        const isIn =
          box.x >= -size[0] / 2 - 2 && box.x + box.width <= size[0] / 2 + 2 && -box.y <= size[1] + 2;
        if (!isIn || !box.width)
          wrong.push(`${name}: ${[box.x, box.y, box.width, box.height].map(Math.round)} in ${size}`);
        if (cm != undefined && !(cm > 0)) wrong.push(`${name}: how big?`);
      }
      const kinds = JUNK.map(({ kind }) => kind);
      if (new Set(kinds).size < kinds.length) wrong.push('the same kind twice');
      return wrong;
    });
    assert.deepEqual(wrong, []);
    await page.done();
  });

  it('is as much as docs/how-it-works.md says', async () => {
    const text = fs.readFileSync(path.join(__dirname, '..', 'docs', 'how-it-works.md'), 'utf8');
    const [, count] = text.match(/There are (\d+) things up there/);
    const page = await stand();
    assert.equal(await page.evaluate(() => JUNK.length), +count);
    await page.done();
  });

  it('knows which tree grows what', async () => {
    const page = await stand();
    const strays = await page.evaluate(() =>
      Object.entries(CROP_OF).flatMap(([kind, trees]) => [
        ...(CROPS[kind] ? [] : [kind]),
        ...trees.split(' ').filter((name) => !LOOKS[name]),
      ]),
    );
    assert.deepEqual(strays, []);
    await page.done();
  });

  for (const [what, years, width, height] of [
    ['a seedling on a phone', 0.01, 390, 760],
    ['a big tree on a computer', 30, 1280, 800],
  ])
    it(`all gets down from ${what}, says what it is and clears off`, async () => {
      const page = await stand({ years, width, height });
      const wrong = await page.evaluate(() => {
        const wrong = [];
        for (const kind of JUNK) {
          clearPile();
          let said = false;
          letGo(kind);
          const { things } = shaking;
          for (let t = 0; t < 60 && shaking.things.length; t += 1 / 20) {
            tickShaking(1 / 20);
            said ||= shaking.told?.thing.what.kind == kind.kind;
            for (const { x, y, clear } of shaking.things) {
              if (![x, y, clear].every(Number.isFinite)) return [`${kind.kind}: lost at ${[x, y, clear]}`];
              if (y > view.ground + 60) wrong.push(`${kind.kind}: under the ground`);
            }
            for (const thing of things)
              if (thing.lying && !thing.leaving && (thing.x < 0 || thing.x > view.width))
                wrong.push(`${kind.kind}: lies next to the page`);
          }
          if (!said) wrong.push(`${kind.kind}: never said anything`);
          if (shaking.things.length) wrong.push(`${kind.kind}: still there`);
        }
        return [...new Set(wrong)];
      });
      assert.deepEqual(wrong, []);
      assert.equal(await page.evaluate(() => document.querySelectorAll('#pile svg').length), 0);
      assert.equal(await page.evaluate(() => countFinds() == JUNK.length), true);
      await page.done();
    });
});

describe('shaking', () => {
  it('takes a tap on the tree, and the sign still has the details', async () => {
    const page = await stand();
    await page.mouse.click(...(await crown(page)));
    assert.deepEqual(await fallen(page), ['twig']); // that's always the first
    assert.equal(await page.isVisible('#order'), false);
    await step(page, 3);
    assert.match(await page.textContent('#find'), /^\s*A twig/);
    assert.match(await page.textContent('#live'), /^A twig\. /);
    assert.equal(await page.textContent('#finds'), '1 find');

    await page.evaluate(() => $('tag').click());
    assert.equal(await page.isVisible('#care'), true);
    await page.click('#shake-them');
    assert.equal(await page.isVisible('#order'), false);
    assert.deepEqual(await fallen(page), ['twig', 'crop']);
    await page.done();
  });

  it('makes the tree sway and then stand still again', async () => {
    const page = await stand();
    await page.evaluate(() => shake());
    const most = await page.evaluate(() => {
      let most = 0;
      for (let i = 0; i < 20; i++) {
        tick(1 / 60);
        most = Math.max(most, Math.abs(jolt()));
      }
      return most;
    });
    assert.ok(most > 0.02, `${most}`);
    await step(page, 4);
    assert.ok(Math.abs(await page.evaluate(() => jolt())) < 0.0001);
    await page.done();
  });

  it('works by wagging it as well, and dragging still goes along your trees', async () => {
    const groves = [...three(9), { years: 8, trees: 2 }];
    const page = await visit({ groves, now: NOON });
    await page.evaluate(() => Object.assign(yard, { stir: Infinity, wait: Infinity }));
    await step(page, 2);
    const first = await page.evaluate(() => thicket.chosen);
    const [x, y] = await crown(page);
    await page.mouse.move(x, y);
    await page.mouse.down();
    // these come from the page itself, as it only counts when it's quick, and not every computer is
    await page.evaluate(
      ([x, y]) => {
        for (const by of [20, 40, 10, -20, 10, 40, 10, -20, 0]) {
          const where = { clientX: x + by, clientY: y, pointerId: 1, bubbles: true };
          document.elementFromPoint(x, y).dispatchEvent(new PointerEvent('pointermove', where));
        }
      },
      [x, y],
    );
    await page.mouse.up();
    assert.equal(new Set(await fallen(page)).size, 1); // some come in a crowd
    await step(page, 2);
    assert.equal(await page.evaluate(() => thicket.chosen), first);

    const way = first ? 1 : -1;
    await page.evaluate(() => clearPile());
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (const by of [40, 120, 240, 360]) await page.mouse.move(x + way * by, y);
    await page.mouse.up();
    await step(page, 2);
    assert.deepEqual(await fallen(page), []);
    assert.notEqual(await page.evaluate(() => thicket.chosen), first);
    await page.done();
  });

  it('doesn’t bury the page when somebody keeps at it', async () => {
    const page = await stand();
    for (let i = 0; i < 25; i++) {
      await page.evaluate(() => shake());
      await step(page, 1);
    }
    const count = await page.evaluate(() => shaking.things.filter(({ isOneOf }) => !isOneOf).length);
    assert.ok(count <= 9, `${count}`);
    await page.evaluate(() => leaveThicket());
    assert.deepEqual(await fallen(page), []);
    await page.done();
  });

  it('gives away that you can do this, once', async () => {
    const page = await stand({ hints: true });
    await step(page, 10);
    assert.match(await page.textContent('#find'), /Shake the tree/);
    await page.click('#find button');
    assert.equal((await fallen(page)).length >= 1, true);
    assert.equal(await page.isVisible('#order'), false);
    await page.evaluate(() => clearPile());
    await step(page, 40);
    assert.deepEqual(await fallen(page), []);
    await page.done();
  });

  it('only puts things down for people who don’t want movement', async () => {
    const page = await stand({ reducedMotion: 'reduce' });
    await page.evaluate(() => shake());
    const now = await page.evaluate(() => [
      shaking.things.map(({ lying }) => lying),
      shaking.bits.length,
      jolt(),
    ]);
    assert.deepEqual(now, [[true], 0, 0]);
    assert.match(await page.textContent('#find'), /A twig/);
    await page.done();
  });
});

describe('lost property', () => {
  it('has everything you’ve found', async () => {
    const page = await stand();
    await page.evaluate(() => ['twig', 'crop', 'toast'].forEach((kind) => keepFound(kind)));
    await page.evaluate(() => fillCompany());
    await page.click('#finds');
    const { length } = await page.$$('#shelf button');
    assert.equal(length, 3);
    assert.match(await page.textContent('#handed-in'), /^3 of \d+ so far/);
    await page.click('#shelf [data-kind=toast]');
    assert.match(await page.textContent('#item'), /^Toast/);
    assert.equal(await page.getAttribute('#shelf [data-kind=toast]', 'aria-pressed'), 'true');
    await page.click('#shake-it');
    assert.equal(await page.isVisible('#lost'), false);
    assert.equal(new Set(await fallen(page)).size, 1); // some come in a crowd
    await page.done();
  });

  it('is the same on every device', async () => {
    const server = await serve();
    const device = async (path = '') => {
      const page = await open({
        where: `${server.address}${path}#thicket`,
        prepare: () => {
          if (recorded()) return;
          localStorage.setItem('return-thicket-email', 'finder@example.com');
          // what this browser had found before the server kept that
          if (location.search)
            localStorage.setItem('return-thicket-junk', '{"twig":1798800000000,"unicorn":5}');
          function recorded() {
            return localStorage.getItem('return-thicket-email');
          }
        },
      });
      await arrive(page);
      return page;
    };
    const names = (page) => page.evaluate(() => Object.keys(thicket.book.finds).sort());
    const isSaved = (page) =>
      page.waitForFunction(() => !isSending && !recallText(FOUND) && countFinds(), null, { polling: 50 });
    const plant = (page) =>
      page.evaluate(async () => {
        const drawing = { strokes: DOODLES[0], floor: 0 };
        fillThicket(await store.plant(thicket.email, newId(), drawing, 3));
      });

    const laptop = await device('?old');
    assert.deepEqual(await names(laptop), [], 'nothing falls out of no tree');
    await plant(laptop);
    await isSaved(laptop);
    await laptop.evaluate(() => ['crop', 'toast', 'twig'].forEach((kind) => keepFound(kind)));
    await isSaved(laptop);
    assert.deepEqual(await names(laptop), ['crop', 'toast', 'twig']);

    const phone = await device();
    assert.deepEqual(await names(phone), ['crop', 'toast', 'twig']);
    assert.equal(await phone.textContent('#finds'), '3 finds');
    assert.equal(await phone.evaluate(() => thicket.book.finds.twig), 1798800000000);
    await phone.click('#finds');
    assert.equal((await phone.$$('#shelf button')).length, 3);
    assert.match(await phone.textContent('#lost'), /the same on all your devices/);

    // what doesn't get through goes along later
    const findOffline = (page, kind) =>
      page.evaluate((kind) => {
        const { find } = store;
        store.find = () => Promise.reject(new Trouble('That didn’t get through.'));
        keepFound(kind);
        store.find = find;
      }, kind);
    await findOffline(phone, 'piano');
    await phone.waitForFunction(() => !isSending, null, { polling: 50 });
    assert.deepEqual(await phone.evaluate(() => Object.keys(readUnsent())), ['piano']);
    await phone.reload();
    await arrive(phone);
    await isSaved(phone);
    await phone.done();
    await laptop.reload();
    await arrive(laptop);
    assert.deepEqual(await names(laptop), ['crop', 'piano', 'toast', 'twig']);

    // the next one to log in here starts with nothing, and so does whoever deletes everything
    await findOffline(laptop, await laptop.evaluate(() => JUNK.at(-1).kind));
    await laptop.evaluate(() => logOut());
    assert.deepEqual(await names(laptop), []);
    await laptop.evaluate(() => logIn('partner@example.com'));
    await plant(laptop);
    assert.deepEqual(await names(laptop), []);
    await laptop.evaluate(async () => {
      logIn('finder@example.com');
      fillThicket(await store.open(thicket.email));
      openDoor('account');
    });
    assert.equal(await laptop.evaluate(() => countFinds()), 4);
    await laptop.click('#burn');
    await laptop.click('#burn');
    await laptop.waitForFunction(() => !thicket.groves.length, null, { polling: 50 });
    assert.deepEqual(await names(laptop), []);
    await laptop.done();
    server.close();
  });

  it('copes with rubbish in there', async () => {
    const page = await stand();
    for (const text of ['nonsense', 'null', '[1,2]', '{"toast":"soon","unicorn":5}']) {
      const left = await page.evaluate((text) => (keepText(FOUND, text), readUnsent()), text);
      assert.deepEqual(left, {});
    }
    await page.done();
  });
});
