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

/* ---------- the roots ---------- */

const ROOT = ['#c8a184', '#a97f66'];

// One root: it wanders off, gets thinner and splits up. "grown" is how far along the whole tree is.
function drawRoot(pen, random, x, y, angle, long, thick, turn, ends) {
  const steps = Math.max(5, Math.round(long / 9));
  const step = long / steps;
  let bend = (random() - 0.5) * 0.06;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    bend += (random() - 0.5) * 0.13;
    bend *= 0.86;
    // they'd rather go sideways, where the water and the air are
    const level = Math.cos(angle) < 0 ? Math.PI - 0.06 : 0.06;
    angle += bend + (level - angle) * turn;
    const wide = Math.max(0.7, thick * (1 - t) ** 0.8);
    const [nx, ny] = [x + Math.cos(angle) * step, y + Math.sin(angle) * step];
    pen.lineWidth = wide;
    pen.strokeStyle = wide > 3 ? ROOT[0] : ROOT[1];
    pen.beginPath();
    pen.moveTo(x, y);
    pen.lineTo(nx, ny);
    pen.stroke();
    [x, y] = [nx, ny];
    if (long > 26 && i > 1 && random() < 0.3) {
      const side = random() < 0.55 ? 1 : -1;
      const less = (0.3 + 0.35 * random()) * (1 - t * 0.6);
      drawRoot(
        pen,
        random,
        x,
        y,
        angle + side * (0.45 + 0.5 * random()),
        long * less,
        wide * 0.62,
        turn,
        ends,
      );
    }
  }
  if (long > 30) ends.push([x, y]);
}

function drawRoots(pen, grove, number) {
  const x = trunkOf(grove);
  const y = groundY(x) - under.top;
  const scale = zoom();
  const random = seeded(number * 97 + 5);
  const reach = clamp(grove.half * 1.7 * scale, 60, view.width * 0.48);
  const thick = clamp((trunkCm(grove.tree.height * grove.tree.crown) / 100) * grove.growth * scale, 4, 44);
  const down = under.high * clamp(0.42 + 0.5 * grove.growth, 0, 0.86);
  const ends = [];
  // a collar where the trunk goes in
  pen.fillStyle = ROOT[0];
  pen.beginPath();
  pen.moveTo(x - thick * 0.5, y - 3);
  pen.quadraticCurveTo(x - thick * 0.6, y + thick * 0.5, x - thick * 1.3, y + thick * 0.9);
  pen.lineTo(x + thick * 1.3, y + thick * 0.9);
  pen.quadraticCurveTo(x + thick * 0.6, y + thick * 0.5, x + thick * 0.5, y - 3);
  pen.fill();
  const many = 6 + Math.round(5 * grove.growth);
  for (let i = 0; i < many; i++) {
    const side = i % 2 ? 1 : -1;
    const spread = (i + 1) / many;
    const slope = lerp(1.25, 0.16, spread) + 0.15 * random();
    const long = lerp(down * 0.9, reach, spread) * (0.8 + 0.35 * random());
    const from = x + side * thick * lerp(0.2, 0.9, spread);
    const wide = thick * lerp(0.3, 0.52, random());
    drawRoot(
      pen,
      random,
      from,
      y + thick * 0.55,
      side > 0 ? slope : Math.PI - slope,
      long,
      wide,
      0.022,
      ends,
    );
  }
  drawRoot(pen, random, x, y + thick * 0.5, Math.PI / 2 + 0.1, down, thick * 0.55, 0, ends);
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
  pen.lineWidth = 0.9;
  pen.strokeStyle = 'rgba(247, 192, 74, 0.28)';
  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i];
    const b = sorted[i + 1 + Math.floor(random() * 3)];
    if (!b) continue;
    const far = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (far < 40 || far > 260 || random() < 0.45) continue;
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
  const showing = thicket.groves.map((grove, i) => [grove, i]);
  const key = [width, height, state.dark, under.up, thicket.at.toFixed(3), thicket.metres.toFixed(3)];
  for (const [grove] of showing) key.push(grove.growth.toFixed(3));
  if (`${key}` == under.key) return;
  under.key = `${key}`;
  const high = height - under.top + under.up;
  for (const canvas of [earth, lights])
    Object.assign(canvas, { width: Math.round(width * dpr), height: Math.round(high * dpr) });
  const pen = earth.getContext('2d');
  pen.setTransform(dpr, 0, 0, dpr, 0, 0);
  pen.lineCap = 'round';
  drawSoil(pen, width, high);
  const near = showing.filter(([grove]) => Math.abs(trunkOf(grove) - width / 2) < width * 0.9);
  const front = chosenGrove();
  near.sort((a, b) => (a[0] == front) - (b[0] == front));
  const ends = [];
  for (const [grove, i] of near) {
    pen.globalAlpha = grove == front ? 1 : 0.5;
    ends.push(...drawRoots(pen, grove, i));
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
