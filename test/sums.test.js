'use strict';

// Checks the sums and the growing. No browser needed.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (...file) => fs.readFileSync(path.join(__dirname, '..', ...file), 'utf8');
const site = (...file) => read('public', ...file);
const files = ['zones', 'light', 'data', 'jets', 'cities', 'places', 'tree', 'trains', 'rail', 'hours'];
const code = files.map((name) => site('js', `${name}.js`)).join('\n');
// as much of a browser as light.js needs
const html = { documentElement: { classList: { add() {}, toggle() {} } } };
const page = new Function(
  'document',
  'location',
  `${code}
  return { AIRPORTS, CITIES, CO2_PER_KG, CO2_PER_PERSON, CO2_WITHOUT_IMPORTS, COUNTRIES, DOODLES, LATE,
    JET_SET, SEATS, SURVIVORS, TRAINS, almanac, bounds, distance, findCities, flightKg, girthPerYear, growShape,
    isShared, leeway, lived, pace, plain, seasonAt, seeded, soaked, soakedUp, treesShort, trainBetween, trainTime, trunkCm, wakesIn,
    woodKg, workDone, yearsToSoak, yearsWorked };`,
)(html, { hash: '' });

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

test('a better seat makes more CO₂, except on a short hop', () => {
  const seats = Object.keys(page.SEATS);
  assert.deepEqual(seats, ['economy', 'premium', 'business', 'first']);
  for (const seat of seats) {
    assert.equal(page.flightKg(400, seat), page.flightKg(400), 'they all have about the same room');
    for (let km = 20; km < 20000; km += 10)
      assert.ok(page.flightKg(km, seat) > page.flightKg(km - 10, seat), `${seat}: ${km} km`);
  }
  near(page.flightKg(1500, 'business'), 1500 * 0.11152, 0.01);
  near(page.flightKg(9000, 'premium'), 9000 * 0.11081, 0.01);
  near(page.flightKg(9000, 'business'), 9000 * 0.20083, 0.01);
  near(page.flightKg(9000, 'first'), 9000 * 0.27701, 0.01);
  // what "How it works" says
  const economies = (km, seat) => page.flightKg(km, seat) / page.flightKg(km);
  near(economies(9000, 'first'), 4, 0.01);
  near(economies(9000, 'business'), 2.9, 0.01);
  near(economies(9000, 'premium'), 1.6, 0.01);
  for (const seat of ['business', 'first']) near(economies(1500, seat), 1.5, 0.01);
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
    { tree: one, trees: 3, worked: 4 },
    { tree: two, trees: 20, worked: 0 },
  ];
  const all = 3 * page.soaked(one, 100) + 20 * page.soaked(two, 100);
  near(page.soakedUp(lots, 0), 3 * page.soaked(one, 4), 1e-9);
  near(page.soakedUp(lots, 100), all, 1e-6);
  for (const kg of [100, 1240, all * 0.5, all * 0.999]) {
    const years = page.yearsToSoak(lots, kg);
    near(page.soakedUp(lots, years), kg, kg * 1e-6);
    const more = [...lots, { tree: one, trees: 1, worked: 0 }];
    assert.ok(page.yearsToSoak(more, kg) < years, 'another tree always helps');
    assert.ok(page.yearsToSoak(lots, kg * 1.01) > years || kg > all * 0.99, 'another flight never does');
  }
  assert.ok(page.yearsToSoak(lots, page.soakedUp(lots, 0) / 2) < 1e-6, 'done already');
  assert.equal(page.yearsToSoak(lots, all * 1.01), Infinity);
  assert.equal(page.yearsToSoak([], 1), Infinity);
});

test('knows how many trees are missing', () => {
  const [one, two] = page.DOODLES.map((doodle) => page.growShape(doodle, flat));
  const lots = [{ tree: one, trees: 3, worked: 4 }];
  assert.equal(page.treesShort(lots, 1000, two), 0);
  assert.equal(page.treesShort([], 1, two), 1);
  for (const kg of [5000, 128000]) {
    const short = page.treesShort(lots, kg, two);
    const plant = (trees) => [...lots, { tree: two, trees, worked: 0 }];
    assert.ok(page.yearsToSoak(plant(short), kg) < Infinity, 'that’s enough');
    assert.equal(page.yearsToSoak(plant(short - 1), kg), Infinity, 'and one fewer isn’t');
    assert.equal(page.treesShort(plant(short - 1), kg, two), 1);
  }
});

