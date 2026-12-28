'use strict';

// What the page says, what the controls do, and what happens as time passes.

/* ---------- working out the answer ---------- */

const MANY = [1, 2, 3, 4, 5, 7, 10, 15, 20, 30, 50, 75, 100, 150, 200, 300, 500];
// a year of private jets takes rather more
const LOTS = [
  1, 5, 10, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000,
];
const howMany = () => (state.what == 'jets' ? LOTS : MANY)[+$('many').value];

const flyer = () => JET_SET.find(({ name }) => name == $('who').value);

// Today's date as a number of years, so the middle of 2027 is 2027.5.
function today() {
  const now = new Date();
  const year = now.getFullYear();
  const start = new Date(year, 0, 1);
  return year + (now - start) / (new Date(year + 1, 0, 1) - start);
}

// What has to be soaked up, in kg of CO2. "all" is the same thing in km or days.
const DRIVING = { kg: 1659.1, all: 10000 }; // the average British car, 2026
function flightDebt({ from, to, seat }) {
  const km = distance(from, to);
  return { kg: Math.max(1, 2 * flightKg(km, seat)), all: 2 * km, hours: 2 * (km / 850 + 0.5) };
}
function debt() {
  if (state.what == 'drive') return DRIVING;
  if (state.what == 'live') return { kg: LIVING[$('land').value] * 1000, all: 365 };
  if (state.what == 'jets') return { kg: flyer().tonnes * 1000 };
  return flightDebt(state);
}

// Years until it's all paid off. If the trees fall short they're replaced by new ones, over and over.
function payday() {
  const share = (howMany() * state.tree.kg) / debt().kg;
  return state.tree.years * (share < 1 ? 1 / share : share ** (-1 / LATE));
}

/* ---------- putting it into words ---------- */

const digits = (x) => Math.round(x).toLocaleString('en-GB');
const say = (x) => {
  const step = x >= 1000 ? 100 : x >= 100 ? 10 : x >= 10 ? 1 : 0;
  if (step) return digits(Math.round(x / step) * step);
  return (Math.round(x * 10) / 10).toLocaleString('en-GB');
};
const plural = (count, word) => `${digits(count)} ${word}${count == 1 ? '' : 's'}`;
const unbroken = (text) => text.replace(/ /g, '\u00a0'); // so it never splits across two lines
const landArea = (m2) => {
  if (m2 < 900) return unbroken(`${say(m2)} square metres`);
  if (m2 < 5400) return unbroken(`${Math.round(m2 / 261)} tennis courts`);
  return unbroken(`${say(m2 / 7140)} football pitches`);
};
const dayOfYear = (share) =>
  unbroken(
    new Date(2027, 0, 1 + Math.floor(share * 365)).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
    }),
  );

const weight = (kg) => {
  if (Math.round(kg) < 1000) return `${Math.round(kg)} kg`;
  return `${kg < 1e5 ? (kg / 1000).toFixed(1) : digits(kg / 1000)} tonnes`;
};

// The small line under the sentence.
function amount() {
  const { kg, all } = debt();
  if (state.what == 'jets') {
    const { flights, year } = flyer();
    return `At least ${digits(flights)} flights and ${weight(kg)} of CO₂ in ${year}`;
  }
  if (state.what != 'fly') return `${weight(kg)} of CO₂`;
  return `${Math.round(all / 2).toLocaleString('en-GB')} km each way, ${weight(kg)} of CO₂ in all`;
}

// Dates that far off need a comma.
const calendar = (year) => (year < 10000 ? `${Math.floor(year)}` : `${digits(Math.floor(year))} AD`);

// What the world was like that many years ago.
const LONG_AGO = [
  [66000000, 'That long ago there were still dinosaurs.'],
  [300000, 'Humans haven’t existed for that long.'],
  [40000, 'That long ago there were still Neanderthals.'],
  [11700, 'That long ago it was the ice age.'],
  [4700, 'That long ago the pyramids weren’t there yet.'],
  [2053, 'That long ago there was no Roman Empire.'],
  [600, 'That long ago nobody in Europe had printed a book.'],
];
const longAgo = (years) => LONG_AGO.find(([start]) => years >= start)?.[1] ?? '';

// What you get for a better seat, as in "14 hours of free caviar".
const TREATS = {
  economy: 'on a plane',
  premium: 'of extra legroom',
  business: 'of free champagne',
  first: 'of free caviar',
};

