'use strict';

// Makes public/js/trains.js, the list of direct trains between the cities you can fly from. The page
// doesn't use this file. To bring the list up to date, put these in a folder:
//
//   the timetables below, each one under its own name, as in britain.zip
//     Most are in the catalogue at https://mobilitydatabase.org, under the number that's given here.
//   routes.csv
//     from https://github.com/Flightmussy/trainrouter-atlas/tree/main/data
//   optd_por_public.csv
//     from https://github.com/opentraveldata/opentraveldata/tree/master/opentraveldata
//
// and run: node tools/trains.js <folder> 2026-06-08
//
// The date is the first of the four weeks to look at. A timetable that doesn't go that far is read at its
// end, and one that starts later at its start. It takes a few minutes, needs the "unzip" command, and
// says what it found for every timetable.

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawn, execFileSync } = require('node:child_process');
const readline = require('node:readline');

const [folder, date] = process.argv.slice(2);
if (!folder || !/^\d{4}-\d\d-\d\d$/.test(date ?? '')) {
  console.error(
    'Where are the files, and from which day? For example: node tools/trains.js downloads 2026-06-08',
  );
  process.exit(1);
}

const TIMETABLES = {
  australia: 2449,
  austria: 2138,
  britain: 'https://github.com/planarnetwork/dtd2mysql',
  canada: 735,
  denmark: 1292,
  'european-sleeper': 3107,
  finland: 1102,
  'florida-brightline': 1126,
  'france-long': 1782,
  'france-night': 1783,
  'france-regional': 1205,
  germany: 768,
  ireland: 2637,
  'italy-trenitalia': 'https://github.com/deryclem/trenitalia-gtfs',
  'italy-italo': 'https://github.com/deryclem/italo-gtfs',
  lithuania: 2991,
  netherlands: 1077,
  norway: 1078,
  poland: 3191,
  portugal: 2057,
  slovakia: 1832,
  spain: 2620,
  sweden: 2661,
  switzerland: 2898,
  taiwan: 'https://tdx.transportdata.tw',
  usa: 11,
};

// Lines of the other list that aren't what somebody would take from one of these cities to the other.
const SKIP = ['Jōban Line', 'Mauritania Iron Ore Train', 'Train de l’Aubrac'];

// How it calls some places, and what they're called here.
const ALSO = {
  'New Delhi': 'Delhi',
  'Kolkata (Howrah)': 'Kolkata',
  'Shin-Osaka': 'Osaka',
  'Tokyo (Shinjuku)': 'Tokyo',
  Izumoshi: 'Izumo',
  'Seoul (Suseo)': 'Seoul',
  'Busan (Bujeon)': 'Busan',
  'Bangkok (Thonburi)': 'Bangkok',
};

const NEAR = 100; // km. Nobody flies less than that
const LONGEST = 24 * 60; // minutes
const WEEKS = 4;
const TRACK = 1.15; // tracks are about this much longer than straight lines from stop to stop

const root = path.join(__dirname, '..');
const plain = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z ]/g, ' ')
    .trim();
const rad = (degrees) => (degrees * Math.PI) / 180;
function between(lat1, lon1, lat2, lon2) {
  const h =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/* ---------- the cities, and where their middle is ---------- */

const load = ['cities.js', 'places.js'].map((name) =>
  fs.readFileSync(path.join(root, 'public/js', name), 'utf8').replace("'use strict';", ''),
);
const cities = vm.runInNewContext(
  `${load.join('\n')}
  CITIES.map((city) => ({
    name: city.name, also: city.also, country: city.country.code, size: city.size, lat: city.lat, lon: city.lon,
    code: [...AIRPORTS].find(([, one]) => one == city)[0],
  }))`,
);

const [heads, ...places] = fs
  .readFileSync(path.join(folder, 'optd_por_public.csv'), 'utf8')
  .split('\n')
  .map((line) => line.split('^'));
const field = (place, name) => place[heads.indexOf(name)];
const middles = new Map();
const cityOf = new Map();
for (const place of places) {
  if (place.length < 20) continue;
  if (field(place, 'date_until') && field(place, 'date_until') < date) continue;
  const type = field(place, 'location_type');
  if (type.includes('C') && field(place, 'fcode').startsWith('P')) middles.set(place[0], place);
  if (type.includes('A')) cityOf.set(place[0], field(place, 'city_code_list').split(',')[0]);
}
for (const city of cities) {
  city.names = [city.name, ...[city.also ?? []].flat().join(',').split(',')]
    .map(plain)
    .filter((name) => name.length > 2);
  const middle = [cityOf.get(city.code), city.code]
    .map((code) => middles.get(code))
    .find((place) => {
      if (!place) return false;
      const theirs = [field(place, 'name'), field(place, 'asciiname')].map(plain);
      const same = theirs.some((a) => city.names.some((b) => a.includes(b) || b.includes(a)));
      return same && between(city.lat, city.lon, +field(place, 'latitude'), +field(place, 'longitude')) < 100;
    });
  city.known = !!middle;
  city.middle = middle ? [+field(middle, 'latitude'), +field(middle, 'longitude')] : [city.lat, city.lon];
}

// Which city a station belongs to: one with its middle within 12 km, or one within 40 km that the station
// is named after.
function cityAt({ name, lat, lon }) {
  let best;
  for (const city of cities) {
    if (Math.abs(city.middle[0] - lat) > 0.5) continue;
    const away = between(lat, lon, ...city.middle);
    if (away > 40) continue;
    const named = city.names.some((one) => one.length > 3 && ` ${plain(name)} `.includes(` ${one} `));
    if (!named && !(city.known && away < 12)) continue;
    const order = (named ? 0 : 1000) + away - 0.15 * city.size;
    if (!best || order < best.order) best = { order, city };
  }
  return best?.city;
}

/* ---------- reading a timetable ---------- */

function split(line) {
  if (!line.includes('"')) return line.split(',').map((cell) => cell.trim());
  return [...line.matchAll(/(?:^|,)(?:\s*"((?:[^"]|"")*)"\s*|([^,]*))/g)].map(([, quoted, bare]) =>
    (quoted?.replaceAll('""', '"') ?? bare).trim(),
  );
}

