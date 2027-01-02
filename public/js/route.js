'use strict';

// How far along the flight on your tab the trees have got: what to call that place, and the map of it, like
// the screen in the seat in front of you.

/* ---------- which flight, and how far ---------- */

// Flights get paid off one after the other, oldest first. This is the one that's having its turn once they've
// soaked up that many kg, and how much of that had gone to the ones before it.
function atTurn(paid) {
  const queue = [...thicket.tab].sort((a, b) => a.added - b.added);
  let [turn, before] = [0, 0];
  while (turn < queue.length - 1 && paid - before >= queue[turn].kg) before += queue[turn++].kg;
  return { thing: queue[turn], before, turn: turn + 1, of: queue.length };
}

// All that's kept is what it's called, such as "London to New York, one way". If there's more than one
// London, it's the one that weighs the same, or else the biggest. It's null if it isn't a flight, or if it's from
// before the server kept them and was put on the tab in some other browser.
const trips = new Map();
function tripOf({ id, kind, kg }) {
  const name = kind == 'fly' && [routes[id]].flat()[0];
  if (!name) return null;
  const key = `${name} ${kg}`;
  if (!trips.has(key)) trips.set(key, findTrip(name, kg));
  return trips.get(key);
}
function findTrip(name, kg) {
  const [cities, ...rest] = name.split(', ');
  const oneWay = rest.includes('one way');
  const seat = [...$('seat').options].find(({ text }) => rest.includes(text))?.value ?? 'economy';
  const called = (name) => CITIES.filter((city) => city.name == name).sort(biggestFirst);
  const words = cities.split(' to ');
  let best = null;
  for (let i = 1; i < words.length; i++)
    for (const from of called(words.slice(0, i).join(' to ')))
      for (const to of called(words.slice(i).join(' to '))) {
        const trip = { from, to, oneWay, seat };
        if (from == to) continue;
        if (Math.abs(flightDebt(trip).kg - kg) < 1) return trip;
        best ??= trip;
      }
  return best;
}

// How far along that flight they are by then, in km.
function journey(paid) {
  if (!thicket.tab.length) return null;
  const { thing, before, turn, of } = atTurn(paid);
  const trip = tripOf(thing);
  if (!trip) return null;
  const one = distance(trip.from, trip.to);
  const total = one * (trip.oneWay ? 1 : 2);
  const share = clamp((paid - before) / thing.kg);
  return { ...trip, one, total, share, gone: share * total, kg: thing.kg, before, turn, of };
}

// How much of the vapour trail in the sky is gone, 0 to 1. This works without knowing which flight it was.
function trailGone(paid) {
  let before = 0;
  for (const { kind, kg } of [...thicket.tab].sort((a, b) => a.added - b.added)) {
    if (kind == 'fly' && paid < before + kg) return clamp((paid - before) / kg);
    before += kg;
  }
  return 1;
}

/* ---------- getting around on a globe ---------- */

const onGlobe = (lon, lat) => {
  const [a, b] = [radians(lon), radians(lat)];
  return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)];
};
const globeSpot = ({ lon, lat }) => onGlobe(lon, lat);
const degrees = (angle) => (angle * 180) / Math.PI;
const lonLat = ([x, y, z]) => [degrees(Math.atan2(y, x)), degrees(Math.asin(clamp(z, -1, 1)))];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit3 = (a) => a.map((v) => v / (Math.hypot(...a) || 1));
const angleTo = (a, b) => Math.acos(clamp(dot3(a, b), -1, 1));
const kmApart = (a, b) => 6371 * angleTo(a, b);

// A point on the shortest way from one to the other, 0 to 1. "bow" bends that a little to the side.
function onTheWay(a, b, t, bow = 0) {
  const angle = angleTo(a, b);
  if (angle < 1e-6) return a;
  const [p, q] = [Math.sin((1 - t) * angle), Math.sin(t * angle)];
  const side = unit3(cross3(a, b));
  const out = bow * angle * Math.sin(Math.PI * t) * Math.sin(angle);
  return unit3(a.map((v, i) => v * p + b[i] * q + side[i] * out));
}