// The answer, as a headline and what goes under it.
function verdict() {
  const { tree, what } = state;
  const owed = debt();
  const count = howMany();
  const share = (count * tree.kg) / owed.kg; // how much of it they'd cover, fully grown

  if (what == 'jets' && share < 1) {
    const years = payday();
    const times = digits(Math.ceil(1 / share));
    const how =
      count == 1
        ? `One tree after another, ${times} in a row.`
        : `${digits(count)} trees at a time, ${times} times over.`;
    return [`Paid off in ${calendar(today() + years)}`, `${how}\n${longAgo(years)}`.trim()];
  }

  if (share >= 1) {
    const years = payday();
    const big = `Paid off in ${Math.floor(today() + years)}`;
    const orSo = Math.round(years * GIVE_OR_TAKE) || 'a few months';
    const about = `${plural(Math.max(1, Math.round(years)), 'year')}, give or take ${orSo}.`;
    if (count > 1) {
      const land = landArea((count * tree.crown * tree.crown * Math.PI) / 4);
      return [big, `${digits(count)} trees. ${about}\n${land} of land.`];
    }
    let prize = 'one person’s year';
    if (what == 'fly') prize = `${plural(Math.round(owed.hours), 'hour')} ${TREATS[state.seat]}`;
    if (what == 'drive') prize = '10,000 km in a car';
    return [big, `One tree. ${about}\nAll for ${prize}.`];
  }

  const percent = share * 100;
  const shown =
    percent < 1 ? Math.max(0.1, Math.round(percent * 10) / 10) : Math.min(99, Math.round(percent));
  const big = `Covers ${shown}%`;
  const done = Math.floor(today() + tree.years);
  if (count > 1) return [big, `${count} trees, fully grown by ${done}. Still not enough.`];

  const km = say(share * owed.all);
  if (percent < 2) {
    let use = `It gets you ${km} km down the road.`;
    if (what == 'fly') {
      const minutes = Math.max(1, Math.round(share * owed.hours * 60));
      use = `It’s good for ${plural(minutes, 'minute')} of the flight.`;
    }
    if (what == 'live') {
      const hours = share * 365 * 24;
      const far =
        hours < 48 ? plural(Math.max(1, Math.round(hours)), 'hour') : plural(Math.round(share * 365), 'day');
      use = `It gets you ${far} into the year.`;
    }
    return [big, `That’s a twig. ${use}`];
  }
  if (what == 'live') return [big, `By ${done} it gets you to ${dayOfYear(share)}. Then hold your breath.`];
  return [
    big,
    `By ${done} it gets you ${km} km. ${what == 'fly' ? 'Bring a parachute.' : 'Bring good shoes.'}`,
  ];
}

const write = (id, text) => {
  if ($(id).textContent !== text) $(id).textContent = text;
};

function tell() {
  const { mode, tree } = state;
  let words;
  if (mode == 'empty') words = ['Your turn', 'Trunk, branches, a cloud on a stick. Anything goes.'];
  else if (mode == 'draw') words = ['Is that a tree?', 'Close enough. Add more, or grow it.'];
  else if (mode == 'hand') words = ['Like this', 'Or anything else, really.'];
  else if (!tree) return;
  else {
    const share = (tree.kg * state.growth ** LATE) / debt().kg;
    const jets = state.what == 'jets';
    if (mode == 'grow' && share < 1) {
      const percent = jets ? (share * 100).toFixed(2) : Math.floor(share * 100);
      words = [`${Math.floor(today() + state.growth * tree.years)}`, `${percent}% soaked up`];
    } else {
      words = verdict();
      if (jets) words[0] = `Paid off in ${calendar(today() + state.years)}`; // it races ahead to the answer
    }
    if (mode == 'grown') write('count', howMany() == 1 ? 'Plant more of them' : `${digits(howMany())} trees`);
  }
  write('big', words[0]);
  write('sub', words[1]);
  $('big').style.setProperty('--fit', Math.min(1, 17 / words[0].length)); // the longest dates get smaller letters
}

function setMode(mode) {
  state.mode = mode;
  const go = $('go');
  go.textContent = {
    empty: 'Do it for me',
    hand: 'Skip',
    draw: 'Grow it',
    grow: 'Skip',
    grown: state.mine ? 'Draw another' : 'Draw your own',
  }[mode];
  go.classList.toggle('off', mode == 'hand');
  go.classList.toggle('skip', mode == 'grow');
  $('dot').classList.toggle('off', mode != 'empty');
  $('undo').hidden = !(mode == 'draw' || (mode == 'empty' && state.before));
  $('dial').classList.toggle('off', mode != 'grown');
  $('save').classList.toggle('off', mode != 'grown');
  $('tag').classList.toggle('off', mode != 'grown');
  if (mode == 'grown') fillTag();
  tell();
  if (mode == 'grown') {
    const answer = verdict().join('. ');
    const tall = state.tree.height.toFixed(0);
    $('live').textContent = answer;
    canvas.setAttribute('aria-label', `A landscape with your tree on a hill, ${tall} metres tall. ${answer}`);
  }
  remember();
}

/* ---------- growing ---------- */

// How high the ground is, in metres, x metres from the middle.
const floorAt = (x) => -(groundY(view.width / 2 + x * view.scale) - view.ground) / view.scale;