async function* rows(zip, name) {
  const inside = execFileSync('unzip', ['-Z1', zip], { encoding: 'utf8' }).split('\n');
  const file = inside.find((one) => path.basename(one) == name && !one.includes('__MACOSX'));
  if (!file) return;
  const lines = readline.createInterface({ input: spawn('unzip', ['-p', zip, file]).stdout });
  let head;
  for await (const line of lines) {
    if (!head) {
      head = split(line.replace('\ufeff', ''));
      continue;
    }
    const cells = split(line);
    yield (key) => cells[head.indexOf(key)] ?? '';
  }
}

const DAY = 864e5;
const dayAt = (text) => Date.UTC(text.slice(0, 4), text.slice(4, 6) - 1, text.slice(6, 8)) / DAY;
const isTrain = (type) => type == 2 || (type >= 100 && type <= 117 && type != 104);
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

async function read(zip, found) {
  const routes = new Set();
  for await (const row of rows(zip, 'routes.txt')) {
    if (isTrain(Number(row('route_type')))) routes.add(row('route_id'));
  }

  // on how many days of those weeks each of them goes
  const always = [];
  for await (const row of rows(zip, 'calendar.txt')) {
    const week = WEEKDAYS.map((name) => row(name) == '1');
    always.push({ id: row('service_id'), from: dayAt(row('start_date')), to: dayAt(row('end_date')), week });
  }
  const changes = [];
  for await (const row of rows(zip, 'calendar_dates.txt')) {
    changes.push({ id: row('service_id'), day: dayAt(row('date')), on: row('exception_type') == '1' });
  }
  const span = always.length ? always.flatMap(({ from, to }) => [from, to]) : changes.map(({ day }) => day);
  let first = span.reduce((a, b) => Math.min(a, b));
  for await (const row of rows(zip, 'feed_info.txt')) {
    // some say from when they really hold, and that can be later than the first day in there
    if (row('feed_start_date')) first = Math.max(first, dayAt(row('feed_start_date')));
  }
  const last = span.reduce((a, b) => Math.max(a, b));
  const start = Math.max(first, Math.min(dayAt(date.replaceAll('-', '')), last - WEEKS * 7 + 1));
  const end = Math.min(last, start + WEEKS * 7 - 1);
  const days = new Map();
  const daysOf = (id) => days.get(id) ?? days.set(id, new Set()).get(id);
  for (const { id, from, to, week } of always) {
    for (let day = Math.max(start, from); day <= Math.min(end, to); day++) {
      if (week[new Date(day * DAY).getUTCDay()]) daysOf(id).add(day);
    }
  }
  for (const { id, day, on } of changes) {
    if (day < start || day > end) continue;
    if (on) daysOf(id).add(day);
    else daysOf(id).delete(day);
  }

  const trains = new Map();
  for await (const row of rows(zip, 'trips.txt')) {
    const often = days.get(row('service_id'))?.size;
    if (often && routes.has(row('route_id'))) {
      trains.set(row('trip_id'), { perWeek: (often * 7) / (end - start + 1), stops: [] });
    }
  }
  const stations = new Map();
  for await (const row of rows(zip, 'stops.txt')) {
    const at = { name: row('stop_name'), lat: parseFloat(row('stop_lat')), lon: parseFloat(row('stop_lon')) };
    if (!Number.isNaN(at.lat)) stations.set(row('stop_id'), at);
  }
  const clock = (text) => {
    const [hours, minutes] = text.split(':').map(Number);
    return text ? hours * 60 + minutes : NaN;
  };
  for await (const row of rows(zip, 'stop_times.txt')) {
    const train = trains.get(row('trip_id'));
    const at = train && stations.get(row('stop_id'));
    if (!at) continue;
    if (!('city' in at)) at.city = cityAt(at);
    const [arrives, leaves] = [clock(row('arrival_time')), clock(row('departure_time'))];
    train.stops.push({
      order: Number(row('stop_sequence')),
      at,
      arrives: arrives || leaves,
      leaves: leaves || arrives,
      on: row('pickup_type') != '1',
      off: row('drop_off_type') != '1',
    });
  }

  for (const { perWeek, stops } of trains.values()) {
    stops.sort((a, b) => a.order - b.order);
    let far = 0;
    stops.forEach((stop, i) => {
      const before = stops[i - 1]?.at;
      if (before) far += between(before.lat, before.lon, stop.at.lat, stop.at.lon);
      stop.far = far;
    });
    const here = stops.filter(({ at }) => at.city);
    here.forEach((a, i) => {
      if (!a.on) return;
      for (const b of here.slice(i + 1)) {
        const minutes = b.arrives - a.leaves;
        if (!b.off || a.at.city == b.at.city || !(minutes > 0)) continue;
        const key = [a.at.city.code, b.at.city.code].sort().join(' ');
        const runs = found.get(key) ?? found.set(key, []).get(key);
        runs.push([minutes, (b.far - a.far) * TRACK, perWeek]);
      }
    });
  }
  const show = (day) => new Date(day * DAY).toISOString().slice(0, 10);
  const used = [...stations.values()].filter(({ city }) => city).length;
  return `${trains.size} trains, ${used} stations in our cities, ${show(start)} to ${show(end)}`;
}

