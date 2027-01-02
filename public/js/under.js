'use strict';

// What's under your thicket. The page slides up, and there are the roots, and whoever lives there.

const BELOW = 0.24 / 1.24; // how much of a tree's CO2 is in its roots

const under = {
  open: false,
  up: 0, // how many pixels the page has moved up
  top: 0, // y of the ground in the middle
  high: 0, // how much soil there is to see, without the part with the words
  key: '', // what the roots were last drawn from
  threads: [], // the fungi between the roots, for the little lights
  time: 0,
  worm: { x: 0.3, way: 1, rest: 0 },
  left: 0, // seconds until they stop talking
  talker: null,
  said: {},
};
const deep = $('under');
const [earth, lights] = [$('earth'), $('lights')];

/* ---------- how roots grow ---------- */

// The same way as the branches in tree.js: points in the soil pull on whatever is near, and every root is as
// thick as all it carries. Everything's in metres from the foot of a tree that's done growing, and y is down.
const rooted = new WeakMap();
function rootsOf(tree) {
  if (!rooted.has(tree)) rooted.set(tree, growRoots(tree, seeded(Math.round(tree.height * 977) + 3)));
  return rooted.get(tree);
}

const COLLAR = 2.15; // how much wider the foot of a trunk is than the trunk. See "flare" in tree.js