// Where you are after that many km. On the map, there and back are drawn a little apart.
function spotAfter({ from, to, oneWay, one }, km, bow = 0) {
  const [a, b] = [globeSpot(from), globeSpot(to)];
  if (km <= one) return onTheWay(a, b, km / one, oneWay ? 0 : bow);
  return onTheWay(a, b, 2 - km / one, -bow);
}

const coasts = COASTS.trim()
  .split('\n')
  .map((line) => line.split(' ').map((point) => point.split(',').map((v) => v / 10)));

function isInside(coast, [lon, lat]) {
  let inside = false;
  coast.forEach(([x1, y1], i) => {
    const [x2, y2] = coast.at(i - 1);
    if (y1 > lat != y2 > lat && lon < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) inside = !inside;
  });
  return inside;
}
const isLand = (where) => coasts.filter((coast) => isInside(coast, where)).length % 2 == 1;

/* ---------- what it's called there ---------- */

// Some points in the middle of every sea, as longitude and latitude. Whichever is closest has it.
const SEAS = [
  ['the Atlantic', [-40, 50], [-30, 55], [-55, 42], [-45, 35], [-35, 25], [-40, 10], [-20, 40], [-20, 0]],
  ['the Atlantic', [-15, 50], [-25, -15], [-10, -30], [-35, -35], [0, -20], [-45, -45], [5, -40], [-65, 30]],
  ['the Pacific', [-170, 45], [-150, 35], [-140, 20], [170, 35], [155, 30], [-170, 10], [-130, 45]],
  ['the Pacific', [-120, 20], [160, 48], [-145, 55], [135, 18], [150, 12], [-170, -15], [-150, -30]],
  ['the Pacific', [-130, -15], [-110, -30], [-90, -15], [-120, 0], [175, 0], [-170, -45], [155, 5]],
  ['the Pacific', [170, -24], [178, -30], [-90, 5], [-85, -40], [-110, -48], [-140, -48]],
  ['the Indian Ocean', [75, -15], [60, -25], [90, -5], [95, -25], [75, -35], [105, -30], [55, -5]],
  ['the Indian Ocean', [45, -35], [110, -20], [75, 2], [120, -38]],
  ['the Atlantic', [-70, 24], [-61, 21], [-48, 53], [-8, 59], [-9, 37], [-77, 30], [0, -52], [-38, -53]],
  [
    'the Pacific',
    [143, 36],
    [147, 42],
    [-175, 49],
    [131, 24],
    [135, 3],
    [180, -53],
    [-140, -53],
    [-100, -53],
  ],
  ['the Indian Ocean', [93, 4], [84, 3], [62, 1], [107, -12], [40, -52], [80, -52], [120, -52]],
  ['the Southern Ocean', [0, -68], [40, -68], [80, -68], [120, -68], [160, -68], [-160, -68], [-120, -68]],
  ['the Southern Ocean', [-80, -68], [-40, -68]],
  ['the Arctic', [0, 84], [90, 82], [180, 80], [-90, 84], [-150, 76], [40, 75], [5, 77], [75, 75]],
  ['the Mediterranean', [5, 39], [18, 35], [28, 34], [0, 37]],
  ['the North Sea', [3, 57], [3, 54]],
  ['the Norwegian Sea', [3, 67]],
  ['the Baltic', [19, 57], [20, 61]],
  ['the Black Sea', [34, 43]],
  ['the Caspian Sea', [51, 42], [51, 39]],
  ['the Red Sea', [38, 20]],
  ['the Arabian Sea', [64, 16]],
  ['the Bay of Bengal', [88, 14]],
  ['the Andaman Sea', [96, 10]],
  ['the South China Sea', [114, 14], [110, 8]],
  ['the East China Sea', [125, 29]],
  ['the Sea of Japan', [135, 40]],
  ['the Sea of Okhotsk', [149, 54]],
  ['the Bering Sea', [-178, 58]],
  ['the Coral Sea', [153, -16]],
  ['the Tasman Sea', [160, -38]],
  ['the Timor Sea', [127, -11]],
  ['the Arafura Sea', [135, -9]],
  ['the Celebes Sea', [122, 3]],
  ['the Java Sea', [111, -5]],
  ['the Caribbean', [-74, 15], [-82, 18]],
  ['the Gulf of Mexico', [-90, 25]],
  ['Hudson Bay', [-85, 60]],
  ['the Labrador Sea', [-54, 58]],
].flatMap(([name, ...points]) => points.map((point) => [name, onGlobe(...point)]));

