'use strict';

// Which tree everybody gets, and whether it looks like something. Partly in a real browser, see browser.js.

const { describe, it, test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { AT_ONCE, doodle, draw, look, open, step } = require('./browser.js');
const { visit } = require('./visit.js');

const read = (name) => fs.readFileSync(path.join(__dirname, '..', 'public', 'js', `${name}.js`), 'utf8');
const files = ['zones', 'data', 'tree', 'natives'].map(read).join('\n');
const page = new Function(
  'HERE',
  'location',
  'STREAM',
  `${files}
  return { DOODLES, LEAF, LOOKS, NATIVE, NATIVES, SILHOUETTES, ZONES, growShape, nativeOf, withA };`,
)([0, 0], { search: '' }, false);

const flat = () => 0;
const whole = (name) => {
  const { like, ...own } = page.LOOKS[name];
  return like ? { ...whole(like), ...own } : own;
};
const places = page.NATIVES.flatMap(([, , , where]) => where.split(' '));

test('every country has a tree, and only one', () => {
  const zones = Object.entries(page.ZONES);
  for (const [zone, [, , code]] of zones) assert.match(code, /^[A-Z]{2}(-[A-Z0-9]{1,3})?$/, zone);
  assert.deepEqual([...new Set(places)], places, 'nobody has two');

  // Antarctica, the islands around it, Svalbard, and a few reefs and runways in the Pacific
  const none = ['AQ', 'FK', 'GS', 'SJ', 'TF', 'UM'];
  const codes = new Set(zones.map(([, [, , code]]) => code));
  assert.deepEqual([...codes].filter((code) => !places.includes(code)).sort(), none);
  for (const code of none) assert.deepEqual(page.nativeOf(code), { name: 'tree', latin: '', look: 'usual' });

  // Kosovo goes by the clock of Belgrade
  assert.deepEqual(
    places.filter((code) => !codes.has(code)),
    ['XK'],
  );
});

test('gives you the one that belongs to your clock', () => {
  for (const [zone, name] of [
    ['Australia/Sydney', 'river red gum'],
    ['Australia/Hobart', 'Tasmanian blue gum'],
    ['America/Toronto', 'sugar maple'],
    ['America/Vancouver', 'bigleaf maple'],
    ['America/New_York', 'white oak'],
    ['US/Pacific', 'coast redwood'], // some browsers still use the old names
    ['Pacific/Honolulu', 'ʻōhiʻa lehua'],
    ['Europe/London', 'English oak'],
    ['Asia/Calcutta', 'banyan'],
    ['Pacific/Auckland', 'pōhutukawa'],
    ['Africa/Nairobi', 'umbrella thorn'],
    // the country's own doesn't grow there, or it does and shouldn't
    ['America/Guayaquil', 'quina tree'],
    ['Pacific/Galapagos', 'giant daisy tree'],
    ['America/Sao_Paulo', 'brazilwood'],
    ['America/Manaus', 'Brazil nut tree'],
  ])
    assert.equal(page.nativeOf(page.ZONES[zone][2]).name, name, zone);

  assert.equal(page.nativeOf('ca-bc').name, 'bigleaf maple', 'small letters are fine');
  assert.equal(page.nativeOf('US-TX').name, 'white oak', 'a part without a tree gets the country’s');
  for (const nonsense of ['', 'ZZ', 'usual', '-', ' ', 'CA ', undefined, null, '__proto__'])
    assert.equal(page.nativeOf(nonsense).look, 'usual', `“${nonsense}”`);
  assert.equal(page.NATIVE.look, 'usual', 'a clock that isn’t set to a place');
});

test('calls them by a proper name', () => {
  for (const [name, latin, , where] of page.NATIVES) {
    assert.match(latin, /^[A-Z][a-z]+ [a-z-]+( var\. [a-z]+)?$/, name);
    assert.ok(name.length <= 22, `${name} is too long for the page`);
    assert.ok(where, name);
  }
  for (const words of [
    'an oak',
    'an argan tree',
    'an umbrella pine',
    'an ʻōhiʻa lehua',
    'an okoumé',
    'an umuvumu',
  ])
    assert.equal(page.withA(words.slice(3)), words);
  for (const words of ['a beech', 'a pōhutukawa', 'a river red gum', 'a tree', 'a yellowwood'])
    assert.equal(page.withA(words.slice(2)), words);
});

test('knows what all of them look like', () => {
  const used = new Set(['usual', ...page.NATIVES.map(([, , look]) => look)]);
  for (const name of used) assert.ok(page.LOOKS[name], name);
  assert.deepEqual(Object.keys(page.LOOKS).filter((name) => !used.has(name)), [], 'and none for nothing'); // prettier-ignore

  const isColour = (hex) => /^[0-9a-f]{6}$/.test(hex);
  const isList = (lists) => lists.length == 2 && lists.every((list) => list.split(' ').length == 5 && list.split(' ').every(isColour)); // prettier-ignore
  const known = [
    ...['shape', 'leaf', 'others', 'petals', 'tend', 'bark', 'twig', 'marks', 'stout', 'tight', 'moon'],
    ...['palm', 'evergreen', 'like', 'spring', 'summer', 'autumn', 'winter', 'always'],
  ];
  for (const [name, own] of Object.entries(page.LOOKS)) {
    for (const key of Object.keys(own)) assert.ok(known.includes(key), `${name} has a ${key}`);
    const look = whole(name);
    assert.ok(page.SILHOUETTES[look.shape], `${name} has no shape`);
    assert.ok(look.leaf[0] in page.LEAF && look.leaf.slice(1).every((x) => x > 0), `${name} has no leaves`);
    for (const season of ['spring', 'summer', 'autumn'])
      assert.ok(isList(look[season] ?? look.always), `${name} in ${season}`);
    if (look.evergreen) assert.ok(isList(look.winter ?? look.always), `${name} in winter`);
    if (look.bark) assert.ok(look.bark.split(' ').length == 2 && look.bark.split(' ').every(isColour), name);
    if (look.marks) assert.ok(isColour(look.marks[0]) && look.marks.length == 5, name);
  }
  const shapes = new Set([...used].map((name) => whole(name).shape));
  assert.deepEqual(Object.keys(page.SILHOUETTES).filter((shape) => !shapes.has(shape)), [], 'every shape is somebody’s'); // prettier-ignore
});

test('they’re all about as big, so everybody gets about the same first answer', () => {
  for (const [shape, drawing] of Object.entries(page.SILHOUETTES)) {
    const { height, kg } = page.growShape(drawing, flat);
    assert.ok(height > 12 && height < 17, `${shape} is ${height} m tall`);
    // enough for London to New York and back
    assert.ok(kg > 770 && kg < 2100, `${shape} soaks up ${kg} kg`);
  }
});

test('a palm does the same sums as any other tree', () => {
  const palms = Object.keys(page.LOOKS).filter((name) => whole(name).palm);
  assert.ok(palms.length > 5);
  const twig = [[[0, 0], [0.05, 0.6], [0, 1.1]]]; // prettier-ignore
  const two = [[[-5, 0], [-5.2, 6]], [[-7, 6], [-5, 9], [-3, 6]]]; // prettier-ignore
  for (const drawing of [...page.DOODLES, page.SILHOUETTES.palm, twig, two])
    for (const name of palms) {
      const usual = page.growShape(drawing, flat);
      const tree = page.growShape(drawing, flat, whole(name).palm);
      for (const key of ['height', 'crown', 'trunk', 'years', 'kg', 'x', 'y'])
        assert.equal(tree[key], usual[key], `${name}: ${key}`);
      for (const key of ['branches', 'back', 'front', 'spots'])
        assert.ok(tree[key].length && tree[key].every(Number.isFinite), `${name}: ${key}`);
    }
  assert.equal(page.growShape([[[0, -3], [0, -2]]], flat, whole('coconut').palm), null, 'nothing grows underground'); // prettier-ignore
});

describe('in the browser', { concurrency: AT_ONCE }, () => {
  const story = (page) =>
    page.evaluate(() => ({
      shape: Object.keys(SILHOUETTES).find((name) => SILHOUETTES[name] == state.strokes),
      sums: $('native').hidden ? '' : $('native').textContent,
      label: canvas.getAttribute('aria-label'),
    }));

  it('opens with the tree of the country your clock is in', async () => {
    for (const [timezoneId, own, words] of [
      ['Pacific/Apia', 'palm', 'a coconut palm (Cocos nucifera)'],
      ['America/Toronto', 'tall', 'a sugar maple (Acer saccharum)'],
      ['Europe/London', 'broad', 'an English oak (Quercus robur)'],
      ['UTC', 'round', ''],
    ]) {
      const isSlow = own == 'tall'; // once with the opening, where it draws itself first
      const page = await open({ timezoneId, tree: null, fades: isSlow });
      if (isSlow) assert.ok(await page.evaluate(() => state.hand.strokes == clothes.drawing));
      await step(page, 16);
      const { shape, sums, label } = await story(page);
      assert.equal(shape, own);
      if (words) {
        assert.ok(sums.startsWith(`Your tree is dressed up as ${words}, a well-known native`), sums);
        const name = words.split(' (')[0];
        assert.match(
          label,
          new RegExp(`^A landscape with your tree, ${name}, on a hill, 1\\d metres tall\\.`),
        );
      } else {
        assert.equal(sums, '');
        assert.match(label, /^A landscape with your tree on a hill/);
      }
      await page.click('#go'); // draw your own
      await draw(page, doodle);
      assert.equal((await look(page)).big, `Is that ${words ? words.split(' (')[0] : 'a tree'}?`);
      await page.done();
    }
  });

  it('shows the one from anywhere else if the address asks for it', async () => {
    const page = await open({ tree: 'jp' });
    await step(page, 12);
    assert.match((await story(page)).sums, /a mountain cherry \(Prunus jamasakura\)/);
    // it draws all the other doodles for you first, and then the shape it opened with
    const shapes = [];
    for (let i = 0; i < 7; i++) {
      await page.click('#go'); // draw another
      await page.click('#go'); // do it for me
      await page.click('#go'); // skip
      await step(page, 12);
      shapes.push((await story(page)).shape);
    }
    assert.deepEqual(shapes, [undefined, undefined, 'flat', undefined, undefined, 'broad', undefined]);
    await page.done();
  });

  it('has room for its name', async () => {
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [568, 320],
      [1280, 800],
    ]) {
      const page = await open({ width, height });
      const found = await page.evaluate(() => {
        state.mode = 'draw';
        const range = document.createRange();
        return NATIVES.filter(([name, latin]) => {
          Object.assign(NATIVE, { name, latin });
          tell();
          range.selectNodeContents($('big'));
          const { left, right } = range.getBoundingClientRect();
          return left < 8 || right > innerWidth - 8 || parseFloat(getComputedStyle($('big')).fontSize) < 15.9;
        }).map(([name]) => name);
      });
      assert.deepEqual(found, [], `${width} by ${height}`);
      await page.done();
    }
  });

  it('draws every one of them in every season, all the way to the edge', async () => {
    const page = await open({ width: 420, height: 420 });
    await step(page, 1);
    const found = await page.evaluate(() => {
      const problems = [];
      const side = 200;
      const pixels = new Uint8Array(side * side * 4);
      // how much of a small picture the tree takes up, how light it is, how wide its trunk, whether it's cut off
      // at the sides or the top, and how wide it is for its height
      const takeUp = (tree, growth) => {
        const { part } = drawSmall(gfx.small, [0, 0, side], tree, growth, moment().colours);
        const [wide, high] = [part[2], part[3]].map((share) => Math.round(share * gfx.small.side));
        gl.bindFramebuffer(gl.FRAMEBUFFER, gfx.small.frame);
        gl.readPixels(0, 0, side, side, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        const at = (x, y) => pixels[(y * side + x) * 4 + 3] > 40;
        let [all, cut, light, trunk] = [0, 0, 0, 0];
        for (let y = 0; y < high; y++)
          for (let x = 0; x < wide; x++)
            if (at(x, y)) {
              all++;
              light += pixels[(y * side + x) * 4 + 1];
              if (y == Math.round(high * 0.12)) trunk++;
              if (!x || x == wide - 1 || y == high - 1) cut++;
            }
        return { all, cut, light: light / all, trunk, wide: wide / high };
      };
      let ordinary; // trunk
      for (const name of ['usual', ...Object.keys(LOOKS)]) {
        clothe(name);
        const { evergreen, palm, stout } = lookOf(name);
        grow(clothes.drawing, true);
        const [leafy, light] = [[], []];
        for (let season = 0; season < 4; season++) {
          goToSeason(season, true);
          tick(0);
          render();
          const seen = takeUp(state.tree, 1);
          leafy.push(seen.all);
          light.push(seen.light);
          if (seen.cut) problems.push(`${name} is cut off in season ${season}, by ${seen.cut}`);
          ordinary ??= seen.trunk;
          if (stout && seen.trunk < ordinary * 1.2)
            problems.push(`${name} has a trunk of ${seen.trunk}, and others have ${ordinary}`);
        }
        const [spring, summer, autumn, winter] = leafy;
        if (Math.min(spring, summer, autumn) < 3000)
          problems.push(`${name} is hardly there: ${spring}, ${summer}, ${autumn}`);
        if (evergreen ? winter < summer * 0.97 : winter > summer * 0.8)
          problems.push(`${name} has ${winter} left in winter, of ${summer}`);
        // in summer it can be all white with flowers
        if (evergreen && light[3] < light[2] * 1.06) problems.push(`no snow on ${name}: ${light}`);
        goToSeason(1, true);
        tick(0);
        for (const growth of [0.003, 0.03, 0.12, 0.2, 0.3, 0.6]) {
          const { all, cut, wide } = takeUp(state.tree, growth);
          if (cut) problems.push(`${name} is cut off at ${growth}, by ${cut}`);
          if (palm && wide < 0.5) problems.push(`${name} is only a stick at ${growth}: ${wide}`);
          if (all < 400) problems.push(`${name} is hardly there at ${growth}: ${all}`);
        }
        isNight = () => true;
        setLight();
        render();
        const dark = takeUp(state.tree, 1).light;
        if (dark > light[1] * 0.8) problems.push(`${name} glows in the dark: ${dark} of ${light[1]}`);
        isNight = () => false;
        setLight();
        const error = gl.getError();
        if (error) problems.push(`${name}: graphics error ${error}`);
      }
      return problems;
    });
    assert.deepEqual(found, []);
    await page.done();
  });

  it('hangs the tag where there’s room for it, whatever the tree', async () => {
    for (const [width, height] of [
      [390, 844],
      [844, 390],
      [1280, 800],
    ]) {
      const page = await open({ width, height });
      const found = await page.evaluate(() => {
        const overlap = (a, b) =>
          a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        return Object.keys(LOOKS).flatMap((name) => {
          clothe(name);
          grow(clothes.drawing, true);
          for (let t = 0; t < 2; t += 1 / 20) tick(1 / 20);
          const [tag, you] = [$('tag'), $('you')].map((part) => part.getBoundingClientRect());
          const problems = [];
          if (tag.left < 0 || tag.right > innerWidth) problems.push('off the page');
          if (tag.bottom > groundY((tag.left + tag.right) / 2) - 5) problems.push('in the grass');
          if (tag.top < view.words) problems.push('on the sentence');
          if (innerHeight > 500 && overlap(tag, you)) problems.push('on the person');
          if (innerHeight > 500 && state.tag.stuck) problems.push('on a stick');
          return problems.length ? [`${name}: ${problems.join(', ')}`] : [];
        });
      });
      assert.deepEqual(found, [], `${width} by ${height}`);
      await page.done();
    }
  });

  it('plants a thicket of them', async () => {
    const page = await visit({ tree: 'WS', groves: [{ years: 9, trees: 4 }, { years: 30, trees: 2, doodle: 4 }] }); // prettier-ignore
    const grown = await page.evaluate(() => {
      // the trunk of a palm carries nothing but leaves: no wood further out than that apart from midribs
      const isPalm = ({ branches }) => branches.filter((x, i) => i % 11 == 10 && x < 1).length < 80;
      const drawn = [isPalm(state.tree), 1]; // what you had drawn before you went there
      return [drawn, ...thicket.groves.map(({ tree, trees }) => [isPalm(tree), trees])];
    });
    assert.deepEqual(grown, [[true, 1], [true, 4], [true, 2]]); // prettier-ignore
    await page.done();
  });
});