function growRoots(tree, random) {
  const trunk = (tree.trunk / 200) * 1.5;
  const [stout, belly] = clothes.uStout; // see "wood" in shaders.js
  const foot = trunk * (COLLAR + stout * (1 + 0.18 * belly));
  const half = Math.max(tree.right, -tree.left, tree.height * 0.3);
  const wide = half * 1.3 + tree.height * 0.2;
  const deep = tree.height * 0.74;
  const step = tree.height * 0.013;
  const [X, Y, parent, along, load] = [[0], [0], [-1], [0], [0]];
  const add = (from, x, y) => {
    along.push(along[from] + Math.hypot(x - X[from], y - Y[from]));
    parent.push(from);
    load.push(0);
    Y.push(from ? Math.max(y, Math.min(step * 0.6, Y[from] + step * 0.7)) : y);
    return X.push(x) - 1;
  };

  // Every big one splits into smaller ones, left and right in turn, which soon go along with it again.
  const fork = (line, times) => {
    let side = random() < 0.5 ? 1 : -1;
    const gap = line.length / (times + 1.6);
    for (let at = gap * (0.7 + 0.5 * random()); at < line.length - 5; at += gap * (0.7 + 0.5 * random())) {
      const i = line[Math.round(at)];
      const p = line[Math.max(0, Math.round(at) - 3)];
      const way = Math.atan2(Y[i] - Y[p], X[i] - X[p]);
      const steps = Math.round((line.length - at) * (0.55 + 0.4 * random()) + 4);
      const [off, phase] = [side * (0.55 + 0.45 * random()), random() * 50];
      const twig = [i];
      for (let k = 0, from = i; k < steps; k++) {
        const t = k / steps;
        const angle = way + off * (1 - 0.65 * t) + (bumps(k * 0.16 + phase, 4, 6) - 0.5) * 2.1;
        from = add(from, X[from] + Math.cos(angle) * step, Y[from] + Math.sin(angle) * step);
        twig.push(from);
      }
      if (times > 1) fork(twig, times - 1);
      side = -side;
    }
  };

  // the big ones come out of the trunk like its toes, and then level off
  const mains = clothes.palm ? 15 : 7;
  for (let i = 0; i < mains; i++) {
    const t = (i + 0.5) / mains;
    const lean = 2 * t - 1 + (random() - 0.5) * 0.12; // from all the way left to all the way right
    const flat = Math.abs(lean);
    const far = lean * wide * (0.5 + 0.32 * random()) * (clothes.palm ? 0.8 : 1);
    const low = deep * lerp(0.86, 0.1, flat ** 0.75) * (0.8 + 0.4 * random());
    const start = [lean * foot * 0.5, -foot * 0.55]; // inside the trunk, where nobody sees it
    const bends = [
      [start[0] + far * 0.07, foot * 1.2 + low * 0.34],
      [far * 0.55, low * lerp(0.62, 1.02, flat)],
      [far, low],
    ];
    const long = Math.hypot(far, low) * 1.1;
    const phase = random() * 50;
    let from = add(0, ...start);
    const main = [from];
    for (let along = step; along < long; along += step) {
      const s = along / long;
      const at = [0, 1].map(
        (k) =>
          (1 - s) ** 3 * start[k] +
          3 * s * (1 - s) ** 2 * bends[0][k] +
          3 * s * s * (1 - s) * bends[1][k] +
          s ** 3 * bends[2][k],
      );
      const sway = tree.height * 0.05 * Math.min(1, s * 4);
      const wobble = (row) => (bumps(s * 5 + phase, row, 2) - 0.5) * sway;
      from = add(from, at[0] + wobble(3), at[1] + wobble(8));
      main.push(from);
    }
    if (!clothes.palm) fork(main, 2);
  }

  // Most of them stay near the surface. They leave gaps, as there's always a stone or somebody's pipe.
  const reach = tree.height * 0.15;
  const touch = step * 2.6;
  const cells = new Map();
  const cell = (x, y) => Math.floor(x / reach) * 1000 + Math.floor(y / reach);
  const points = [];
  for (let i = 0; i < 4000 && points.length < (clothes.palm ? 300 : 620); i++) {
    const side = 2 * random() - 1;
    const x = side * wide;
    const y = deep * (0.16 + 0.9 * (1 - Math.abs(side)) ** 0.8) * random() ** 1.25 + step;
    if (bumps(x / reach + 40, y / reach / 0.8, 5) < 0.43) continue;
    const point = { x, y, near: -1, gap: reach * reach };
    points.push(point);
    const key = cell(x, y);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(point);
  }
  const look = (i) => {
    for (const dx of [-1, 0, 1])
      for (const dy of [-1, 0, 1])
        for (const point of cells.get(cell(X[i], Y[i]) + dx * 1000 + dy) ?? []) {
          const gap = (point.x - X[i]) ** 2 + (point.y - Y[i]) ** 2;
          if (gap < touch * touch) point.done = true;
          else if (gap < point.gap) Object.assign(point, { gap, near: i });
        }
  };
  for (let i = 1; i < X.length; i++) look(i);
  const sides = [];
  for (let round = 0; round < 110 && X.length < 3200; round++) {
    const pulls = new Map();
    for (const { x, y, near, gap, done } of points) {
      if (done || near < 0 || sides[near] > 1) continue;
      const pull = pulls.get(near) ?? [0, 0];
      const far = Math.sqrt(gap);
      pulls.set(near, [pull[0] + (x - X[near]) / far, pull[1] + (y - Y[near]) / far]);
    }
    if (!pulls.size) break;
    for (const [i, [px, py]] of pulls) {
      const p = Math.max(parent[i], 0);
      const on = Math.hypot(X[i] - X[p], Y[i] - Y[p]) || 1;
      const long = Math.hypot(px, py) || 1;
      // they'd rather carry on the way they were going, which is what makes them look like roots
      const habit = sides[i] ? 0.35 : 2;
      const sink = Math.max(0, 1 - Math.abs(X[i]) / wide / 0.4); // below the trunk, down is the way to go
      const x = px / long + ((X[i] - X[p]) / on) * habit + (random() - 0.5) * 0.5;
      const y = py / long + ((Y[i] - Y[p]) / on) * habit + (random() - 0.5) * 0.5 + sink;
      const all = Math.hypot(x, y) || 1;
      sides[i] = (sides[i] ?? 0) + 1;
      look(add(i, X[i] + (x / all) * step, Y[i] + (y / all) * step));
    }
  }

  const heir = []; // which of the ones that grow from here is the thickest
  for (let i = X.length - 1; i > 0; i--) {
    load[i] += 1;
    const p = parent[i];
    load[p] += load[i];
    if (!(load[heir[p]] > load[i])) heir[p] = i;
  }
  const furthest = along.reduce((a, b) => Math.max(a, b));
  const nodes = X.map((x, i) => {
    const near = 1 + 0.55 * Math.exp(-along[i] / (foot * 1.5));
    const thick = clothes.palm ? 0.13 : Math.min(0.54, (load[i] / load[0]) ** 0.47) * near;
    return { x, y: Y[i], thick: foot * thick, born: (along[i] / furthest) * 0.9 };
  });
  // one line from where it splits off to its tip, and so on for all of its sides. Thick ones go on top
  const lines = [];
  for (let i = 1; i < X.length; i++) {
    if (parent[i] && heir[parent[i]] == i) continue;
    const line = parent[i] ? [nodes[parent[i]]] : [];
    for (let k = i; k; k = heir[k]) line.push(nodes[k]);
    // a stub looks like the tooth of a comb
    if (line.length > 4) lines.push({ line, load: load[i] });
  }
  lines.sort((a, b) => a.load - b.load);
  return { foot, deep, lines: lines.map(({ line }) => line) };
}