// What's down there, such as "near Cardiff", "off Ireland" or "over the Atlantic". It's a city if there's a
// big one close by. Otherwise it's the country, if the nearest places agree on which one that is.
const WELL_KNOWN = 50;
const downThere = new Map();
function below(spot) {
  const where = lonLat(spot);
  const key = where.map((v) => v.toFixed(1)).join();
  if (!downThere.has(key)) downThere.set(key, lookDown(spot, where));
  return downThere.get(key);
}
function lookDown(spot, where) {
  const close = CITIES.filter(({ lat }) => Math.abs(lat - where[1]) < 10)
    .map((city) => ({ city, km: kmApart(globeSpot(city), spot) }))
    .sort((a, b) => a.km - b.km);
  const isDry = isLand(where);
  const big = close.find(({ city, km }) => city.size >= WELL_KNOWN && km < (isDry ? 180 : 110));
  if (big) return `${!isDry ? 'off' : big.km < 50 ? 'over' : 'near'} ${big.city.name}`;

  const { city, km = Infinity } = close[0] ?? {};
  const isSure = close.slice(0, 5).every((other) => other.city.country == city.country);
  const name =
    isSure && city ? `${needsThe.test(city.country.name) ? 'the ' : ''}${city.country.name}` : city?.name;
  if (isDry) return km > 900 ? 'over the ice' : `${isSure ? 'over' : 'near'} ${name}`;
  if (km < 130) return `off ${name}`;
  const [sea] = SEAS.reduce((a, b) => (dot3(a[1], spot) > dot3(b[1], spot) ? a : b));
  return `over ${sea}`;
}

// Where they've got to. The first few km take a young tree about a year, so those have names of their own.
function whereNow(trip) {
  const { from, to, oneWay, one, total, share, gone } = trip;
  if (share >= 1) return oneWay ? `Landed in ${to.name}` : 'Home again';
  if (gone < 0.01) return 'Now boarding';
  if (gone < 0.1) return 'Still at the gate';
  if (gone < 1) return 'Taxiing';
  if (gone < 4) return 'Still on the runway';
  if (gone < Math.min(20, one / 2)) return 'Just off the ground';
  if (!oneWay && gone >= one && gone - one < Math.max(8, one * 0.012)) return `Landed in ${to.name}`;
  if (!oneWay && total - gone < Math.min(90, one / 4)) return 'Nearly home';
  if (Math.abs(gone - one) < 60) return `${gone < one ? 'Landing in' : 'Leaving'} ${to.name}`;
  if (gone < 60) return `Leaving ${from.name}`;
  const words = below(spotAfter(trip, gone));
  return capital(gone > one ? words.replace(/^over/, 'back over') : words);
}

/* ---------- the numbers under the map ---------- */

const chart = $('chart');

// Same pace as on the list of arrivals, so here's hoping they don't see it.
const SNAIL = 25 / 24; // metres an hour
const CRAB = 680 / 24;
function comparePace(metres, share) {
  if (share >= 1) return 'You may now unfasten your seat belt.';
  const times = Math.round(SNAIL / metres);
  if (times > 9) return 'A snail would be there and back by now.';
  if (times > 2) return `A snail is ${inWords(times)} times as fast.`;
  if (metres < SNAIL / 1.5) return 'A snail is twice as fast.';
  if (metres < SNAIL * 1.5) return 'It’s neck and neck with a snail.';
  if (metres < CRAB) return 'Faster than a snail. The red crab is still ahead.';
  return 'Faster than a red crab, and it isn’t even going sideways.';
}

const inKm = (km) => `${km < 1 ? km.toFixed(2) : say(km)} km`;
const shortWay = (metres) =>
  metres < 1 ? `${Math.max(1, Math.round(metres * 100))} cm` : `${say(metres)} m`;

