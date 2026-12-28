'use strict';

// Countries, their cities, and finding a city by name. The list itself is in cities.js.
// Nothing here needs a browser, so the tests can run it on its own.

const COUNTRIES = new Map(); // two-letter code to country
const CITIES = [];
const AIRPORTS = new Map(); // three-letter code to city

{
  let country;
  let region = '';
  for (const line of CITY_LIST.trim().split('\n')) {
    const [main, others] = line.split(' | ');
    const [first, second, third, fourth] = main.split(' ', 4);
    const also = others ? others.split(', ') : []; // other names people might type
    if (first == '=') {
      country = { code: second, name: main.slice(5), also, cities: [] };
      region = '';
      COUNTRIES.set(country.code, country);
    } else if (first == '-') region = main.slice(2);
    else {
      const name = main.slice(`${first} ${second} ${third} ${fourth} `.length);
      const codes = first.split(',');
      const city = { code: codes[0], codes, name, also, region, country };
      Object.assign(city, { lat: +second, lon: +third, size: +fourth });
      country.cities.push(city);
      CITIES.push(city);
      for (const code of codes) AIRPORTS.set(code, city);
    }
  }
}

const biggestFirst = (a, b) => b.size - a.size;

// "Portland" isn't enough when a country has two of them
const isShared = (city) => city.country.cities.some((other) => other != city && other.name == city.name);

/* ---------- finding a city ---------- */

// Lower case, with no accents or punctuation, so "reykjavik" and "st johns" find what they should.
const LETTERS = { ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ı: 'i' };
const LONGER = { st: 'saint', ft: 'fort', mt: 'mount' };
const plain = (text) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f’'.]/g, '')
    .replace(/[ßæœøłđðþı]/g, (letter) => LETTERS[letter])
    .replace(/[^\p{L}\d]+/gu, ' ')
    .trim()
    .replace(/\b(st|ft|mt)(?= )/g, (short) => LONGER[short]);

// Everything a city can be found by, worked out the first time it's needed.
function searchable(city) {
  if (!city.words) {
    const { name, also, codes, region, country } = city;
    city.names = [name, ...also].map(plain);
    city.areas = [region, country.name, ...country.also].map(plain);
    city.words = [...city.names, ...city.areas, ...codes.map(plain)].join(' ').split(' ');
  }
  return city;
}

const hasWord = (text, start) => ` ${text}`.includes(` ${start}`);

// Points for how well a name fits what was typed. They're added to the size of the city,
// so "york" gets you New York before Yorke Island.
const fit = (name, typed) =>
  name == typed ? 65 : name.startsWith(typed) ? 30 : hasWord(name, typed) ? 10 : 0;

// The best matches for what was typed, each with a note if it isn't the name that matched.
// Cities in the country you're looking at get a head start.
function findCities(text, here) {
  const typed = plain(text);
  if (!typed) return [];
  const words = typed.split(' ');
  const found = [];
  for (const city of CITIES) {
    const known = searchable(city).words;
    if (!words.every((word) => known.some((k) => k.startsWith(word)))) continue;

    const points = city.names.map((name, i) => fit(name, typed) - (i ? 5 : 0));
    const best = Math.max(...points);
    const area = city.areas.includes(typed) ? 35 : 0;
    const code = city.codes.find((c) => plain(c) == typed);

    let note = '';
    if (best > points[0]) note = city.also[points.indexOf(best) - 1];
    else if (best <= 0 && code) note = code;
    else if (isShared(city) || (best <= 0 && words.some((word) => hasWord(city.areas[0], word))))
      note = city.region;
    if (note == city.name) note = '';
    found.push({ city, note, points: city.size + Math.max(best, area, 0) + (city.country == here ? 30 : 0) });
  }
  return found.sort((a, b) => b.points - a.points).slice(0, 30);
}
