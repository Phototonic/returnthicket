'use strict';

// Makes public/js/zones.js, which says roughly where on Earth every time zone is, and in which country. The page doesn't use this
// file. To bring the list up to date, put these in a folder and run: node tools/zones.js <folder>
//
//   zone.tab and tzdata.zi
//     from /usr/share/zoneinfo on Linux or a Mac, or from https://www.iana.org/time-zones
//   optd_por_public.csv
//     from https://github.com/opentraveldata/opentraveldata/tree/master/opentraveldata
//
// A zone is named after one of its cities, but that one can be right at the edge. Kolkata sees the sun go
// down an hour before Mumbai does. So this looks for the middle of where people live.
//
// The countries are for the trees in public/js/natives.js. Some of their most famous ones don't grow at the other
// end of the country, or on its islands, so a few places have one of their own.

const fs = require('node:fs');
const path = require('node:path');

const folder = process.argv[2];
if (!folder) {
  console.error('Which folder are the three files in? For example: node tools/zones.js downloads');
  process.exit(1);
}
const lines = (name) => fs.readFileSync(path.join(folder, name), 'utf8').split('\n').filter(Boolean);

// "+4230+00131" is 42° 30' north and 1° 31' east. Some places come with seconds as well.
function parse(place) {
  const [lat, lon] = place.match(/[+-]\d+/g);
  const degrees = (text, digits) => {
    const [whole, minutes, seconds] = [
      text.slice(1, digits),
      text.slice(digits, digits + 2),
      text.slice(digits + 2),
    ];
    return (+whole + minutes / 60 + seconds / 3600) * (text[0] == '-' ? -1 : 1);
  };
  return [degrees(lat, 3), degrees(lon, 4)];
}

const PARTS = {
  'AU-LH': ['Australia/Lord_Howe'],
  'AU-TAS': ['Australia/Hobart'],
  'BR-AM': 'Araguaina Belem Boa_Vista Eirunepe Manaus Porto_Velho Rio_Branco Santarem', // the Amazon
  'CA-BC': ['America/Vancouver'],
  'CL-VS': ['Pacific/Easter'],
  'EC-W': ['Pacific/Galapagos'],
  'ES-CN': ['Atlantic/Canary'],
  'PT-20': ['Atlantic/Azores'],
  'PT-30': ['Atlantic/Madeira'],
  'US-AK': 'Adak Anchorage Juneau Metlakatla Nome Sitka Yakutat',
  'US-CA': ['America/Los_Angeles'], // the whole west coast
  'US-CO': 'Boise Denver Phoenix', // the Rockies
  'US-HI': ['Pacific/Honolulu'],
};
const partOf = new Map(
  Object.entries(PARTS).flatMap(([part, names]) =>
    (Array.isArray(names) ? names : names.split(' ').map((name) => `America/${name}`)).map((name) => [
      name,
      part,
    ]),
  ),
);

const zones = new Map(); // name to the countries in it, the place it's named after, and its towns
const zonesIn = new Map(); // country to the names of its zones
for (const line of lines('zone.tab')) {
  if (line[0] == '#') continue;
  const [country, place, name] = line.split('\t');
  zones.set(name, { country, place: parse(place), towns: new Map() });
  zonesIn.set(country, [...(zonesIn.get(country) ?? []), name]);
}

const [header, ...rows] = lines('optd_por_public.csv').map((line) => line.split('^'));
for (const cells of rows) {
  const row = Object.fromEntries(header.map((name, i) => [name, cells[i]]));
  if (row.fclass != 'P' || !+row.population) continue; // not a town, or nobody lives there
  // all of Vietnam has one zone, but the list has the north of it down as Bangkok
  const own = zonesIn.get(row.country_code) ?? [];
  const zone = zones.get(own.length == 1 ? own[0] : row.timezone);
  if (zone?.country != row.country_code) continue;
  zone.towns.set(row.geoname_id, { place: [+row.latitude, +row.longitude], people: +row.population });
}

// Half of the people live on either side of it.
function middle(towns, i) {
  const sorted = [...towns.values()].sort((a, b) => a.place[i] - b.place[i]);
  const all = sorted.reduce((sum, { people }) => sum + people, 0);
  let passed = 0;
  return sorted.find(({ people }) => (passed += people) >= all / 2).place[i];
}

const table = new Map();
for (const [name, { country, place, towns }] of zones)
  table.set(name, [
    ...(towns.size ? [middle(towns, 0), middle(towns, 1)] : place).map((x) => +x.toFixed(1)),
    `'${partOf.get(name) ?? country}'`,
  ]);
for (const name of partOf.keys()) if (!zones.has(name)) throw new Error(`There's no ${name}`);

// Zones have had other names, and browsers still use some of those, such as Asia/Calcutta.
const older = lines('tzdata.zi').flatMap((line) => (line.startsWith('L ') ? [line.split(' ').slice(1)] : []));
for (let found = true; found;) {
  found = false;
  for (const [now, before] of older) {
    if (table.has(before) || !table.has(now)) continue;
    table.set(before, table.get(now));
    found = true;
  }
}

const list = [...table].sort(([a], [b]) => (a < b ? -1 : 1));
fs.writeFileSync(
  path.join(__dirname, '..', 'public', 'js', 'zones.js'),
  `'use strict';

// Roughly where on Earth you are if your clock is set to one of these time zones: the middle of where its
// people live, as latitude and longitude, and the country. tools/zones.js makes this file, so change that one
// instead.
//
// The zones are from the tz database (public domain), and the people from OpenTravelData (CC BY 4.0,
// https://github.com/opentraveldata).
const ZONES = {
${list.map(([name, place]) => `  ${/^\w+$/.test(name) ? name : `'${name}'`}: [${place.join(', ')}],`).join('\n')}
};
`,
);
console.log(
  `${list.length} zones, ${[...zones.values()].filter(({ towns }) => !towns.size).length} of them without a town`,
);
