'use strict';

// Checks the sums and the growing. No browser needed.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (...file) => fs.readFileSync(path.join(__dirname, '..', ...file), 'utf8');
const site = (...file) => read('public', ...file);
const code = ['data', 'jets', 'cities', 'places', 'tree'].map((name) => site('js', `${name}.js`)).join('\n');
const page = new Function(`${code}
  return { AIRPORTS, CITIES, CO2_PER_KG, CO2_PER_PERSON, CO2_WITHOUT_IMPORTS, COUNTRIES, DOODLES, LATE,
    JET_SET, SURVIVORS, bounds, distance, findCities, flightKg, girthPerYear, growShape, isShared, lived,
    plain, seeded, soaked, soakedUp, treesShort, trunkCm, woodKg, yearsToSoak };`)();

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

test('distances', () => {
  const between = (a, b) => page.distance(page.AIRPORTS.get(a), page.AIRPORTS.get(b));
  // worked out separately, from another list of airports and the true shape of the Earth
  const known = {
    'LHR JFK': 5554,
    'SIN EWR': 15345,
    'AKL SCL': 9674,
    'NRT SYD': 7798,
    'ANC HEL': 6523,
    'CPT GIG': 6096,
    'KEF GOH': 1406,
    'DEL BOM': 1135,
    'YVR YYC': 689, // Vancouver to Calgary, which never leaves the country
    'MAO OBI': 521, // Manaus to Óbidos, which one list puts in the wrong place
  };
  for (const [trip, km] of Object.entries(known)) near(between(...trip.split(' ')), km, km * 0.01);
  assert.equal(between('CDG', 'CDG'), 0);
  assert.equal(between('HND', 'LIM'), between('LIM', 'HND'));

  // every flight gets its own distance, not the nearest of a few sizes
  const lengths = page.CITIES.map((city) => Math.round(page.distance(page.AIRPORTS.get('LHR'), city)));
  assert.ok(new Set(lengths).size > 3000);
});

test('flights use the UK rates, and a longer one never comes out cleaner', () => {
  near(page.flightKg(500), 500 * 0.13552, 0.01);
  near(page.flightKg(1500), 1500 * 0.07435, 0.01);
  near(page.flightKg(6500), 6500 * 0.06926, 0.01);
  near(page.flightKg(17000), 17000 * 0.06926, 0.01);
  for (let km = 20; km < 20000; km += 10) {
    const [shorter, longer] = [page.flightKg(km - 10), page.flightKg(km)];
    assert.ok(longer > shorter, `${km} km comes out cleaner than ${km - 10}`);
    assert.ok(longer / km <= shorter / (km - 10) + 1e-9, `${km} km is worse per km than ${km - 10}`);
  }
});