// "many" is where the slider goes, for a tree that comes back after a reload.
function grow(strokes, atOnce = still, many = 0) {
  const tree = growShape(strokes, floorAt);
  if (!tree) return;
  dropTree(state.tree);
  dropTree(state.old);
  tree.id = ++state.planted;
  Object.assign(state, { tree: loadTree(tree), old: null, strokes, extra: 0, small: '' });
  $('many').value = many;
  fillDial();
  if (atOnce) {
    Object.assign(state, { growth: 1, head: 99, paid: Math.min(1, tree.kg / debt().kg), ink: 0, pause: 0 });
    state.years = payday();
    paint();
    place();
    setMode('grown');
  } else {
    Object.assign(state, { growth: 0, head: 0, paid: 0, ink: 1, pause: 0.55, years: tree.years });
    place(true);
    if (state.tag) state.tag.out = -1.4; // it drops half a second after the tree has finished
    setMode('grow');
  }
}

function clearSky() {
  if (state.tree) {
    dropTree(state.old);
    Object.assign(state, { old: state.tree, oldGrowth: state.growth, blow: still ? 1 : 0, tree: null });
  }
  if (state.strokes.length) state.before = state.strokes;
  Object.assign(state, { strokes: [], extra: 0, head: 0, paid: 0, flow: 0, hand: null, ink: 1 });
  paint();
  place(true);
}

function drawForMe() {
  if (state.mode != 'empty') clearSky();
  const strokes = DOODLES[state.nextDoodle++ % DOODLES.length];
  state.mine = true;
  if (still) {
    grow(strokes);
    return;
  }
  const lengths = strokes.map(strokeLength);
  state.hand = { strokes, lengths, total: lengths.reduce((a, b) => a + b), time: 0, takes: 1.25 };
  setMode('hand');
}

// Stands the person somewhere. They're 1.72 m tall, and the picture of them is 172 units.
function stand(x, scale) {
  const size = (1.72 * scale) / 172;
  state.personX = x;
  $('you').style.transform = `translate(${x - 35 * size}px,${groundY(x) - 171 * size + 3}px) scale(${size})`;
}

// Finds them a place next to the tree.
function place(walk) {
  if (thicket.open) return; // they have more to do there
  const { width, scale } = view;
  const { tree } = state;
  let x = width / 2 + 1.6 * scale;
  if (tree) {
    const trunk = width / 2 + tree.x * scale;
    const gap = clamp(tree.crown * 0.42, 1.6, 4.6) * scale;
    x = trunk + gap;
    if (x > width - 22) x = trunk - gap;
    if (x < 16) x = clamp(trunk + 1.3 * scale, 18, width - 18);
  }
  const you = $('you');
  you.classList.remove('walk');
  if (walk && !still && state.time && Math.abs(x - state.personX) > 0.7 * scale) {
    void you.getBoundingClientRect(); // makes the browser restart the walk
    you.classList.add('walk');
  }
  stand(x, scale);
  tieTag();
}

/* ---------- the tag ---------- */

// In US dollars. The page says these out loud as well, on the cards and in "How it works".
const TREE_PRICE = 1; // what the charity asks for a real tree
const TONNE_PRICE = 25; // about what well-rated tree-planting credits cost in 2026
const MACHINE_PRICE = 1000; // about what it costs to have machines pull a tonne back out of the air

// Opens the charity's own checkout with that many trees in it. The long number is its one-dollar tree. If
// this ever stops working, look for a new one in https://onetreeplanted.org/products/one-dollar.json.
// Adding ?storefront=true would stop at the basket first, but its shop swaps that page for its homepage.
const plantLink = (count) => `https://onetreeplanted.org/cart/31367539621950:${count}`;

const dollars = (x) => `US$${digits(x)}`;
const roughly = (x) => +x.toPrecision(2);
const money = (x) => (x < 1e6 ? dollars(roughly(x)) : `US$${roughly(x / 1e6)} million`);

// For your own trip it offers as many real trees as there are on the page. For the jets it's the bill.
function fillTag() {
  const count = howMany();
  const [name, note] = $('tag').children;
  if (state.what == 'jets') {
    name.textContent = money(flyer().tonnes * TONNE_PRICE);
    note.textContent = 'to offset this';
  } else {
    name.textContent = count == 1 ? 'Plant it' : `Plant ${count}`;
    note.textContent = `for real, ${dollars(count * TREE_PRICE)}`;
  }
  name.style.setProperty('--fit', Math.min(1, 9 / name.textContent.length));
  note.style.setProperty('--fit', 1);
}