test('says how far off the year could be', () => {
  const [one, two] = page.DOODLES.map((doodle) => page.growShape(doodle, flat));
  // about a third of the wait, for trees that have only just gone in
  const fresh = [{ tree: one, trees: 5, worked: 0 }];
  const wait = page.yearsToSoak(fresh, 770);
  near(page.leeway(fresh, 770) / wait, 1 / 3, 0.03);
  // what they have done already isn't in doubt
  const older = [...fresh, { tree: two, trees: 5, worked: 12 }];
  assert.ok(page.leeway(older, 770) < page.leeway(fresh, 770));
  near(page.leeway([{ tree: one, trees: 100, worked: 40 }], 770), 0, 1e-6); // paid off already
  // plant exactly as many small ones as it says you're short, and it still knows
  for (const size of [0.3, 0.4, 0.5, 0.7, 1])
    for (let kg = 60; kg < 3000; kg += 170) {
      const doodle = page.DOODLES[0].map((line) => line.map(([x, y]) => [x * size, y * size]));
      const tree = page.growShape(doodle, flat);
      const planted = [{ tree, trees: 1, worked: 0 }];
      const short = page.treesShort(planted, kg, tree);
      if (short) planted.push({ tree, trees: short, worked: 0 });
      const [years, off] = [page.yearsToSoak(planted, kg), page.leeway(planted, kg)];
      assert.ok(off > 0 && off < years, `${kg} kg in ${years} years, give or take ${off}`);
    }
});

const [north, south, tropics] = [51, -37, 1].map(page.almanac);
const on = (month, day, hour = 12, year = 2027) => new Date(year, month - 1, day, hour).getTime();

test('trees work by day, slip back at night and do next to nothing in winter', () => {
  for (const [name, months, summer, winter] of [
    ['north', north, 7, 1],
    ['south', south, 1, 7],
  ]) {
    assert.ok(page.pace(on(summer, 10), months) > 8, `${name}: a summer’s day`);
    const night = page.pace(on(summer, 10, 23), months);
    assert.ok(night < -2 && night > -5, `${name}: a summer’s night`);
    for (const hour of [0, 6, 12, 18]) near(page.pace(on(winter, 10, hour), months), 0, 0.25);
    const [asleep, up] = [on(winter, 10), on(summer, 10)];
    assert.ok(months[winter - 1].share < 0.01 && months[summer - 1].share > 0.2, name);
    assert.equal(page.wakesIn(up, months), null, `${name}: they’re up`);
    assert.equal(page.wakesIn(asleep, months), name == 'north' ? 3 : 9, `${name}: in April, or October`);
  }
  // about a third of what they gain by day is gone again by the morning
  const [dawn, dusk, next] = [on(7, 10, 6), on(7, 10, 18), on(7, 11, 6)].map((t) => page.workDone(t, north));
  near((dusk - next) / (dusk - dawn), 0.32, 0.02);

  const all = tropics.map(({ share }) => share);
  assert.ok(Math.max(...all) / Math.min(...all) < 1.15, 'only the months differ in length');
  assert.ok(all.every((_, i) => page.wakesIn(on(i + 1, 10), tropics) == null));
});

test('whatever the season, a year of work is a year of work', () => {
  const random = page.seeded(3);
  for (const months of [north, south, tropics]) {
    const shares = months.map(({ share }) => share);
    near(shares.reduce((a, b) => a + b), 1, 1e-9); // prettier-ignore
    let last = page.workDone(on(1, 1, 0), months);
    assert.equal(last, 2027);
    near(page.workDone(on(12, 31, 24) - 1, months), 2028, 1e-6);
    for (let i = 0; i < 400; i++) {
      const planted = on(1, 1 + 365 * random(), 24 * random());
      const later = new Date(planted);
      later.setFullYear(2037);
      near(page.yearsWorked(planted, later.getTime(), months), 10, 0.02);
      // and they never start out by losing something
      for (const hours of [0, 1, 6, 12, 40]) {
        const worked = page.yearsWorked(planted, planted + hours * 3.6e6, months);
        assert.ok(worked >= 0 && worked < 0.03, `${new Date(planted)}, ${hours} hours on: ${worked}`);
      }
      assert.equal(page.yearsWorked(planted, planted - 6e4, months), 0, 'two clocks can disagree');
    }
  }
  const evening = on(7, 10, 22);
  assert.equal(page.yearsWorked(evening, on(7, 11, 4), north), 0, 'planted in the evening');
  assert.ok(page.yearsWorked(evening, on(7, 11, 9), north) > 0.0005, 'at work in the morning');
});