test('the bars in "How it works" match the sums', () => {
  const bars = [...site('index.html').matchAll(/--share: ([\d.]+)%"><\/i><b>(\d+)%<\/b>/g)];
  assert.equal(bars.length, 4);
  bars.forEach(([, drawn, written], i) => {
    const share = 100 * ((i + 1) / 4) ** page.LATE;
    near(+drawn, share, 0.3);
    near(+written, share, 0.5);
  });
});

test('planted trees soak up more every year until they’re grown, and never more than their share', () => {
  const twig = page.growShape([[[0, 0], [0.1, 1.2], [0, 2.2]]], flat); // prettier-ignore
  assert.ok(twig.years < 1, 'smaller than the seedlings are');
  for (const tree of [...page.DOODLES.map((doodle) => page.growShape(doodle, flat)), twig]) {
    assert.equal(page.soaked(tree, 0), 0);
    assert.equal(page.soaked(tree, -1), 0, 'the clocks of two devices can disagree');
    let last = 0;
    let gain = 0;
    const wait = tree.years * (1 - page.lived(tree, 0)); // until it's grown
    for (const share of [0.2, 0.4, 0.6, 0.8]) {
      const now = page.soaked(tree, wait * share);
      assert.ok(now - last > gain, 'every bit of growing does more than the one before');
      gain = now - last;
      last = now;
    }
    const all = page.soaked(tree, tree.years);
    assert.equal(all, page.soaked(tree, 500), 'then it stops');
    assert.ok(all > last && all < tree.kg * page.SURVIVORS);
  }
  // worked out separately: a one year old seedling of a tree that takes 45 years, ten years on
  near(page.soaked({ years: 45, kg: 1000 }, 10), 16.777, 0.001);
});

test('finds the year it’s all paid off', () => {
  const [one, two] = page.DOODLES.map((doodle) => page.growShape(doodle, flat));
  const lots = [
    { tree: one, trees: 3, age: 4 },
    { tree: two, trees: 20, age: 0 },
  ];
  const all = 3 * page.soaked(one, 100) + 20 * page.soaked(two, 100);
  near(page.soakedUp(lots, 0), 3 * page.soaked(one, 4), 1e-9);
  near(page.soakedUp(lots, 100), all, 1e-6);
  for (const kg of [100, 1240, all * 0.5, all * 0.999]) {
    const years = page.yearsToSoak(lots, kg);
    near(page.soakedUp(lots, years), kg, kg * 1e-6);
    const more = [...lots, { tree: one, trees: 1, age: 0 }];
    assert.ok(page.yearsToSoak(more, kg) < years, 'another tree always helps');
    assert.ok(page.yearsToSoak(lots, kg * 1.01) > years || kg > all * 0.99, 'another flight never does');
  }
  assert.ok(page.yearsToSoak(lots, page.soakedUp(lots, 0) / 2) < 1e-6, 'done already');
  assert.equal(page.yearsToSoak(lots, all * 1.01), Infinity);
  assert.equal(page.yearsToSoak([], 1), Infinity);
});

test('knows how many trees are missing', () => {
  const [one, two] = page.DOODLES.map((doodle) => page.growShape(doodle, flat));
  const lots = [{ tree: one, trees: 3, age: 4 }];
  assert.equal(page.treesShort(lots, 1000, two), 0);
  assert.equal(page.treesShort([], 1, two), 1);
  for (const kg of [5000, 128000]) {
    const short = page.treesShort(lots, kg, two);
    const plant = (trees) => [...lots, { tree: two, trees, age: 0 }];
    assert.ok(page.yearsToSoak(plant(short), kg) < Infinity, 'that’s enough');
    assert.equal(page.yearsToSoak(plant(short - 1), kg), Infinity, 'and one fewer isn’t');
    assert.equal(page.treesShort(plant(short - 1), kg, two), 1);
  }
});

test('the private jets make sense', () => {
  const { JET_SET } = page;
  const readme = read('README.md');
  assert.equal(new Set(JET_SET.map(({ name }) => name)).size, JET_SET.length);
  const jets = JET_SET.flatMap((person) => person.jets);
  assert.equal(new Set(jets).size, jets.length, 'a jet belongs to two people');
  for (const { name, year, flights, tonnes } of JET_SET) {
    assert.ok(year >= 2022 && year <= 2025, `${name}: ${year}`);
    // from a short hop in a small jet to a long haul in a big one
    assert.ok(tonnes / flights > 2 && tonnes / flights < 50, `${name}: ${tonnes} t over ${flights} flights`);
  }
  const tonnes = JET_SET.map((person) => person.tonnes);
  assert.deepEqual(
    tonnes,
    [...tonnes].sort((a, b) => b - a),
    'worst first',
  );
  for (const person of JET_SET)
    assert.ok(
      readme.includes(`| ${person.name} | ${person.jets.join(', ')} | ${person.year} |`),
      person.name,
    );
});

test('the prices are the same everywhere they’re written', () => {
  const price = (name) => +site('js', 'app.js').match(new RegExp(`${name} = (\\d+);`))[1];
  const tonne = `US$${price('TONNE_PRICE')} a tonne`;
  const machine = `US$${price('MACHINE_PRICE').toLocaleString('en-GB')} a tonne`;
  assert.equal(site('index.html').split(tonne).length, 3, 'on the card and in "How it works"');
  assert.ok(site('index.html').includes(machine) && read('README.md').includes(machine));
  assert.ok(read('README.md').includes(tonne));
  assert.equal(price('TREE_PRICE'), 1); // "a dollar each"
});

test('the tables make sense', () => {
  assert.ok(page.CITIES.length > 4000 && page.COUNTRIES.size > 200);
  for (const { cities, name } of page.COUNTRIES.values()) assert.ok(cities.length, `${name} has no cities`);
  const codes = page.CITIES.flatMap((city) => city.codes);
  assert.equal(new Set(codes).size, codes.length, 'an airport is in two cities');
  for (const city of page.CITIES) {
    const { name, codes, lat, lon, size, country } = city;
    assert.ok(name && codes.every((code) => /^[A-Z]{3}$/.test(code)), `${name}: ${codes}`);
    assert.ok(Math.abs(lat) < 80 && Math.abs(lon) <= 180 && (lat || lon), `${name}: ${lat}, ${lon}`);
    assert.ok(size >= 0 && size <= 99, `${name}: ${size}`);
    const twins = country.cities.filter((other) => other.name == name);
    const regions = new Set(twins.map((twin) => twin.region));
    assert.ok(
      regions.size == twins.length,
      `${country.name} has two of ${name} and you can't tell which is which`,
    );
  }
});

test('there is a figure for a year of living in nearly every country you can fly from', () => {
  const { CO2_PER_PERSON, CO2_WITHOUT_IMPORTS, COUNTRIES, plain } = page;
  const figures = [...Object.entries(CO2_PER_PERSON), ...Object.entries(CO2_WITHOUT_IMPORTS)];
  for (const [name, tonnes] of figures) assert.ok(tonnes > 0 && tonnes < 60, `${name}: ${tonnes}`);

  const names = figures.map(([name]) => plain(name));
  assert.equal(new Set(names).size, names.length, 'a country is in both tables');
  const without = [...COUNTRIES.values()].filter(({ name }) => !names.includes(plain(name)));
  assert.deepEqual(
    without.map(({ name }) => name),
    [
      ...['American Samoa', 'Cayman Islands', 'Christmas Island', 'Cocos Islands', 'Falkland Islands'],
      ...['Gibraltar', 'Guam', 'Guernsey', 'Isle of Man', 'Jersey', 'Monaco', 'Norfolk Island'],
      ...['Northern Mariana Islands', 'Puerto Rico', 'Saint Barthélemy', 'Saint Martin'],
      ...['U.S. Virgin Islands', 'Western Sahara'],
    ],
    'the source has nothing for these',
  );
  // the same spelling in both menus
  const spelled = new Set([...COUNTRIES.values()].map(({ name }) => name));
  const odd = figures.map(([name]) => name).filter((name) => !spelled.has(name));
  assert.deepEqual(odd.sort(), ['Andorra', 'Liechtenstein', 'Palestine', 'World'], 'these have no airport');

  // "How it works" says it's nearly half of them
  const share = Object.keys(CO2_WITHOUT_IMPORTS).length / (figures.length - 1);
  assert.ok(share > 0.42 && share < 0.5, `${share}`);
});

test('finds cities by whatever people call them', () => {
  const first = (text, here) => {
    const [found] = page.findCities(text, page.COUNTRIES.get(here));
    return found && `${found.city.name}, ${found.city.country.code}${found.note ? ` (${found.note})` : ''}`;
  };
  for (const [text, expected] of [
    ['tok', 'Tokyo, JP'],
    ['york', 'New York, US'],
    ['REYKJAVÍK', 'Reykjavik, IS'],
    ['sao paulo', 'São Paulo, BR'],
    ['xian', 'Xi’an, CN'],
    ["st john's", 'St. John’s, CA'],
    ['saint louis', 'St. Louis, US'],
    ['bombay', 'Mumbai, IN (Bombay)'],
    ['firenze', 'Florence, IT (Firenze)'],
    ['heathrow', 'London, GB (Heathrow)'],
    ['lgw', 'London, GB (LGW)'],
    ['sicily', 'Palermo, IT (Sicily)'],
    ['iceland', 'Reykjavik, IS'],
    ['portland', 'Portland, US (Oregon)'],
    ['portland maine', 'Portland, US (Maine)'],
    ['london canada', 'London, CA'],
    // names that older versions of the page saved
    ['Bali', 'Bali, ID'],
    ['Crete', 'Heraklion, GR (Crete)'],
    ['Cyprus', 'Larnaca, CY'],
    ['Maldives', 'Malé, MV'],
    ['Mallorca', 'Mallorca, ES'],
    ['Zurich', 'Zurich, CH'],
  ])
    assert.equal(first(text), expected, text);
  for (const text of ['', '  ', '?!', 'zzzz']) assert.deepEqual(page.findCities(text), [], text);
  assert.equal(first('birm', 'US'), 'Birmingham, US', 'the country on the screen gets a head start');
  assert.equal(page.findCities('a').length, 30);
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

test('every animal has a story, a source for it, and somewhere to be', () => {
  const { LIKES, MENU, VISITORS } = new Function(`${site('js', 'animals.js')}
    return { LIKES, MENU, VISITORS };`)();
  assert.equal(VISITORS.length, 24);
  for (const key of ['kind', 'name', 'how'])
    assert.equal(new Set(VISITORS.map((one) => one[key])).size, 24, key);
  for (const food of Object.keys(MENU))
    assert.ok(VISITORS.filter(({ likes }) => likes == food).length >= 2, `${food} is worth putting out`);
  const thickets = [1, 2, 3, 9, 10, 24, 25, 40, 500].flatMap((trees) =>
    [0.3, 2, 5, 20].map((tall) => ({ trees, tall })),
  );
  for (const { name, likes, sits, moves, says, nudge, how, far, source, wide, box, art } of VISITORS) {
    assert.ok(LIKES[likes], `${name} likes ${likes}`);
    assert.ok(['head', 'sign', 'ground', 'sky', 'flowers', 'moon'].includes(sits), name);
    assert.ok(['fly', 'float', 'walk', 'hop', 'waddle', 'crawl'].includes(moves), name);
    assert.ok(name == 'Cat' ? !source : /^https:\/\/[\w./()-]+$/.test(source), `where ${name} is from`);
    assert.ok(how.length <= 23 && far.length <= 13, `${name} fits in the list`);
    assert.ok(wide > 0 && /^0 0 \d+ \d+$/.test(box) && art.includes('<path'), `${name} can be drawn`);
    assert.ok(!/<script|href|url\(/.test(art), name);
    // whatever they say fits in a bubble on a phone, and has no holes in it
    const lines = [...says, ...thickets.map((thicket) => nudge?.(thicket)).filter(Boolean)];
    assert.ok(says.length == 2 || (says.length == 1 && nudge), `${name} has something else to say`);
    for (const line of lines.flatMap((text) => text.split('\n'))) {
      assert.ok(line.length > 3 && line.length <= 44, `${name}: ${line}`);
      assert.ok(!/undefined|NaN|false|'/.test(line), `${name}: ${line}`);
    }
  }
});

test('nothing drawn grows nothing', () => {
  assert.equal(page.growShape([], flat), null);
  assert.equal(page.growShape([[[1, 1]]], flat), null);
});