// Finds a branch to tie it to, on the side away from the person: as low as possible, but with room
// for the tag to hang clear of the grass.
function tieTag() {
  const { tree, personX } = state;
  if (!tree) return;
  const { width, scale, ground } = view;
  const half = $('tag').offsetWidth / 2;
  const tall = $('tag').offsetHeight;
  const trunk = width / 2 + tree.x * scale;
  const side = personX > trunk ? -1 : 1;
  const aim = clamp(trunk + side * Math.max(half + 16, tree.crown * scale * 0.3), half + 8, width - half - 8);
  let best = null;
  const { branches } = tree;
  for (let i = 0; i < branches.length; i += 11) {
    const [x, y, z] = branches.subarray(i + 3, i + 6);
    const at = trunk + x * scale;
    const top = ground - (tree.y + y) * scale;
    const room = groundY(at) - 14 - tall - top; // the longest the string can be
    if (room < 12 || at < half + 8 || at > width - half - 8) continue;
    // too far to the side counts for twice as much as too high
    const score = top - Math.max(0, Math.abs(at - aim) - 8) * 2 - Math.abs(z) * scale * 0.4;
    if (!best || score > best.score) best = { score, point: [x, y, z], string: Math.min(room, 34) + 14 };
  }
  // a tiny tree has nothing to hang it from, so there it goes on a stick in the ground
  if (!best || tree.height * scale < tall * 2.1) {
    const x = clamp(trunk + side * (half + 16), half + 8, width - half - 8);
    best = { stuck: [x, groundY(x) - 28 - tall] };
  }
  $('tag').classList.toggle('stuck', !!best.stuck);
  state.tag = { ...best, half, out: state.tag?.out ?? 1, angle: 0, speed: 0 };
}

// Where a point on the tree is on the page right now. toPage() in shaders.js does the same.
function toPage([x, y, z]) {
  const { tree, time } = state;
  const { width, scale, ground } = view;
  const turn = still ? 0 : 0.1 * Math.sin(time * 0.23) + state.turn;
  const wave = Math.sin(time * 0.9 + y * 0.12) * 0.01 + Math.sin(time * 2.1 + x * 0.5 + y * 0.31) * 0.0032;
  const sway = still ? 0 : (Math.max(y, 0) / tree.height) ** 1.6 * tree.height * wave;
  return [
    width / 2 + (tree.x + x * Math.cos(turn) + z * Math.sin(turn) + sway) * scale,
    ground - (tree.y + y) * scale,
  ];
}

function swingTag(dt) {
  const { tag, time } = state;
  if (!tag || state.mode != 'grown') return;
  const { style } = $('tag');
  if (still) tag.out = 1;
  else {
    if (tag.out < 0 && tag.out + dt / 0.35 >= 0) tag.speed = 1.6; // dropping makes it swing
    tag.out = Math.min(1, tag.out + dt / 0.35);
    const wind = Math.sin(time * 0.9) * 0.9 + Math.sin(time * 2.3 + 1) * 0.7;
    tag.speed += (wind - 42 * tag.angle - 1.7 * tag.speed) * dt;
    tag.angle += tag.speed * dt;
  }
  style.opacity = clamp(tag.out * 3);
  style.visibility = tag.out > 0 ? '' : 'hidden';
  if (tag.stuck) {
    style.transform = `translate(${tag.stuck[0] - tag.half}px,${tag.stuck[1]}px)`;
    return;
  }
  const [x, y] = toPage(tag.point);
  const string = tag.string * ease(tag.out);
  style.setProperty('--string', `${string.toFixed(1)}px`);
  style.transform = `translate(${x - tag.half}px,${y + string - 14}px) rotate(${tag.angle}rad)`;
}

/* ---------- the pencil ---------- */

const pen = ink.getContext('2d');
let current = null; // the line being drawn right now

const inMetres = (e) => {
  const r = stage.getBoundingClientRect();
  const x = (e.clientX - r.left - view.width / 2) / view.scale;
  return [x, Math.max(floorAt(x), (view.ground - (e.clientY - r.top)) / view.scale)];
};

function trace(stroke) {
  if (stroke.length < 2) return;
  const X = (p) => view.width / 2 + p[0] * view.scale;
  const Y = (p) => view.ground - p[1] * view.scale;
  pen.moveTo(X(stroke[0]), Y(stroke[0]));
  for (let i = 1; i < stroke.length - 1; i++) {
    const p = stroke[i];
    const next = stroke[i + 1];
    pen.quadraticCurveTo(X(p), Y(p), (X(p) + X(next)) / 2, (Y(p) + Y(next)) / 2);
  }
  const end = stroke[stroke.length - 1];
  pen.lineTo(X(end), Y(end));
}

function paint() {
  const { hand } = state;
  pen.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  pen.clearRect(0, 0, view.width, view.height);
  if (thicket.open || (state.ink <= 0 && !current && !hand)) return;

  let strokes = state.strokes;
  if (hand) {
    // only as much of the doodle as has been drawn by now
    strokes = [];
    let left = ease(hand.time / hand.takes) * hand.total;
    for (let i = 0; i < hand.strokes.length && left > 0; i++) {
      const length = hand.lengths[i];
      if (left >= length) strokes.push(hand.strokes[i]);
      else {
        const fine = resample(hand.strokes[i], 0.1);
        strokes.push(fine.slice(0, Math.max(2, Math.round((fine.length * left) / length))));
      }
      left -= length;
    }
  }

  pen.globalAlpha = hand || current ? 1 : state.ink;
  pen.strokeStyle = getComputedStyle(stage).color;
  pen.lineWidth = clamp(view.scale * 0.15, 3, 4.6);
  pen.lineCap = pen.lineJoin = 'round';
  pen.beginPath();
  strokes.forEach(trace);
  if (current && current.moved) trace(current.points);
  pen.stroke();
}