// The average over a year, half of it before and half of it after, or it would be parked every night.
function metresAnHour({ kg, total }, look) {
  const { groves } = thicket;
  const [from, to] = [Math.max(0, look - 0.5), look + 0.5];
  const kgs = soakedUp(groves, to) - soakedUp(groves, from);
  return ((kgs / kg) * total * 1000) / ((to - from) * 365.25 * 24);
}

function openChart() {
  drawn = '';
  chart.showModal();
  fillChart();
}

// Only when there's something new to show. It's asked at every frame.
let drawn = '';
function fillChart() {
  const { groves, look } = thicket;
  const trip = journey(soakedUp(groves, look));
  if (!trip || !groves.length) {
    chart.close();
    return;
  }
  const { clientWidth, clientHeight } = $('globe');
  const news = [look, Math.floor(rightNow() / 1000), clientWidth, clientHeight].join();
  if (news == drawn) return;
  drawn = news;

  const { from, to, oneWay, total, share, gone, before, kg, turn, of } = trip;
  const where = whereNow(trip);
  const isHome = share >= 1;
  write('chart-title', where);
  const which = of > 1 ? `${turn} of ${of} on your tab: ` : '';
  write('chart-trip', `${which}${from.name} to ${to.name}${oneWay ? '' : ' and back'}`);
  write('flown', inKm(gone));
  write('flown-of', `of ${say(total)}`);
  const pace = metresAnHour(trip, look);
  write('speed', isHome ? 'Parked' : shortWay(pace));
  write('speed-of', isHome ? 'for good' : 'an hour');
  write('height', shortWay(chosenGrove().tall));

  // the year this one's done, which isn't always the year the whole tab is
  const need = before + kg;
  const wait = yearsToSoak(groves, need);
  const isShort = wait == Infinity;
  const orSo = isShort ? 0 : Math.round(leeway(groves, need));
  const short = isShort && `${plural(treesShort(groves, need, chosenGrove().tree), 'tree')} short`;
  write('lands', isShort ? 'Never' : `${Math.floor(workNow() + wait)}`);
  write('lands-of', short || (orSo ? `give or take ${orSo}` : 'or so'));
  let words = comparePace(pace, share);
  if (isShort) {
    const last = journey(soakedUp(groves, untilGrown(groves)));
    const place = below(spotAfter(last, last.gone));
    const back = last.gone > last.one ? 'back ' : '';
    words += ` ${allTrees() == 1 ? 'It gives' : 'They give'} up ${back}${place}.`;
  }
  write('pacing', words);

  const slider = $('chart-years');
  Object.assign(slider, { max: years.max, value: years.value });
  slider.style.setProperty('--share', `${(years.value / years.max) * 100}%`);
  slider.setAttribute('aria-valuetext', `${years.getAttribute('aria-valuetext')}: ${where}`);
  write('chart-later', $('later').textContent);
  drawChart(trip);
}

$('spot').onclick = openChart;
$('chart-years').addEventListener('input', () => {
  years.value = $('chart-years').value;
  years.dispatchEvent(new Event('input'));
  fillChart();
});

/* ---------- drawing the map ---------- */

const PRINT = {
  space: '#122824',
  sea: '#1d3d37',
  land: '#33594e',
  grass: '#25493f',
  tar: '#46685e',
  runway: '#5a7a70',
  paper: '#fdf3e4',
  faint: '#fdf3e499',
  ink: '#17302b',
  pop: '#ff6a45',
  leaf: '#9fd08f',
  vein: '#33694a',
};

function drawChart(trip) {
  const globe = $('globe');
  const [width, height] = [globe.clientWidth, globe.clientHeight];
  const dpr = Math.min(3, devicePixelRatio || 1);
  Object.assign(globe, { width: Math.round(width * dpr), height: Math.round(height * dpr) });
  const pen = globe.getContext('2d');
  pen.scale(dpr, dpr);
  Object.assign(pen, { lineJoin: 'round', lineCap: 'round', textAlign: 'center', textBaseline: 'middle' });
  // as long as it's on the ground you see the airport, and after that the world
  const up = clamp((trip.gone - 4) / 1.2);
  if (up < 1) drawAirport(pen, width, height, trip);
  pen.globalAlpha = up;
  if (up > 0) drawWorld(pen, width, height, trip);
}