/* ---------- drawing them ---------- */

const LIGHT = [-0.55, -0.83]; // the same as for the trunk in shaders.js

// Fills a line that gets thinner. "share" is how much of the thickness, and "off" how far to the light.
function ribbon(pen, spots, share = 1, off = 0) {
  const [left, right] = [[], []];
  spots.forEach(([x, y, r], i) => {
    const [a, b] = [spots[Math.max(0, i - 1)], spots[Math.min(spots.length - 1, i + 1)]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, ny] = [(-(b[1] - a[1]) / long) * r * share, ((b[0] - a[0]) / long) * r * share];
    const [cx, cy] = [x + LIGHT[0] * r * off, y + LIGHT[1] * r * off];
    left.push([cx + nx, cy + ny]);
    right.push([cx - nx, cy - ny]);
  });
  pen.beginPath();
  for (const [x, y] of [...left, ...right.reverse()]) pen.lineTo(x, y);
  pen.fill();
}

// What the bark looks like here, from the trunk's own colours to paler ones further down.
function barkUnder(pen, y, far) {
  const { bark, lit } = moment().colours;
  const own = clothes[state.dark ? 'night' : 'day'].bark;
  const both = own ? blend(own, [...bark, ...lit], 0.2) : [...bark, ...lit];
  const pale = state.dark ? [0.5, 0.45, 0.47] : [0.8, 0.62, 0.5];
  return [0, 0.35, 0.7, 1].map((light) => {
    const here = blend(both.slice(3), both.slice(0, 3), light * 0.85);
    const there = pale.map((v, i) => lerp(v * lerp(0.56, 1.08, light), here[i], 0.25));
    const colour = pen.createLinearGradient(0, y, 0, y + far);
    const css = (c) => `rgb(${c.map((v) => Math.round(255 * clamp(v)))})`;
    colour.addColorStop(0, css(here));
    colour.addColorStop(1, css(there));
    return colour;
  });
}

function drawRoots(pen, { tree, growth }, x, y) {
  const { foot, deep, lines } = rootsOf(tree);
  const grown = Math.max(growth, 1e-5) ** 0.32; // these are like in drawTree
  const scale = Math.max(growth, 1e-4) ** 0.3 * zoom();
  const flat = Math.min(1, (under.high * 0.94) / (deep * 1.1 * scale)); // there's only so much soil to see
  const thickness = (born) => ((grown - born) / (1 - born)) ** clothes.uSlow;
  const [dark, half, lit, bright] = barkUnder(pen, y, Math.max(70, foot * scale * 5));
  const ends = [];
  pen.save();
  pen.beginPath();
  pen.moveTo(0, under.high);
  for (let at = 0; at <= view.width + 20; at += 20) pen.lineTo(at, groundY(at) - under.top);
  pen.lineTo(view.width + 20, under.high);
  pen.clip();
  for (const line of lines) {
    const spots = [];
    for (const { x: across, y: down, thick, born } of line) {
      if (born >= grown) break;
      spots.push([x + across * scale, y + down * scale * flat, thick * scale * thickness(born)]);
    }
    if (spots.length < 2) continue;
    spots.forEach(
      (spot, i) => (spot[2] = Math.max(0.45, spot[2] * Math.min(1, 0.25 + (spots.length - 1 - i) * 0.15))),
    ); // to a point
    const thick = spots[0][2];
    pen.fillStyle = thick < 1 ? half : dark;
    ribbon(pen, spots);
    if (thick > 1) {
      pen.fillStyle = half;
      ribbon(pen, spots, 0.76, 0.24);
      pen.fillStyle = lit;
      ribbon(pen, spots, 0.5, 0.42);
    }
    if (thick > 2.5) {
      pen.fillStyle = bright;
      ribbon(pen, spots, 0.22, 0.62);
    }
    if (spots.length > 7) ends.push(spots.at(-1));
  }
  pen.restore();
  return ends;
}