const nextSeason = () => {
  state.heading = Math.round(state.heading) + 1;
  if (still) state.settled = state.heading;
};
// The shorter way round, or straight there.
function goToSeason(season, atOnce = still) {
  state.settled = (state.settled % 4) + 4;
  const ahead = (season - state.settled + 8) % 4;
  state.heading = Math.round(state.settled + (ahead > 2 ? ahead - 4 : ahead));
  if (atOnce) state.settled = state.heading;
}
// The drawing layer covers the sun, so a tap there has to be noticed here.
// The real button underneath is for keyboards and screen readers.
const overSun = (e) => {
  const r = stage.getBoundingClientRect();
  const [x, y, size] = view.sun;
  return Math.hypot(e.clientX - r.left - x, e.clientY - r.top - y) < size + 14;
};

ink.addEventListener('pointerdown', (e) => {
  if (thicket.open) {
    pull.down(e);
    return;
  }
  if (current || e.button) return;
  ink.setPointerCapture(e.pointerId);
  current = { id: e.pointerId, points: [inMetres(e)], x: e.clientX, y: e.clientY, moved: false };
});

ink.addEventListener('pointermove', (e) => {
  if (!current) state.turnTo = e.pointerType == 'mouse' ? (e.clientX / view.width - 0.5) * -0.22 : 0;
  if (thicket.open) {
    pull.move(e);
    return;
  }
  if (!current) {
    ink.style.cursor = overSun(e) ? 'pointer' : '';
    return;
  }
  if (e.pointerId !== current.id) return;
  // a fast hand moves several times between two frames, and these are all of them
  const all = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  for (const one of all.length ? all : [e]) {
    const p = inMetres(one);
    const last = current.points[current.points.length - 1];
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) * view.scale > 1.5) current.points.push(p);
  }
  // a shaky tap isn't a drawing
  if (!current.moved && Math.hypot(e.clientX - current.x, e.clientY - current.y) > 7) {
    current.moved = true;
    if (state.mode != 'draw') {
      clearSky();
      state.mine = true;
      setMode('draw');
    }
  }
  if (current.moved) paint();
});

const lift = (e) => {
  if (thicket.open) pull.up(e);
  if (!current || e.pointerId !== current.id) return;
  const { moved, points } = current;
  current = null;
  if (moved) {
    state.strokes.push(points.map((p) => p.map((v) => +v.toFixed(3))));
    paint();
    tell();
    remember();
  } else if (e.type == 'pointerup' && overSun(e)) nextSeason();
};
ink.addEventListener('pointerup', lift);
ink.addEventListener('pointercancel', lift);

/* ---------- the buttons ---------- */

function undo() {
  if (state.mode == 'empty' && state.before) grow(state.before, true);
  if (state.mode != 'draw') return;
  state.strokes.pop();
  if (!state.strokes.length) {
    if (state.before) grow(state.before, true);
    else setMode('empty');
  }
  paint();
  tell();
}

function skip() {
  Object.assign(state, { growth: 1, pause: 0, head: 99, ink: 0 });
  paint();
  setMode('grown');
}

$('go').onclick = () => {
  if (state.mode == 'draw') grow(state.strokes);
  else if (state.mode == 'grow') skip();
  else if (state.mode == 'empty') drawForMe();
  else {
    clearSky();
    setMode('empty');
  }
};
$('undo').onclick = undo;
$('sun').onclick = nextSeason;

$('why').onclick = () => {
  $('sums').showModal();
  // the thicket has a part of its own
  if (thicket.open) $('about-thicket').scrollIntoView();
  else $('about-thicket').parentElement.scrollTop = 0;
};
for (const box of document.querySelectorAll('dialog')) {
  box.querySelector('.shut').onclick = () => box.close();
  box.onclick = (e) => {
    if (e.target == box) box.close(); // a click outside the box
  };
}

addEventListener('keydown', (e) => {
  const { tagName } = e.target;
  if (document.querySelector('dialog[open]') || tagName == 'SELECT' || tagName == 'INPUT') return;
  if (thicket.open) {
    if (e.key == 'ArrowLeft') goAlong(thicket.chosen - 1);
    if (e.key == 'ArrowRight') goAlong(thicket.chosen + 1);
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key == 'z') {
    e.preventDefault();
    undo();
  } else if (e.key == 'Enter' && state.mode == 'draw' && tagName != 'BUTTON') grow(state.strokes);
});

/* ---------- the sentence and the slider ---------- */

const LIVING = { ...CO2_PER_PERSON, ...CO2_WITHOUT_IMPORTS };
const lands = Object.keys(LIVING)
  .filter((name) => name != 'World')
  .sort(new Intl.Collator('en').compare);
$('land').append(new Option('the world, on average', 'World'), ...lands.map((name) => new Option(name)));
$('who').append(...JET_SET.map(({ name }) => new Option(name)));

