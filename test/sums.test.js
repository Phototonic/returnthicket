'use strict';

// Checks the sums and the growing. No browser needed.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (...file) => fs.readFileSync(path.join(__dirname, '..', ...file), 'utf8');
const page = new Function(`${read('js', 'data.js')}\n${read('js', 'tree.js')}
  return { CITY, CO2_PER_PERSON, CO2_PER_KG, DOODLES, LATE, bounds, clamp, distance, flightPerKm,
    girthPerYear, growShape, lerp, seeded, trunkCm, weigh, woodKg };`)();

const flat = () => 0;
const near = (actual, expected, within) =>
  assert.ok(Math.abs(actual - expected) <= within, `${actual} should be within ${within} of ${expected}`);
const oval = (x, y, rx, ry, count = 60) =>
  Array.from({ length: count }, (_, i) => {
    const t = (i / (count - 1)) * 2 * Math.PI;
    return [x + rx * Math.cos(t), Math.max(0, y + ry * Math.sin(t))];
  });

// everything the page needs from a tree, with no missing or broken numbers
function assertHealthy(tree, what) {
  for (const key of ['height', 'crown', 'trunk', 'years', 'kg'])
    assert.ok(tree[key] > 0 && Number.isFinite(tree[key]), `${what}: ${key} is ${tree[key]}`);
  for (const key of ['branches', 'back', 'front', 'spots'])
    assert.ok(tree[key].every(Number.isFinite), `${what}: broken numbers in ${key}`);
  for (const key of ['x', 'y', 'left', 'right', 'top'])
    assert.ok(Number.isFinite(tree[key]), `${what}: ${key} is ${tree[key]}`);
  assert.ok(tree.branches.length > 0, `${what}: no branches`);
  assert.ok(tree.back.length + tree.front.length > 0, `${what}: no leaves`);
}

test('the equations give the numbers they should', () => {
  // worked out separately from the figures in the paper, for a tree 10 m tall and 10 m wide
  near(page.trunkCm(100), 23.15, 0.01);
  near(page.woodKg(100), 173.44, 0.05);
  near(page.CO2_PER_KG, 2.137, 0.001);
});

test('wide crowns grow faster than narrow ones, between 1.5 and 2.5 cm a year', () => {
  assert.equal(page.girthPerYear(10, 1), 1.5);
  assert.equal(page.girthPerYear(10, 5), 2);
  assert.equal(page.girthPerYear(10, 9), 2.5);
});

test('distances and flight rates', () => {
  near(page.distance('London', 'New York'), 5540, 30);
  near(page.distance('London', 'Sydney'), 17020, 60);
  assert.equal(page.distance('Paris', 'Paris'), 0);
  assert.equal(page.distance('Tokyo', 'Lima'), page.distance('Lima', 'Tokyo'));
  const km = page.distance('London', 'New York');
  near(2 * km * page.flightPerKm(km), 767, 1);
});

test('the bars in "How it works" match the sums', () => {
  const bars = [...read('index.html').matchAll(/--share: ([\d.]+)%"><\/i><b>(\d+)%<\/b>/g)];
  assert.equal(bars.length, 4);
  bars.forEach(([, drawn, written], i) => {
    const share = 100 * ((i + 1) / 4) ** page.LATE;
    near(+drawn, share, 0.3);
    near(+written, share, 0.5);
  });
});

test('the tables make sense', () => {
  for (const [name, [lat, lon]] of Object.entries(page.CITY))
    assert.ok(Math.abs(lat) < 72 && Math.abs(lon) <= 180, `${name}: ${lat}, ${lon}`);
  for (const [name, tonnes] of Object.entries(page.CO2_PER_PERSON))
    assert.ok(tonnes > 0 && tonnes < 60, `${name}: ${tonnes}`);
  for (const name of ['London', 'New York']) assert.ok(page.CITY[name], `${name} is missing`);
  for (const name of ['United Kingdom', 'World']) assert.ok(page.CO2_PER_PERSON[name], `${name} is missing`);
});

test('every ready-made doodle grows into a tree of about its own size', () => {
  page.DOODLES.forEach((doodle, i) => {
    const tree = page.growShape(doodle, flat);
    assertHealthy(tree, `doodle ${i}`);
    const [x0, , x1, y1] = page.bounds(doodle.flat());
    near(tree.height, y1, 1.5);
    assert.ok(tree.right - tree.left > (x1 - x0) * 0.7, `doodle ${i} came out too narrow`);
    assert.ok(tree.right - tree.left < (x1 - x0) * 1.5, `doodle ${i} came out too wide`);
  });
});

test('the same drawing always grows the same tree', () => {
  assert.deepEqual(page.growShape(page.DOODLES[0], flat), page.growShape(page.DOODLES[0], flat));
});

test('odd drawings still grow', () => {
  const odd = {
    'one line': [
      [
        [0, 0],
        [0, 6],
      ],
    ],
    'a tiny mark': [
      [
        [0, 0.1],
        [0.1, 0.3],
      ],
    ],
    'a flat line': [
      [
        [-5, 0.2],
        [5, 0.2],
      ],
    ],
    'a bush': [oval(0, 2, 2, 2)],
    'two blobs': [oval(-6, 6, 2, 2), oval(6, 12, 2, 2)],
    'something huge': [oval(0, 11, 20, 10.5)],
    'something floating': [oval(9, 12, 2, 2)],
    'a small shape high in the sky': [oval(3, 15, 0.5, 0.4)],
    'a short line high in the sky': [
      [
        [2, 12],
        [3, 12.4],
      ],
    ],
    'ground drawn as well': [
      [
        [-8, 0.1],
        [8, 0],
      ],
      ...page.DOODLES[1],
    ],
    'a dot next to a tree': [
      [
        [1, 1],
        [1, 1],
      ],
      ...page.DOODLES[1],
    ],
  };
  for (const what in odd) assertHealthy(page.growShape(odd[what], flat), what);
});

test('random scribbles still grow, on flat ground and on a slope', () => {
  const random = page.seeded(7);
  for (let i = 0; i < 150; i++) {
    const strokes = Array.from({ length: 1 + Math.floor(random() * 3) }, () => {
      let x = (random() - 0.5) * 20;
      let y = random() * 18;
      const size = 0.1 + random() * 2;
      return Array.from({ length: 2 + Math.floor(random() * 50) }, () => [
        (x += (random() - 0.5) * size),
        (y = Math.max(0, y + (random() - 0.45) * size)),
      ]);
    });
    const ground = i % 2 ? flat : (x) => -0.03 * x * x;
    assertHealthy(page.growShape(strokes, ground), `scribble ${i}`);
  }
});

test('nothing drawn grows nothing', () => {
  assert.equal(page.growShape([], flat), null);
  assert.equal(page.growShape([[[1, 1]]], flat), null);
});