function strokeLine(pen, points, width, colour, dash = []) {
  pen.beginPath();
  points.forEach(([x, y], i) => pen[i ? 'lineTo' : 'moveTo'](x, y));
  Object.assign(pen, { lineWidth: width, strokeStyle: colour });
  pen.setLineDash(dash);
  pen.stroke();
  pen.setLineDash([]);
}

function label(pen, text, x, y, size = 14) {
  pen.font = `${size}px ${getComputedStyle(document.body).fontFamily}`;
  const half = pen.measureText(text).width / 2 + 8;
  const at = clamp(x, half, $('globe').clientWidth - half);
  Object.assign(pen, { lineWidth: 4, strokeStyle: PRINT.space, fillStyle: PRINT.paper });
  pen.strokeText(text, at, y);
  pen.fillText(text, at, y);
}

// It's a leaf, but it flies like a plane.
function drawLeaf(pen, [x, y], angle) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(angle);
  pen.scale(1.15, 1.15);
  pen.beginPath();
  pen.moveTo(15, 0);
  pen.bezierCurveTo(8, -10, -6, -9, -11, 0);
  pen.bezierCurveTo(-6, 9, 8, 10, 15, 0);
  Object.assign(pen, { lineWidth: 2.5, strokeStyle: PRINT.space, fillStyle: PRINT.leaf });
  pen.stroke();
  pen.fill();
  strokeLine(pen, [[-18, 0], [9, 0]], 1.8, PRINT.vein); // prettier-ignore
  pen.restore();
}

// Every airport looks the same, but the plane does leave in the right direction. All of it is in parts of the
// width and the height.
const TAXIWAY = [[0.3, 0.3], [0.3, 0.46], [0.1, 0.46], [0.07, 0.6], [0.1, 0.74]]; // prettier-ignore
const OTHER_WAY = [[0.1, 0.46], [0.86, 0.46], [0.9, 0.6], [0.86, 0.74]]; // prettier-ignore
const LAWNS = [[0.1, 0.95, 140], [0.62, 0.1, 110], [0.97, 0.5, 95]]; // prettier-ignore

function drawAirport(pen, width, height, { from, to, gone }) {
  const course = heading(from, to);
  const isWest = course > 180;
  const at = ([x, y]) => [(isWest ? 1 - x : x) * width, y * height];
  const box = (x, y, wide, high) => {
    const [[x1, top], [x2]] = [at([x, y]), at([x + wide, y])];
    pen.beginPath();
    pen.roundRect(Math.min(x1, x2), top, wide * width, high * height, 4);
    pen.fill();
  };

  pen.fillStyle = PRINT.sea;
  pen.fillRect(0, 0, width, height);
  pen.fillStyle = PRINT.grass;
  for (const [x, y, size] of LAWNS) {
    pen.beginPath();
    pen.ellipse(...at([x, y]), size, size * 0.45, 0, 0, 7);
    pen.fill();
  }
  for (const way of [TAXIWAY, OTHER_WAY]) strokeLine(pen, way.map(at), 15, PRINT.tar);
  pen.lineCap = 'butt';
  strokeLine(pen, [[0.05, 0.74], [0.95, 0.74]].map(at), 34, PRINT.runway); // prettier-ignore
  strokeLine(pen, [[0.19, 0.74], [0.93, 0.74]].map(at), 2, PRINT.faint, [16, 12]); // prettier-ignore
  const stripes = [-9, -4.5, 0, 4.5, 9].map((by) => by * 1.4);
  for (const end of [0.055, 0.925])
    for (const by of stripes) {
      const [[x1, y], [x2]] = [at([end, 0.74]), at([end + 0.024, 0.74])];
      strokeLine(pen, [[x1, y + by], [x2, y + by]], 2.4, PRINT.faint); // prettier-ignore
    }
  pen.lineCap = 'round';

  // a runway has its course painted on it, in tens of degrees
  pen.save();
  pen.translate(...at([0.135, 0.74]));
  pen.rotate(isWest ? -Math.PI / 2 : Math.PI / 2);
  Object.assign(pen, { font: `15px ${getComputedStyle(document.body).fontFamily}`, fillStyle: PRINT.paper });
  pen.fillText(`${Math.round(course / 10) || 36}`.padStart(2, '0'), 0, 0);
  pen.restore();

  pen.fillStyle = PRINT.paper;
  box(0.2, 0.08, 0.44, 0.11);
  for (const x of [0.245, 0.4, 0.555]) box(x, 0.15, 0.035, 0.17);
  const [x, y] = at([0.42, 0.135]);
  pen.fillStyle = PRINT.ink;
  pen.font = `14px ${getComputedStyle(document.body).fontFamily}`;
  pen.fillText(from.name, x, y, 0.42 * width);

  // it's at the runway after a km, and off it after four
  const path = gone < 1 ? partOf(TAXIWAY.map(at), gone < 0.1 ? gone * 0.3 : lerp(0.03, 1, (gone - 0.1) / 0.9)) : [
    ...TAXIWAY.map(at),
    at([lerp(0.1, 0.97, clamp((gone - 1) / 3.4)), 0.74]),
  ]; // prettier-ignore
  strokeLine(pen, path, 3, PRINT.pop);
  const [[x1, y1], [x2, y2]] = path.slice(-2);
  drawLeaf(pen, [x2, y2], Math.atan2(y2 - y1, x2 - x1));
}