// "in the Bahamas", but "in Iceland"
const needsThe =
  /^United|(Islands|Republic|Netherlands)$|^(Bahamas|Comoros|Gambia|Maldives|Philippines|Seychelles)$/;

// A menu is as wide as its longest option, so make it only as wide as what's chosen.
function fitMenu(menu) {
  if (!menu.offsetWidth) return; // it isn't showing
  const ruler = document.createElement('span');
  ruler.className = 'ruler';
  ruler.textContent = menu.selectedOptions[0].text;
  menu.before(ruler);
  const width = ruler.getBoundingClientRect().width + parseFloat(getComputedStyle(menu).paddingRight);
  menu.style.width = `${Math.ceil(width + 1)}px`;
  ruler.remove();
}

function fitMenus() {
  const lines = document.querySelectorAll('#trip span, #country, #flyer');
  for (const line of lines) line.style.fontSize = '';
  document.querySelectorAll('select').forEach(fitMenu);

  // The longest names get smaller letters on a phone, so they still fit on one line. This font
  // draws small letters slightly wider, which is what the 0.98 is for.
  const { width, paddingLeft } = getComputedStyle($('head'));
  const room = parseFloat(width) - 2 * parseFloat(paddingLeft);
  for (const line of lines) {
    if (line.offsetWidth <= room) continue;
    line.style.fontSize = `${(room / line.offsetWidth) * 0.98}em`;
    line.querySelectorAll('select').forEach(fitMenu);
  }
}

function fillDial() {
  const many = $('many');
  many.style.setProperty('--share', `${(many.value / many.max) * 100}%`);
  many.setAttribute('aria-valuetext', plural(howMany(), 'tree'));
}

// Shows the parts of the sentence that go with the question.
function fillSentence() {
  state.what = $('what').value;
  state.seat = $('seat').value;
  $('trip').hidden = state.what != 'fly';
  $('country').hidden = state.what != 'live';
  $('flyer').hidden = state.what != 'jets';
  for (const id of ['from', 'to']) {
    const { name, country } = state[id];
    $(id).textContent = name;
    $(id).setAttribute('aria-label', `Flying ${id} ${name}, ${country.name}`);
  }

  const land = $('land').value;
  $('the').hidden = !needsThe.test(land);
  // "How it works" gives an example of a country with no imports counted, so make it this one if it can
  if (land in CO2_WITHOUT_IMPORTS) $('example').textContent = needsThe.test(land) ? `the ${land}` : land;

  write('amount', amount());
}

function ask() {
  const before = state.what;
  fillSentence();
  if ((before == 'jets') != (state.what == 'jets')) $('many').value = 0; // the slider means something else now
  fillDial();
  if (state.tree && state.mode == 'grown') {
    Object.assign(state, { head: still ? 99 : 0, paid: 0, years: still ? payday() : state.tree.years });
    setMode('grown');
  } else tell();
  remember();
  measure();
}
for (const id of ['what', 'seat', 'land', 'who']) $(id).addEventListener('change', ask);

$('many').addEventListener('input', () => {
  fillDial();
  fillTag();
  if (state.tag) state.tag.speed += 0.5;
  if (still) state.years = payday();
  tell();
});
$('many').addEventListener('change', () => {
  $('live').textContent = verdict().join('. ');
  remember();
});

/* ---------- remembering your tree ---------- */

// This stays in the browser. A drawing only goes to the server once you've planted it (see store.js).
const MEMORY = 'return-thicket-1';
let started = false;

function remember() {
  if (!started) return;
  const { mode } = state;
  const memory = {
    what: state.what,
    from: state.from.code,
    to: state.to.code,
    seat: state.seat,
    land: $('land').value,
    who: $('who').value,
    many: +$('many').value,
    mine: state.mine,
    drawing: mode == 'draw',
    strokes: mode == 'grown' || mode == 'draw' ? state.strokes : state.before || [],
  };
  try {
    localStorage.setItem(MEMORY, JSON.stringify(memory));
  } catch {
    // some browsers don't allow it, and the page works without
  }
}

function recall() {
  try {
    return JSON.parse(localStorage.getItem(MEMORY)) || {};
  } catch {
    return {};
  }
}

const isPoint = (p) => Array.isArray(p) && p.length == 2 && p.every(Number.isFinite);
const isDrawing = (d) =>
  Array.isArray(d) && d.length > 0 && d.every((s) => Array.isArray(s) && s.every(isPoint));

/* ---------- saving a picture ---------- */