// light.js in some time zone
const light = (timeZone) =>
  new Function(
    'Intl',
    'document',
    'location',
    `${site('js', 'zones.js')} ${site('js', 'light.js')}
    return { HERE, ZONES, isNight, seasonAt, sunAt };`,
  )({ DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone }) }) }, html, { hash: '' });

test('the sun comes up and goes down when it really does', () => {
  const { HERE, isNight, sunAt } = light('Europe/London');
  // the times are from another program, https://github.com/sffjunkie/astral
  for (const [city, place, up, down] of [
    ['London', [51.5, -0.1], '2027-06-21T03:43Z', '2027-06-21T20:21Z'],
    ['London', [51.5, -0.1], '2027-12-21T08:04Z', '2027-12-21T15:53Z'],
    ['New York', [40.7, -74], '2027-12-21T12:17Z', '2027-12-21T21:31Z'],
    ['Singapore', [1.3, 103.8], '2027-03-19T23:09Z', '2027-03-20T11:15Z'],
    ['Auckland', [-36.8, 174.8], '2027-12-20T16:58Z', '2027-12-21T07:39Z'],
    ['Reykjavik', [64.1, -21.9], '2027-12-21T11:22Z', '2027-12-21T15:29Z'],
  ]) {
    HERE.splice(0, 2, ...place);
    const [rise, set, few] = [Date.parse(up), Date.parse(down), 3 * 60 * 1000];
    const dark = [rise - few, rise + few, set - few, set + few].map(isNight);
    assert.deepEqual(dark, [true, false, false, true], `${city}, ${up}`);
    // halfway through the day a sundial says noon
    near(sunAt((rise + set) / 2).dial % 1, 0.5, 0.003);
  }
  HERE.splice(0, 2, 69.6, 18.9); // Tromsø
  for (let hour = 0; hour < 24; hour++) {
    assert.ok(!isNight(Date.UTC(2027, 5, 21, hour)), 'the sun never sets');
    assert.ok(isNight(Date.UTC(2027, 11, 21, hour)), 'and never rises');
  }
});

test('it’s never night at noon or day at midnight, wherever you are', () => {
  const { HERE, ZONES, isNight } = light('Europe/London');
  const others = ['Asia/Calcutta', 'Asia/Saigon', 'Europe/Kiev', 'America/Buenos_Aires', 'US/Pacific'];
  for (const zone of [...Intl.supportedValuesOf('timeZone'), ...others]) {
    assert.ok(ZONES[zone], `${zone} isn’t in zones.js`);
    const [lat, lon] = ZONES[zone];
    assert.ok(Math.abs(lat) <= 90 && Math.abs(lon) <= 180, zone);
    if (Math.abs(lat) > 60) continue; // up there it can be
    HERE.splice(0, 2, lat, lon);
    const clock = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: 'numeric', minute: 'numeric' });
    for (let month = 0; month < 12; month++) {
      const time = Date.UTC(2027, month, 15);
      const [hours, minutes] = clock.format(time).split(':').map(Number);
      const midnight = time - (hours * 60 + minutes) * 60 * 1000;
      const [noon, night] = [isNight(midnight + 12.35 * 36e5), isNight(midnight + 0.2 * 36e5)];
      assert.deepEqual([noon, night], [false, true], `${zone} in month ${month + 1}`);
    }
  }
});