/* ---------- putting it together ---------- */

const byCode = new Map(cities.map((city) => [city.code, city]));
const apart = (key) => {
  const [a, b] = key.split(' ').map((code) => byCode.get(code));
  return between(a.lat, a.lon, b.lat, b.lon);
};

// The quickest train that goes at least once a week.
function quickest(runs) {
  runs.sort((a, b) => a[0] - b[0]);
  let perWeek = 0;
  for (const [minutes, km, often] of runs) {
    const speed = km / (minutes / 60);
    if (speed < 25 || speed > 330) continue; // that's a mistake in the timetable
    perWeek += often;
    if (perWeek > 0.99) return [minutes, km];
  }
}

// The other list: well-known trains all over the world, with rounded times.
function others(list) {
  const [head, ...lines] = fs
    .readFileSync(path.join(folder, 'routes.csv'), 'utf8')
    .trim()
    .split(/\r?\n/)
    .map(split);
  const named = new Map();
  for (const city of [...cities].sort((a, b) => a.size - b.size)) {
    for (const name of city.names.slice(1)) named.set(`${city.country} ${name}`, city);
  }
  for (const city of [...cities].sort((a, b) => a.size - b.size)) {
    named.set(`${city.country} ${city.names[0]}`, city);
  }
  const more = new Map();
  for (const line of lines) {
    const get = (key) => line[head.indexOf(key)];
    if (['luxury', 'heritage'].includes(get('category')) || SKIP.includes(get('name'))) continue;
    const find = (name) =>
      get('countries_iso')
        .split('|')
        .map((country) => named.get(`${country} ${plain(ALSO[name] ?? name)}`))
        .find(Boolean);
    const [a, b] = [find(get('from')), find(get('to'))];
    const [, hours = 0] = get('duration').match(/(\d+)\s*h/) ?? [];
    const [, rest = 0] = get('duration').match(/(\d+)\s*min/) ?? [];
    const minutes = hours * 60 + Number(rest);
    const km = Number(get('distance_km'));
    if (!a || !b || a == b || !minutes || /day/.test(get('duration'))) continue;
    const key = [a.code, b.code].sort().join(' ');
    // a track that's shorter than the flight leads to another town of that name
    if (list.has(key) || km < 0.97 * between(...a.middle, ...b.middle)) continue;
    if (!more.has(key) || minutes < more.get(key)[0]) more.set(key, [minutes, km]);
  }
  return more;
}

async function main() {
  const found = new Map();
  for (const name of Object.keys(TIMETABLES)) {
    console.log(`${name}: ${await read(path.join(folder, `${name}.zip`), found)}`);
  }
  const list = new Map();
  for (const [key, runs] of found) {
    const best = quickest(runs);
    if (best) list.set(key, best);
  }
  const more = others(list);
  for (const [key, best] of more) list.set(key, best);

  const from = new Map();
  let count = 0;
  for (const [key, [minutes, km]] of [...list].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (minutes > LONGEST || apart(key) < NEAR) continue;
    const [a, b] = key.split(' ');
    from.set(a, `${from.get(a) ?? a} ${b} ${Math.round(minutes)} ${Math.round(km)}`);
    count++;
  }
  console.log(`${count} pairs of cities, up to ${more.size} of them from the other list`);

  fs.writeFileSync(
    path.join(root, 'public/js/trains.js'),
    `'use strict';

// Direct trains between cities that are ${NEAR} km or more apart, if they take less than a day and go at least
// once a week. tools/trains.js makes this file, so change that one instead.
//
// Each line is a city, and then every city you can get to from there without changing, with the minutes it
// takes the quickest train and the km of track. Every pair is in here once, and goes for both ways.
//
// Most of it comes from the railways' own timetables, and the rest from the World Train Map
// (CC BY 4.0, https://worldtrainmap.com). docs/sources.md has the whole list.
const TRAIN_LIST = \`
${[...from.values()].join('\n')}
\`;
`,
  );
}

main();