/* ---------- the soil ---------- */

function drawSoil(pen, width, high) {
  const fade = pen.createLinearGradient(0, 0, 0, high);
  const [top, low] = state.dark ? ['#0c1a18', '#050d0c'] : ['#17302b', '#0a1715'];
  fade.addColorStop(0, top);
  fade.addColorStop(0.12, top);
  fade.addColorStop(1, low);
  pen.fillStyle = fade;
  pen.beginPath();
  pen.moveTo(0, groundY(0) - under.top);
  for (let x = 0; x <= width + 8; x += 8) pen.lineTo(x, groundY(x) - under.top);
  pen.lineTo(width + 8, high);
  pen.lineTo(0, high);
  pen.fill();

  const random = seeded(77);
  for (let i = 0; i < width / 9; i++) {
    const [x, y] = [random() * width, 34 + random() ** 0.8 * (high - 40)];
    const size = 2 + 15 * random() ** 4;
    pen.fillStyle = `rgba(253, 243, 228, ${0.035 + 0.05 * random()})`;
    pen.beginPath();
    pen.ellipse(x, y, size * 1.5, size, random() * 0.8 - 0.4, 0, 7);
    pen.fill();
  }
}

// Fungi go from root to root. Nobody's sure what they pass on.
function drawThreads(pen, ends) {
  const random = seeded(31);
  under.threads = [];
  const sorted = [...ends].sort((a, b) => a[0] - b[0]);
  pen.lineWidth = 0.8;
  pen.strokeStyle = 'rgba(247, 192, 74, 0.16)';
  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i];
    const b = sorted[i + 1 + Math.floor(random() * 3)];
    if (!b) continue;
    const far = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (far < 40 || far > 230 || random() < 0.8) continue;
    const bow = [(a[0] + b[0]) / 2 + (random() - 0.5) * 50, (a[1] + b[1]) / 2 + 14 + random() * 46];
    pen.beginPath();
    pen.moveTo(...a);
    pen.quadraticCurveTo(...bow, ...b);
    pen.stroke();
    under.threads.push({ a, b, bow, at: random(), pace: 40 / far });
  }
}

function drawUnder() {
  const { width, height, dpr } = view;
  const key = [width, height, state.dark, under.up, thicket.at.toFixed(3), thicket.metres.toFixed(3)];
  for (const { growth } of thicket.groves) key.push(growth.toFixed(3));
  if (`${key}` == under.key) return;
  under.key = `${key}`;
  const high = height - under.top + under.up;
  for (const canvas of [earth, lights])
    Object.assign(canvas, { width: Math.round(width * dpr), height: Math.round(high * dpr) });
  const pen = earth.getContext('2d');
  pen.setTransform(dpr, 0, 0, dpr, 0, 0);
  pen.lineCap = 'round';
  drawSoil(pen, width, high);
  const near = thicket.groves.filter((grove) => Math.abs(trunkOf(grove) - width / 2) < width * 0.9);
  const front = chosenGrove();
  near.sort((a, b) => (a == front) - (b == front));
  const ends = [];
  for (const grove of near) {
    pen.globalAlpha = grove == front ? 1 : 0.5;
    const x = trunkOf(grove);
    ends.push(...drawRoots(pen, grove, x, groundY(x) - under.top));
  }
  pen.globalAlpha = 1;
  drawThreads(pen, ends);
  // the words have to stay readable
  const fade = pen.createLinearGradient(0, under.high - 50, 0, under.high + 30);
  fade.addColorStop(0, '#0a171500');
  fade.addColorStop(1, state.dark ? '#050d0cf2' : '#0a1715f2');
  pen.fillStyle = fade;
  pen.fillRect(0, under.high - 50, width, high);
}