// The first part of a line with corners, 0 to 1.
function partOf(points, share) {
  const long = (i) => Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  let left = share * points.slice(1).reduce((sum, _, i) => sum + long(i + 1), 0);
  const out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const t = Math.min(1, left / long(i));
    out.push([lerp(points[i - 1][0], points[i][0], t), lerp(points[i - 1][1], points[i][1], t)]);
    left -= long(i);
    if (left <= 0) break;
  }
  return out;
}

// Which way it takes off, in degrees. North is 0 and east is 90.
function heading(from, to) {
  const spot = globeSpot(from);
  const east = unit3(cross3([0, 0, 1], spot));
  const next = onTheWay(spot, globeSpot(to), 0.01);
  return (degrees(Math.atan2(dot3(next, east), dot3(next, cross3(spot, east)))) + 360) % 360;
}

const BOW = 0.035; // how far there and back are apart

function drawWorld(pen, width, height, trip) {
  const { from, to, oneWay, total, gone, before, kg } = trip;
  const ends = [from, to].map(globeSpot);
  // you look at it from right above the middle of the flight
  const middle = onTheWay(...ends, 0.5);
  const [lon, lat] = lonLat(middle).map(radians);
  const east = [-Math.sin(lon), Math.cos(lon), 0];
  const north = cross3(middle, east);
  const flat = (spot) => [dot3(spot, east), -dot3(spot, north), dot3(spot, middle)];

  // as close as it can get with all of the flight in the picture, but short hops don't need a close-up
  let [wide, high] = [0.06, 0.035];
  for (let i = 0; i <= 40; i++) {
    const [x, y] = flat(spotAfter(trip, (total * i) / 40, BOW)).map(Math.abs);
    [wide, high] = [Math.max(wide, x), Math.max(high, y)];
  }
  const size = Math.min((width * 0.4) / wide, (height * 0.36) / high);
  const at = ([x, y]) => [width / 2 + x * size, height / 2 + y * size];
  const after = (km) => at(flat(spotAfter(trip, km, BOW)));

  pen.fillStyle = PRINT.space;
  pen.fillRect(0, 0, width, height);
  pen.fillStyle = PRINT.sea;
  pen.beginPath();
  pen.arc(width / 2, height / 2, size, 0, 7);
  pen.fill();
  pen.fillStyle = PRINT.land;
  pen.fill(landInSight(middle, flat, at, size), 'evenodd');

  const track = (until) => {
    const steps = Math.max(2, Math.ceil((until / total) * 160));
    return Array.from({ length: steps + 1 }, (_, i) => after((until * i) / steps));
  };
  strokeLine(pen, track(total), 1.6, PRINT.faint, [2, 6]);
  if (gone > 0) strokeLine(pen, track(gone), 3, PRINT.pop);

  // where they are at the start of every tenth year, if there's room to say so
  const plane = after(gone);
  const names = [from, to].map(({ name }, i) => {
    const [[x, y], [, otherY]] = [at(flat(ends[i])), at(flat(ends[1 - i]))];
    return { name, x, y, labelY: otherY > y + 8 ? y - 20 : y + 20 };
  });
  const taken = [plane];
  for (const { name, x, y, labelY } of names) {
    taken.push([x, y]);
    const half = name.length * 3.8; // roughly
    const middle = clamp(x, half, width - half);
    for (let by = -half; by <= half; by += half / 2) taken.push([middle + by, labelY]);
  }
  const now = workNow();
  for (let year = Math.ceil((now + 1) / 10) * 10; year < now + 150; year += 10) {
    const km = ((soakedUp(thicket.groves, year - now) - before) / kg) * total;
    if (km <= 0) continue;
    if (km >= total) break;
    const spot = after(km);
    pen.fillStyle = km <= gone ? PRINT.pop : PRINT.paper;
    pen.beginPath();
    pen.arc(...spot, 3, 0, 7);
    pen.fill();
    const inner = at(flat(spotAfter(trip, km)));
    const away = unit3([spot[0] - inner[0], spot[1] - inner[1], 0]);
    const beside = oneWay ? [spot[0], spot[1] - 15] : [spot[0] + away[0] * 21, spot[1] + away[1] * 14];
    if (taken.some(([x, y]) => Math.hypot(x - beside[0], (y - beside[1]) * 1.6) < 36)) continue;
    taken.push(beside);
    label(pen, `${year}`, ...beside, 12);
  }

  // the leaf points to where it's going, or to where it came from once it's there
  const isThere = gone > total * 0.995;
  const [x, y] = after(isThere ? gone - total / 200 : gone + total / 200);
  const [dx, dy] = isThere ? [plane[0] - x, plane[1] - y] : [x - plane[0], y - plane[1]];
  drawLeaf(pen, plane, Math.atan2(dy, dx));

  for (const { name, x, y, labelY } of names) {
    pen.beginPath();
    pen.arc(x, y, 4.5, 0, 7);
    Object.assign(pen, { lineWidth: 2, strokeStyle: PRINT.paper, fillStyle: PRINT.space });
    pen.fill();
    pen.stroke();
    label(pen, name, x, labelY);
  }
}