async function picture() {
  const { width, height, dpr, ground, dip, words } = view;
  render();
  const sheet = document.createElement('canvas');
  sheet.width = canvas.width;
  sheet.height = canvas.height;
  const pen = sheet.getContext('2d');
  pen.drawImage(canvas, 0, 0);
  pen.scale(dpr, dpr);

  // the person
  const you = $('you').cloneNode(true);
  you.querySelectorAll('#can, #drops').forEach((thing) => thing.remove()); // style.css hides them here
  you.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  you.setAttribute('width', 70);
  you.setAttribute('height', 172);
  you.removeAttribute('style');
  const image = new Image();
  const soil = state.dark ? '#0c1a18' : '#17302b';
  image.src = 'data:image/svg+xml,' + encodeURIComponent(you.outerHTML.replaceAll('var(--ground)', soil));
  await image.decode();
  const at = new DOMMatrix($('you').style.transform);
  pen.drawImage(image, at.e, at.f, 70 * at.a, 172 * at.d);

  // the sentence, broken into lines
  const serif = getComputedStyle($('big')).fontFamily;
  const chosen = (id) => $(id).selectedOptions[0].text;
  let sentence = `Draw a tree to soak up ${chosen('what')}`;
  if (state.what == 'fly') sentence += ` from ${state.from.name} to ${state.to.name} in ${chosen('seat')}`;
  if (state.what == 'live') sentence += ` in ${$('the').hidden ? '' : 'the '}${chosen('land')}`;
  if (state.what == 'jets') sentence += `, courtesy of ${chosen('who')}`;
  const size = clamp(width * 0.032, 21, 38);
  pen.textAlign = 'center';
  pen.fillStyle = state.dark ? '#fdf3e4' : '#17302b';
  pen.font = `${size}px ${serif}`;
  const lines = [''];
  for (const word of sentence.split(' ')) {
    const longer = `${lines[lines.length - 1]} ${word}`.trim();
    if (pen.measureText(longer).width > Math.min(width - 44, size * 21)) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  const under = $('amount').offsetHeight + 6; // the small line goes below it
  lines.forEach((line, i) => {
    pen.fillText(line, width / 2, words - under - (lines.length - 1 - i) * size * 1.26 - size * 0.25);
  });
  pen.globalAlpha = 0.86;
  pen.font = getComputedStyle($('amount')).font;
  pen.fillText($('amount').textContent, width / 2, words - 6);
  pen.globalAlpha = 1;

  // the answer
  const [big, sub] = verdict();
  const y = ground + dip + (height - ground - dip) * 0.42;
  pen.fillStyle = '#fdf3e4';
  pen.font = `${clamp(width * 0.05, 34, 56)}px ${serif}`;
  pen.fillText(big, width / 2, y);
  pen.font = `${clamp(width * 0.018, 14, 18)}px ${getComputedStyle(document.body).fontFamily}`;
  pen.globalAlpha = 0.8;
  sub.split('\n').forEach((line, i) => pen.fillText(line, width / 2, y + 34 + i * 24));
  return new Promise((done) => sheet.toBlob(done, 'image/png'));
}

$('save').onclick = async () => {
  const button = $('save');
  button.disabled = true;
  try {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(await picture());
    link.download = 'my-tree.png';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  } finally {
    button.disabled = false;
  }
};

/* ---------- time passes ---------- */

// Moves a value towards a target, quickly at first and then slower.
const towards = (value, target, speed, dt) => value + (target - value) * (1 - Math.exp(-dt * speed));

// What's going on in the view with the drawing.
function tickAnswer(dt) {
  const { hand } = state;
  if (hand) {
    hand.time += dt;
    paint();
    if (hand.time > hand.takes + 0.25) {
      state.hand = null;
      grow(hand.strokes);
    }
  }

  if (state.old) {
    state.blow += dt / 1.1;
    if (state.blow >= 1) {
      dropTree(state.old);
      state.old = null;
    }
  }

  const { tree } = state;
  if (tree) {
    if (state.head < 99) state.head += dt / { fly: 2.1, drive: 3.2, live: 2.6, jets: 2.1 }[state.what];

    if (state.mode == 'grow') {
      if (state.pause > 0) state.pause -= dt;
      else {
        state.growth = Math.min(1, state.growth + dt / 7.4);
        const fading = 1 - ease((state.growth - 0.04) / 0.42);
        if (fading !== state.ink) {
          state.ink = fading;
          paint();
        }
        tell();
        if (state.growth >= 1) setMode('grown');
      }
    }

    // the trail disappears as the trees soak it up, but not before there is one
    const growing = state.mode == 'grow';
    const count = state.mode == 'grown' ? howMany() : 1;
    const early = state.head < view.trails.at(-1).wait + 0.85;
    const due = early ? 0 : Math.min(1, (count * tree.kg * state.growth ** LATE) / debt().kg);
    state.paid = towards(state.paid, due, growing ? 6 : 2.2, dt);
    if (due - state.paid < 0.002) state.paid = due;
    const busy = growing ? state.growth > 0.02 && state.growth < 0.985 && due < 1 : due - state.paid > 0.01;
    state.flow = towards(state.flow, busy ? 1 : 0, 3, dt);
    state.extra = towards(state.extra, shown(count) - 1, 4.5, dt);

    if (state.what == 'jets' && state.mode == 'grown' && state.years != payday()) {
      const [now, end] = [state.years, payday()].map(Math.log);
      state.years = Math.abs(now - end) < 1e-5 ? payday() : Math.exp(towards(now, end, 3.6, dt));
      tell();
    }
  }

  swingTag(dt);

  const top = tree ? tree.height * Math.max(state.growth, 1e-4) ** 0.62 * view.scale : 0;
  const crowded = tree && top > view.ground - view.words - 4;
  state.mist = towards(state.mist, crowded ? 1 : 0, 5, dt);
}

function tick(dt) {
  state.time += dt;
  if (thicket.open) tickThicket(dt);
  else tickAnswer(dt);

  // two quick years go by while the tree grows, and end in the season they began
  if (state.settled !== state.heading && state.mode != 'grow')
    state.settled += clamp(state.heading - state.settled, -dt * 0.46, dt * 0.46);
  const years = state.mode == 'grow' || state.growth < 1 ? 8 * (state.growth - 1) + 8 : 0;
  state.season = state.settled + years;

  state.turn = towards(state.turn, state.turnTo, 2, dt);
}

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.12, (now - last) / 1000 || 0);
  last = now;
  tick(dt);
  render();
}