function drawLights() {
  const pen = lights.getContext('2d');
  pen.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  pen.clearRect(0, 0, view.width, view.height);
  if (still) return;
  for (const { a, b, bow, at, pace } of under.threads) {
    const t = (at + under.time * pace) % 1.6;
    if (t > 1) continue;
    const [x, y] = [0, 1].map((i) => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * bow[i] + t * t * b[i]);
    pen.fillStyle = `rgba(255, 222, 150, ${Math.sin(Math.PI * t)})`;
    pen.beginPath();
    pen.arc(x, y, 1.9, 0, 7);
    pen.fill();
  }
}

/* ---------- who's down there ---------- */

// Where they are, as a share of the way across and of the way down, and what they have to say.
const LOCALS = {
  worm: {
    says: [
      'You fly off to get away from it all.\nI’ve never left the garden.',
      'Four metres this week.\nI’m still a bit jet-lagged.',
      'Up there it’s all leaves and compliments.\nDown here we hold the thing up.',
      'I eat soil and leave it better than I found it.\nNo pressure.',
      'I’ve heard of aeroplanes.\nThey sound like birds with paperwork.',
      'Cut me in half and you don’t get two of me.\nPlease pass that on.',
    ],
  },
  mole: {
    at: [0.84, 0.5],
    says: [
      'Legroom? In every direction.',
      'A window seat. What’s a window?',
      'I dig my own tunnels.\nNo queue, no belt, no liquids.',
    ],
  },
  cicada: {
    at: [0.13, 0.72],
    says: [
      'Seventeen years down here, then one summer out.\nI like to book early.',
      'Is it my year yet? No? Fine.',
    ],
  },
  suitcase: {
    lost: true,
    at: [0.9, 0.84],
    says: ['So that’s where it went.', 'The label says Lisbon.\nIt has never been to Lisbon.'],
  },
  phone: { lost: true, at: [0.3, 0.8], says: ['Still 83% charged.', 'Three missed calls from 2003.'] },
  bone: { lost: true, at: [0.67, 0.78], says: ['There’s a dog who knows exactly where this is.'] },
};

function mutter(name) {
  const { says } = LOCALS[name];
  const turn = (under.said[name] = (under.said[name] ?? -1) + 1);
  const text = says[turn % says.length];
  $('mutter').textContent = text;
  $('mutter').classList.remove('off');
  Object.assign(under, { talker: name, left: 2.6 + text.length * 0.065 });
  placeMutter();
}

function placeMutter() {
  if (!under.talker) return;
  const { x, y, width: wide } = $(under.talker).getBoundingClientRect();
  const edge = deep.getBoundingClientRect();
  const say = $('mutter');
  const middle = x - edge.x + wide / 2;
  const left = clamp(middle - say.offsetWidth / 2, 10, view.width - say.offsetWidth - 10);
  say.style.setProperty('--head', `${clamp(middle - left, 24, say.offsetWidth - 24)}px`);
  say.style.transform = `translate(${left}px,${y - edge.y - say.offsetHeight - 16}px)`;
}

// The worm goes to and fro, and it's in no hurry.
function moveWorm(dt) {
  const { worm } = under;
  const width = view.width;
  const isBusy = under.talker == 'worm';
  if (!still && !isBusy) worm.x += (worm.way * dt * 9) / width;
  if (worm.x > 0.78 || worm.x < 0.16) worm.way = worm.x > 0.5 ? -1 : 1;
  const y = under.high * (0.44 + 0.05 * Math.sin(worm.x * 21));
  const squeeze = still || isBusy ? 0 : Math.sin(under.time * 2.4);
  const long = 74 + 9 * squeeze;
  const points = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    return `${(60 - t * long).toFixed(1)} ${(12 + 4.5 * Math.sin(t * 7 - (still ? 0 : under.time * (isBusy ? 0.4 : 2))) * (1 - 0.3 * t)).toFixed(1)}`;
  });
  for (const line of $('worm').querySelectorAll('path')) line.setAttribute('d', `M${points.join('L')}`);
  const [hx, hy] = points[0].split(' ');
  $('worm-head').setAttribute('transform', `translate(${hx} ${hy})`);
  $('worm').style.transform = `translate(${worm.x * width - 45}px,${y}px) scaleX(${worm.way})`;
}