// All of the land on this side of the globe.
function landInSight(middle, flat, at, size) {
  const all = new Path2D();
  const pen = $('globe').getContext('2d');
  const centre = at([0, 0]);
  for (const coast of coasts) {
    const spots = coast.map(([lon, lat]) => onGlobe(lon, lat));
    if (!spots.some((spot) => dot3(spot, middle) > 0)) continue;
    const one = new Path2D();
    spots.forEach((spot, i) => {
      const was = spots.at(i - 1);
      const isNear = dot3(spot, middle) > 0 && dot3(was, middle) > 0;
      // What's round the back is pushed out to the edge, in small steps so that it goes along it
      const steps = isNear ? 1 : 1 + Math.ceil(angleTo(was, spot) * 40);
      for (let k = 1; k <= steps; k++) {
        const [x, y, z] = flat(onTheWay(was, spot, k / steps));
        const edge = z > 0 ? 1 : 1 / (Math.hypot(x, y) || 1);
        one[i || k > 1 ? 'lineTo' : 'moveTo'](...at([x * edge, y * edge]));
      }
    });
    one.closePath();
    // That can go around the wrong way, and then it's everything but the land
    pen.save();
    pen.resetTransform();
    const isIn = pen.isPointInPath(one, ...centre, 'evenodd');
    pen.restore();
    if (isIn != isInside(coast, lonLat(middle))) {
      one.moveTo(centre[0] + size, centre[1]);
      one.arc(...centre, size, 0, 2 * Math.PI);
    }
    all.addPath(one);
  }
  return all;
}