test('a clock that isn’t set to a place gets days from six to six', () => {
  const { isNight } = light('UTC');
  const at = (hour) => isNight(+new Date(2027, 2, 1, hour));
  assert.deepEqual([5, 7, 12, 17, 19].map(at), [true, false, false, false, true]);
});

test('knows which season it is where you are', () => {
  const seasons = (lat) => Array.from({ length: 12 }, (_, i) => page.seasonAt(on(i + 1, 15), lat)).join('');
  assert.equal(seasons(51), '330001112223');
  assert.equal(seasons(-37), '112223330001');
  assert.equal(seasons(1), '111111111111');

  // some devices still use the old names, and some clocks aren't set to a place at all
  const january = (zone) => light(zone).seasonAt(on(1, 15));
  const zones = ['America/New_York', 'US/Pacific', 'Pacific/Auckland', 'NZ', 'Asia/Singapore', 'UTC'];
  assert.deepEqual(zones.map(january), [3, 3, 1, 1, 1, 1]);
});

test('the private jets make sense', () => {
  const { JET_SET } = page;
  const sources = read('docs', 'sources.md');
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
      sources.includes(`| ${person.name} | ${person.jets.join(', ')} | ${person.year} |`),
      person.name,
    );
});

test('the prices are the same everywhere they’re written', () => {
  const price = (name) => +site('js', 'app.js').match(new RegExp(`${name} = (\\d+);`))[1];
  const tonne = `US$${price('TONNE_PRICE')} a tonne`;
  const machine = `US$${price('MACHINE_PRICE').toLocaleString('en-GB')} a tonne`;
  assert.equal(site('index.html').split(tonne).length, 3, 'on the card and in "How it works"');
  assert.ok(site('index.html').includes(machine));
  assert.ok([tonne, machine].every((price) => read('docs', 'sources.md').includes(price)));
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

test('nothing anybody draws takes forever', () => {
  const random = page.seeded(3);
  const spot = (far) => [(random() - 0.5) * 2 * far, random() * far];
  const drawings = {
    'a hundred kilometres of zigzag': [Array.from({ length: 1000 }, (_, i) => [i % 2 ? 100 : 0, i / 10])],
    'leaf by leaf': Array.from({ length: 300 }, () => {
      const [x, y] = spot(8);
      return Array.from({ length: 6 }, (_, i) => [x + i / 9, y + Math.sin(i) / 9]);
    }),
    'lines all over': Array.from({ length: 300 }, () => [spot(30), spot(30)]),
  };
  for (const name in drawings) {
    const began = performance.now();
    assertHealthy(page.growShape(drawings[name], flat), name);
    const took = performance.now() - began;
    assert.ok(took < 10000, `${name} took ${took} ms`); // it's a second at most, and it was a minute
  }
  assert.equal(page.growShape([[[0, -9], [1, -8]]], flat), null, 'it’s under the ground'); // prettier-ignore
});

test('knows where a train goes, and what that’s worth', () => {
  const { AIRPORTS, TRAINS, distance, flightKg, trainBetween, trainTime } = page;
  const train = (from, to) => trainBetween(AIRPORTS.get(from), AIRPORTS.get(to));
  // in minutes, from the timetables on the railways' own websites
  for (const [from, to, minutes] of [
    ['LHR', 'CDG', 137],
    ['LHR', 'EDI', 250],
    ['MAD', 'BCN', 165],
    ['ZRH', 'MXP', 197],
    ['JFK', 'BOS', 215],
    ['SYD', 'BNE', 850],
    ['HND', 'ITM', 141],
  ]) {
    near(train(from, to).minutes, minutes, 0.12 * minutes);
    assert.deepEqual(train(to, from), train(from, to), 'it goes back as well');
  }
  assert.equal(train('LHR', 'JFK'), null, 'there’s some water in the way');
  assert.equal(train('JFK', 'ORD'), null, 'it goes, but it hardly saves anything');
  assert.ok(train('SYD', 'BNE').isFull && !train('LHR', 'CDG').isFull);

  assert.ok(TRAINS.size > 2500);
  for (const [both, { minutes, km }] of TRAINS) {
    const [from, to] = both.split(' ').map((code) => AIRPORTS.get(code));
    assert.ok(from && to && from != to, `${both} are both cities`);
    assert.equal(both, `${from.code} ${to.code}`);
    assert.ok(from.code < to.code, `${both} is in the order of the alphabet`);
    const [far, speed] = [distance(from, to), km / (minutes / 60)];
    assert.ok(far >= 99 && minutes <= 24 * 60, both);
    assert.ok(speed > 20 && speed < 330, `${both} goes at ${speed} km/h`);
    assert.ok(km > 0.7 * far && km < 4 * far, `${both} is ${km} km by train and ${far} by plane`);
    const found = trainBetween(from, to);
    if (found) assert.ok(found.kg > 0 && found.kg < 0.75 * flightKg(far), both);
  }

  const times = { 44: '45 minutes', 57: '55 minutes', 62: '1 hour', 85: '1½ hours', 124: '2 hours' };
  Object.assign(times, { 338: '5½ hours', 634: '11 hours', 648: '11 hours', 1440: '24 hours' });
  for (const [minutes, words] of Object.entries(times)) assert.equal(trainTime(+minutes), words);
});

test('every animal has a story, a source for it, and somewhere to be', () => {
  const { LIKES, MENU, VISITORS } = new Function(`${site('js', 'animals.js')}
    return { LIKES, MENU, VISITORS };`)();
  assert.equal(VISITORS.length, 25);
  assert.ok(
    site('index.html').includes(`meeting all ${VISITORS.length} takes`),
    'and so does “How it works”',
  );
  for (const key of ['kind', 'name', 'how'])
    assert.equal(new Set(VISITORS.map((one) => one[key])).size, 25, key);
  for (const food of Object.keys(MENU))
    assert.ok(VISITORS.filter(({ likes }) => likes == food).length >= 2, `${food} is worth putting out`);
  const thickets = [1, 2, 3, 9, 10, 24, 25, 40, 500].flatMap((trees) =>
    [0.3, 2, 5, 20].map((tall) => ({ trees, tall })),
  );
  for (const {
    name,
    likes,
    sits,
    moves,
    says,
    nudge,
    weather,
    how,
    far,
    source,
    wide,
    box,
    art,
  } of VISITORS) {
    assert.ok(LIKES[likes], `${name} likes ${likes}`);
    assert.ok(['head', 'sign', 'ground', 'sky', 'flowers', 'moon'].includes(sits), name);
    assert.ok(['fly', 'float', 'walk', 'hop', 'waddle', 'crawl', 'sidle'].includes(moves), name);
    assert.ok(name == 'Cat' ? !source : /^https:\/\/[\w./()-]+$/.test(source), `where ${name} is from`);
    assert.ok(how.length <= 23 && far.length <= 13, `${name} fits in the list`);
    assert.ok(wide > 0 && /^0 0 \d+ \d+$/.test(box) && art.includes('<path'), `${name} can be drawn`);
    assert.ok(!/<script|href|url\(/.test(art), name);
    // whatever they say fits in a bubble on a phone, and has no holes in it
    const lines = [
      ...says,
      ...Object.values(weather),
      ...thickets.map((thicket) => nudge?.(thicket)).filter(Boolean),
    ];
    assert.ok(says.length == 2 || (says.length == 1 && nudge), `${name} has something else to say`);
    for (const sky of Object.keys(weather))
      assert.ok(['rain', 'storm', 'snow', 'heat', 'wind'].includes(sky), `${name} on ${sky}`);
    for (const line of lines.flatMap((text) => text.split('\n'))) {
      assert.ok(line.length > 3 && line.length <= 44, `${name}: ${line}`);
      assert.ok(!/undefined|NaN|false|'/.test(line), `${name}: ${line}`);
    }
  }
});

test('every animal has what it needs to move', () => {
  const { ACTS, HABITS, VISITORS } = new Function(
    `${['tree.js', 'animals.js', 'moves.js']
      .map((name) => site('js', name))
      .join('')} return { ACTS, HABITS, VISITORS };`,
  )();
  for (const { name, moves, sits, acts = [], art, ...how } of VISITORS) {
    const has = (part) => art.includes(`data-part="${part} `);
    const isLand = ['head', 'sign', 'ground'].includes(sits);
    assert.ok(art.includes('data-part='), `${name} is in parts`);
    assert.equal(moves == 'fly', !!(how.flight && how.wings), `${name} only has wings if it flies`);
    assert.equal(moves == 'walk', !!how.gait, `${name} only has a gait if it walks`);
    assert.equal(isLand, acts.length > 0, `${name} does something while it sits there`);
    for (const act of acts) assert.ok(ACTS[act], `${name}: ${act}`);
    if (acts.some((act) => ['peck', 'feed'].includes(act))) assert.ok(how.reach, `how ${name} pecks`);
    if (acts.includes('preen')) assert.ok(how.nape, `how ${name} preens`);
    if (acts.some((act) => ['caw', 'cuckoo', 'clatter'].includes(act))) assert.ok(has('jaw'), name);
    if (how.gait?.floor) assert.ok(art.includes('data-leg') && has('stride') && has('sit'), name);
    if (how.wings) {
      const { shoulders, long, sheets } = how.wings;
      assert.equal(shoulders.length, 2, name);
      const isSheet = ([above, below, shape]) =>
        [above, below].every((one) => /^(#|none)/.test(one)) && shape;
      assert.ok(long > 0 && sheets.every(isSheet), name);
    }
  }
  for (const kind of Object.keys(HABITS))
    assert.ok(
      VISITORS.some((one) => one.kind == kind),
      kind,
    );
});

test('everything the page loads is its own, and the picture for links is there', () => {
  const html = site('index.html');
  const loaded = [
    ...[
      ...html.matchAll(/<link rel="(?!canonical)[^>]*href="([^"]+)"/g),
      ...html.matchAll(/<script src="([^"]+)"/g),
    ],
    ...site('style.css').matchAll(/url\('([^']+)'\)/g),
  ].map(([, file]) => file);
  assert.ok(loaded.length > 18 && loaded.some((file) => file.endsWith('.woff2')));
  for (const file of loaded) assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', file)), file);
  assert.match(site('fonts', 'OFL.txt'), /Hedvig Letters[\s\S]*SIL OPEN FONT LICENSE Version 1\.1/);

  const about = (name) => html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]+)">`))[1];
  assert.equal(about('og:title'), 'Return Thicket');
  assert.equal(about('og:image'), `${about('og:url')}link.jpg`);
  assert.ok(about('og:description').length < 100 && about('og:image:alt').length < 200);
  assert.equal(about('twitter:card'), 'summary_large_image');
  const picture = fs.readFileSync(path.join(__dirname, '..', 'public', 'link.jpg'));
  assert.ok(picture.length < 300000, 'some apps skip a bigger one');
  const size = picture.indexOf(Buffer.from([0xff, 0xc0])) + 5; // where a JPEG says how big it is
  assert.deepEqual(
    [picture.readUInt16BE(size + 2), picture.readUInt16BE(size)],
    [+about('og:image:width'), +about('og:image:height')],
  );
});

test('the icon comes in every shape that browsers and phones ask for', () => {
  for (const name of ['index', 'how-many-trees', '404'])
    for (const file of ['favicon.ico', 'icon.svg'])
      assert.match(site(`${name}.html`), new RegExp(`<link rel="icon" href="/?${file}"`), `${file}, ${name}`);

  const picture = (name) => fs.readFileSync(path.join(__dirname, '..', 'public', name));
  const sizeOf = (png) => {
    assert.equal(png.toString('latin1', 1, 4), 'PNG');
    return [png.readUInt32BE(16), png.readUInt32BE(20)];
  };
  const ico = picture('favicon.ico');
  const inside = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => {
    const [length, start] = [8, 12].map((at) => ico.readUInt32LE(6 + 16 * i + at));
    return sizeOf(ico.subarray(start, start + length));
  });
  assert.deepEqual(inside, [[16, 16], [32, 32], [48, 48]]); // prettier-ignore
  assert.deepEqual(sizeOf(picture('icon.png')), [180, 180]);
  assert.equal(picture('icon.png')[25], 2, 'iPhones turn see-through bits black');
});

test('nothing drawn grows nothing', () => {
  assert.equal(page.growShape([], flat), null);
  assert.equal(page.growShape([[[1, 1]]], flat), null);
});