function placeLocals() {
  const small = under.high < 190; // there's only room for the ones that are alive
  for (const [name, { at, lost }] of Object.entries(LOCALS)) {
    if (!at) continue;
    const one = $(name);
    one.hidden = !!lost && small;
    if (one.hidden) continue;
    const [x, y] = [at[0] * view.width - one.offsetWidth / 2, at[1] * under.high - one.offsetHeight / 2];
    const left = clamp(x, 6, view.width - one.offsetWidth - 6);
    const top = Math.min(y, under.high - one.offsetHeight);
    one.style.transform = `translate(${left}px,${top}px)`;
  }
  // the mushrooms are at the top, in the grass
  for (const [i, one] of [...document.querySelectorAll('.mushroom')].entries()) {
    const x = view.width * [0.24, 0.285, 0.71][i];
    one.style.transform = `translate(${x}px,${groundY(x) - under.top - (one.getAttribute('width') * 34) / 30 + 5}px)`;
  }
}

/* ---------- down and up again ---------- */

function measureUnder() {
  const { height, ground } = view;
  under.top = ground;
  under.up = Math.max(0, ground - height * (height < 520 ? 0.24 : 0.3));
  under.high = height - (ground - under.up) - $('under-words').offsetHeight;
  deep.style.top = `${ground}px`;
  deep.style.height = `${height - ground + under.up}px`;
  document.body.style.setProperty('--up', `${-under.up}px`);
  placeLocals();
}

function digIn() {
  under.open = true;
  hush();
  stage.inert = true; // or the keyboard would still get to what's up there
  deep.hidden = false;
  sayHowMuch();
  measureUnder();
  under.key = '';
  tickUnder(0);
  void deep.offsetWidth; // or it's there without moving
  document.body.classList.add('down');
  $('surface').focus({ preventScroll: true });
}

// At once if you're leaving the thicket altogether.
function digOut(atOnce = false) {
  if (!under.open) return;
  under.open = false;
  under.talker = null;
  stage.inert = false;
  $('mutter').classList.add('off');
  document.body.classList.remove('down');
  setTimeout(() => (deep.hidden = !under.open), still ? 0 : 1000);
  if (atOnce) deep.hidden = true;
  else $('dig').focus({ preventScroll: true });
}

function tickUnder(dt) {
  const grove = chosenGrove();
  const dig = $('dig');
  dig.classList.toggle('off', !grove);
  const spot = view.width * (view.width < 700 ? 0.92 : 0.76);
  dig.style.transform = `translate(${spot - 26}px,${groundY(spot) + 1}px)`;
  if (!under.open || !grove) return;
  under.time += dt;
  drawUnder();
  drawLights();
  moveWorm(dt);
  if (under.talker && (under.left -= dt) <= 0) {
    under.talker = null;
    $('mutter').classList.add('off');
  }
  placeMutter();
  sayHowMuch();
}

function sayHowMuch() {
  const { groves, look } = thicket;
  const kg = soakedUp(groves, look) * BELOW;
  write('under-big', kg < 1e-8 ? 'Mostly plans' : `${heft(kg)} of it is down here`);
  $('under-big').style.setProperty('--fit', Math.min(1, 20 / $('under-big').textContent.length));
  const slider = $('under-years');
  Object.assign(slider, { max: years.max, value: years.value });
  slider.style.setProperty('--share', `${(years.value / years.max) * 100}%`);
  write('under-later', $('later').textContent);
}

$('dig').onclick = digIn;
$('surface').onclick = () => digOut();
for (const name of Object.keys(LOCALS)) $(name).onclick = () => mutter(name);
$('under-years').addEventListener('input', () => {
  years.value = $('under-years').value;
  years.dispatchEvent(new Event('input'));
});
addEventListener('keydown', (e) => {
  if (e.key == 'Escape') digOut();
});
// Pulling the soil up works as well, and pushing it down again. It counts wherever you let go.
{
  let pulled = null;
  const grab = (what, far, then) =>
    what.addEventListener('pointerdown', (e) => {
      if (!e.button && !e.target.matches('input')) pulled = { from: e.clientY, far, then };
    });
  addEventListener('pointerup', (e) => {
    if (pulled && (e.clientY - pulled.from) / pulled.far > 1) pulled.then();
    pulled = null;
  });
  addEventListener('pointercancel', () => (pulled = null));
  grab(panel, -40, () => thicket.open && !STREAM && chosenGrove() && digIn());
  grab(deep, 50, () => digOut());
}