/* ---------- starting up ---------- */

// The menus change the height of the sentence, and that changes the layout, so it's done twice.
function measure() {
  layout();
  fitMenus();
  layout();
  state.small = '';
  if (thicket.open) arrangeThicket();
  paint();
  place();
}

// Dark if that's what you like, and in your thicket also when it's dark outside.
const nightMode = matchMedia('(prefers-color-scheme: dark)');
function setLight() {
  const dark = nightMode.matches || (thicket.open && isNight());
  document.documentElement.style.colorScheme = dark ? 'dark' : '';
  if (dark === state.dark) return;
  state.dark = dark;
  state.small = '';
  drawSprites();
  paint();
}

// Guess where they live from their clock, or else their language, and start there.
function guessHome() {
  // time zones are named after places, like Europe/London or America/Indiana/Knox
  const { timeZone = '' } = Intl.DateTimeFormat().resolvedOptions();
  const [, ...places] = timeZone.split('/').map(plain);
  // the first match for some words that has this place as one of its names, or is in it
  const cityFor = (words, place) => {
    const isIt = (name) => name == place || name.startsWith(`${place} `); // Canary is the Canary Islands
    return findCities(words).find(({ city }) => [...city.names, ...city.areas].some(isIt))?.city;
  };
  const { cities = [] } = COUNTRIES.get(navigator.language.match(/-([A-Z]{2})\b/)?.[1]) ?? {};
  const [london, newYork] = [AIRPORTS.get('LHR'), AIRPORTS.get('JFK')];
  // two islands whose time zones are named like cities in the US
  const islands = { 'Pacific/Chatham': 'CHT', 'Pacific/Norfolk': 'NLK' };
  const home =
    AIRPORTS.get(islands[timeZone]) ??
    cityFor(places.join(' '), places.at(-1)) ??
    cityFor(places[0] ?? '', places[0]) ??
    [...cities].sort(biggestFirst)[0] ??
    london;
  const isAmerican = timeZone.startsWith('America') && home != london;
  Object.assign(state, { from: home, to: home == newYork || isAmerican ? london : newYork });
  Object.assign(thicket, { lat: home.lat, months: almanac(home.lat) });

  const same = (name) => plain(name) == plain(home.country.name);
  $('land').value = lands.find(same) ?? 'World';
}

// Saved as an airport code. Older versions of the page saved the name of the city.
const savedCity = (saved) =>
  typeof saved == 'string' ? (AIRPORTS.get(saved) ?? findCities(saved)[0]?.city) : undefined;

function start() {
  guessHome();
  const memory = recall();
  for (const id of ['what', 'seat', 'land', 'who']) {
    const saved = plain(`${memory[id]}`); // some countries have had their accents put right since
    const option = [...$(id).options].find((o) => plain(o.value) == saved);
    if (option) option.selected = true;
  }
  const [from, to] = [savedCity(memory.from), savedCity(memory.to)];
  if (from && to && from != to) Object.assign(state, { from, to });

  if (!gl) {
    fillSentence();
    fitMenus();
    $('head').inert = true;
    write('big', 'No WebGL here');
    write('sub', 'This page needs a browser with graphics switched on.');
    for (const id of ['ink', 'sun', 'you', 'dial', 'save', 'mine', 'right']) $(id).setAttribute('hidden', '');
    return;
  }
  makeGL();
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => location.reload());

  setLight();
  nightMode.addEventListener('change', setLight);
  ask();

  if ((memory.mine || memory.drawing) && isDrawing(memory.strokes)) {
    state.mine = !!memory.mine;
    if (memory.drawing) {
      Object.assign(state, { strokes: memory.strokes, ink: 1 });
      setMode('draw');
      paint();
    } else grow(memory.strokes, true, memory.many || 0);
  } else grow(DOODLES[0]);

  started = true;
  new ResizeObserver(measure).observe(stage);
  document.fonts.ready.then(measure);
  requestAnimationFrame(frame);

  thicket.email = recallText(LOGIN);
  if (location.hash == '#thicket') visitThicket();
}

start();
