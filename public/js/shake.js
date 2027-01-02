'use strict';

// Shaking the tree in the middle of your thicket, and everything that falls out of it. junk.js has what there
// is. It does nothing for the trees.

const pile = $('pile');
const docket = $('find');
const lost = $('lost');

const shaking = {
  force: 0, // how hard the tree is shaking, 0 to 1
  time: 0,
  rest: 0, // seconds until the next thing can fall out
  things: [], // what's in the air or on the ground. toss() says what's in there
  bits: [], // leaves and crumbs, which are only dots on the drawing layer
  recent: [], // the kinds that fell out last, so they don't do it again right away
  told: null, // what the docket is about
  left: 0, // and how many seconds it stays
  idle: 0, // how long nobody has found out that you can do this
  wave: null, // the finger or mouse that's wagging the tree: where it last turned, which way and how often
};

/* ---------- what has been found ---------- */

// It's in the guest book, so it's the same on all your devices. What the server hasn't got yet is kept here in
// the meantime. Until January 2027 that was all of it.
const FOUND = 'return-thicket-junk';
// By kind, when it first fell out. Another tab may have found some in the meantime.
function readUnsent() {
  try {
    const kept = JSON.parse(recallText(FOUND));
    const isKnown = ([kind, time]) => JUNK.some((one) => one.kind == kind) && time > 0;
    return Object.fromEntries(Object.entries(kept ?? {}).filter(isKnown));
  } catch {
    return {}; // there's nothing there, or it isn't ours
  }
}
let unsent = readUnsent(); // for browsers that don't allow saving
let isSending = false;

function keepUnsent(finds) {
  unsent = finds;
  keepText(FOUND, Object.keys(finds).length ? JSON.stringify(finds) : '');
}

function keepFound(kind) {
  const { finds } = thicket.book;
  if (finds[kind]) return;
  finds[kind] = Math.round(rightNow());
  keepUnsent({ ...unsent, ...readUnsent(), [kind]: finds[kind] });
  sendFinds().catch(quietly);
}

// If that doesn't work, they go along with the next one, or the next time you look in.
async function sendFinds() {
  const { email, groves } = thicket;
  const sent = unsent;
  if (isSending || !email || !groves.length || !Object.keys(sent).length) return;
  isSending = true;
  try {
    await store.find(email, sent);
  } finally {
    isSending = false;
  }
  if (thicket.email != email) return;
  const left = Object.entries({ ...unsent, ...readUnsent() }).filter(([kind]) => !sent[kind]);
  keepUnsent(Object.fromEntries(left));
  await sendFinds(); // more can have come down since
}

// Whenever there's an answer from the server.
function addUnsentFinds() {
  const { book } = thicket;
  unsent = { ...unsent, ...readUnsent() };
  if (thicket.groves.length) book.finds = { ...unsent, ...book.finds };
  sendFinds().catch(quietly);
}

// When somebody else logs in, or deletes everything they have here.
const dropFinds = () => keepUnsent({});

const countFinds = () => JUNK.filter(({ kind }) => thicket.book.finds[kind]).length;

/* ---------- drawing it ---------- */

// Turns one of the drawings in junk.js into shapes. With "tint" everything gets that one colour.
function sketch(art, tint) {
  const shapes = art.split('|').map((shape) => {
    const [, paint, wide, part, form] = shape.match(/^([a-zA-Z])([\d.]*)(?:@(\w+))? (.*)$/);
    const colour = PAINTS[tint ?? paint];
    const line = `fill="none" stroke="${colour}" stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round"`;
    const look = `${wide ? line : `fill="${colour}"`}${part ? ` class="${part}"` : ''}`;
    const [x, y, a, b = a, round = 0] = (form.match(/-?[\d.]+/g) ?? []).map(Number);
    if (form.startsWith('o ')) return `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" ${look}/>`;
    if (form.startsWith('r '))
      return `<rect x="${x}" y="${y}" width="${a}" height="${b}" rx="${round}" ${look}/>`;
    return `<path d="${form}" ${look}/>`;
  });
  return shapes.join('');
}

// What this tree grows itself.
function crop() {
  const [kind = 'acorn'] =
    Object.entries(CROP_OF).find(([, trees]) => trees.split(' ').includes(clothes.look)) ?? [];
  return CROPS[kind];
}
const whole = (thing) => (thing.kind == 'crop' ? { ...thing, ...crop() } : thing);

function likeness(thing) {
  const { art, size, tints } = whole(thing);
  const [w, h] = size;
  return `<svg viewBox="${-w / 2 - 1} ${-h - 1} ${w + 2} ${h + 2}" aria-hidden="true">${sketch(art, tints?.[0])}</svg>`;
}

/* ---------- what falls out next ---------- */

const seasonNow = () => ((Math.round(state.season) % 4) + 4) % 4; // 0 is spring

const OPENERS = ['twig', 'crop'];

// What you haven't had yet comes out more easily, and nothing comes twice in quick succession.
function pick() {
  const { finds } = thicket.book;
  const next = OPENERS.find((kind) => !finds[kind]);
  if (next) return JUNK.find(({ kind }) => kind == next);
  const count = countFinds();
  const all = JUNK.filter(
    ({ kind, when, after = 0 }) => !shaking.recent.includes(kind) && count >= after && (!when || when()),
  );
  const odds = all.map(({ kind, rare = 1 }) => (finds[kind] ? 1 : 3) / rare);
  let draw = Math.random() * odds.reduce((a, b) => a + b);
  return all.find((_, i) => (draw -= odds[i]) < 0) ?? all[0];
}

/* ---------- where it goes ---------- */

const gravity = () => 9.8 * 1.5 * peopleScale(); // how fast things speed up: gravity, in pixels and in a hurry
const floorAtPage = (x) => groundY(x) + 4;

// How big it is on the page. Small ones are sketch bigger, or you wouldn't see what they are, and the biggest
// ones have to fit.
function sizeOf({ size: [w, h], cm, many = 1 }) {
  const real = (cm / w) * (peopleScale() / 100);
  const least = ((view.width < 700 ? 36 : 42) * (many > 4 ? 0.6 : 1)) / Math.max(w, h);
  const most = Math.min((0.42 * view.width) / w, (0.5 * (view.ground - view.words)) / h);
  return Math.min(Math.max(real, least), most);
}

// Somewhere to land: under the tree, and not behind the sign, on the person or on top of what's there already.
function landing(wide) {
  const grove = chosenGrove();
  const foot = trunkOf(grove);
  const reach = Math.max(grove.half * zoom() * 0.95, Math.min(190, view.width * 0.4));
  const { sign } = thicket;
  const person = peopleScale() * 0.3;
  const taken = [
    [sign.left, sign.left + sign.wide, 3],
    [state.personX - person, state.personX + person, 4],
    ...shaking.things.filter((thing) => thing.lying).map(({ x, half }) => [x - half, x + half, 1]),
  ];
  let best = null;
  for (let i = 0; i < 16; i++) {
    const x = clamp(foot + reach * (2 * Math.random() - 1), wide / 2 + 6, view.width - wide / 2 - 6);
    const hidden = taken.reduce(
      (sum, [from, to, much]) =>
        sum + much * Math.max(0, Math.min(to, x + wide / 2) - Math.max(from, x - wide / 2)),
      0,
    );
    if (!best || hidden < best.hidden) best = { x, hidden };
  }
  return best.x;
}

// Puts one thing in the tree and lets go of it. "others" are for when a lot of them come down at once.
function toss(kind, { late = 0, tint, quiet = false } = {}) {
  const what = whole(kind);
  const { falls = 'drop', size, lies = 0 } = what;
  const grove = chosenGrove();
  const scale = sizeOf(what);
  const [w, h] = size.map((side) => side * scale);
  const foot = trunkOf(grove);
  const tall = grove.tall * zoom();
  const ground = floorAtPage(foot);
  // there's not much to fall out of a twig, so there it jumps out first
  const low = Math.min(ground - view.words - 30, Math.max(190, 1.5 * h + 60));
  const jumps = tall < low;
  const from = jumps
    ? { x: foot, y: ground - tall }
    : {
        x: foot + grove.half * zoom() * (1.3 * Math.random() - 0.65),
        y: ground - tall * (0.55 + 0.3 * Math.random()),
      };
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.innerHTML = `<g transform="translate(0 ${size[1] / 2})">${sketch(what.art, tint)}</g>`;
  pile.append(svg);
  const thing = {
    what,
    svg,
    scale,
    w,
    h,
    half: w / 2,
    x: from.x,
    y: from.y, // of its middle
    from,
    to: falls == 'bonk' ? state.personX : landing(w),
    vx: 0,
    vy: 0,
    angle: 0,
    spin: 0,
    lies,
    flip: 1, // -1 is the other way round
    squash: 1,
    clear: 0, // how well you can see it
    time: -late,
    lying: false, // whether it's done
    still: 0, // for how many seconds
    gone: false,
    quiet,
    mode: falls,
    state: {}, // whatever the way it falls has to remember
  };
  thing.apex = jumps ? ground - low + Math.random() * 30 : from.y;
  if (still) {
    thing.x = thing.to;
    thing.angle = lies;
    thing.y = restY(thing);
    Object.assign(thing, { clear: 1, lying: true, mode: 'lie' });
    svg.classList.add('open');
  } else launch(thing);
  shaking.things.push(thing);
  putThing(thing);
  return thing;
}

// How far its middle is above the ground when it touches that.
function reachDown({ angle, w, h }) {
  const a = radians(angle);
  return (Math.abs(Math.cos(a)) * h + Math.abs(Math.sin(a)) * w) / 2;
}
const restY = (thing) => floorAtPage(thing.x) - reachDown(thing);

// Gives it just enough speed to jump out of the tree, if it has to, and to come down where it should.
function launch(thing) {
  const { from, to, apex } = thing;
  const g = gravity();
  const up = Math.sqrt(2 * g * Math.max(0, from.y - apex));
  const down = Math.sqrt((2 * Math.max(1, floorAtPage(to) - thing.h / 2 - apex)) / g);
  thing.vy = -up;
  thing.vx = (to - from.x) / (up / g + down);
  const heavy = ['thud', 'crash', 'stick', 'dash', 'hop', 'hatch', 'hover', 'smash'].includes(thing.mode);
  thing.spin = (heavy ? 50 : 320) * (Math.random() - 0.5) * 2;
  if (heavy) thing.angle = thing.mode == 'stick' ? thing.lies : 0;
  if (thing.mode == 'stick') thing.spin = 0;
}

const putThing = ({ svg, x, y, angle, scale, flip, clear, squash }) => {
  svg.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${angle.toFixed(1)}deg) scale(${scale * flip},${scale * squash})`;
  svg.style.opacity = clear;
};

/* ---------- the ways to fall ---------- */

// Falls like a stone, bounces, and comes to lie still. Says true once it does.
function plummet(thing, dt, { bounce = 0.3 } = {}) {
  thing.vy += gravity() * dt;
  thing.x += thing.vx * dt;
  thing.y += thing.vy * dt;
  thing.angle += thing.spin * dt;
  const edge = thing.w / 2 + 2;
  if (thing.x < edge || thing.x > view.width - edge) {
    thing.x = clamp(thing.x, edge, view.width - edge);
    thing.vx *= -0.5;
  }
  const floor = restY(thing);
  if (thing.y < floor || thing.vy < 0) return false;
  thing.y = floor;
  const speed = thing.vy;
  if (!thing.state.hit) {
    thing.state.hit = true;
    land(thing, speed);
  }
  thing.vy = -speed * bounce;
  thing.vx *= 0.62;
  thing.spin = bounce ? thing.vx * 1.6 : 0;
  return speed * bounce < 46;
}

// What happens when something hits the ground.
function land(thing, speed) {
  const { mode, x } = thing;
  const heavy = mode == 'crash' ? 1 : mode == 'thud' ? 0.45 : 0;
  if (heavy) {
    crumbs(x, Math.round(16 * heavy), '#e3d3b8', thing.w);
    yard.push += 190 * heavy; // the sign feels that too
    shaking.force = Math.max(shaking.force, 0.5 * heavy);
    if (mode == 'crash') yard.here.forEach((guest) => guest.trip >= 1 && !guest.leaving && (guest.hops = 2));
  }
  if (!thing.quiet) announce(thing);
  if (mode == 'splat') thing.squash = 0.55;
  return speed;
}

// Turns to how it should lie, along the shortest way, without sinking into the ground.
function lieDown(thing, dt) {
  const turn = ((((thing.lies - thing.angle) % 360) + 540) % 360) - 180;
  thing.angle += turn * (1 - Math.exp(-9 * dt));
  thing.squash += (1 - thing.squash) * (1 - Math.exp(-7 * dt));
  thing.y = restY(thing) + (1 - thing.squash) * 0.5 * thing.h;
}

// Down in so many seconds, from side to side. The ones that are good at it take their time.
function flutterDown(thing, dt, { takes, wide, tilt, beats }) {
  const from = Math.min(thing.apex, thing.from.y);
  const out = Math.min(1, thing.time / 0.5);
  if (thing.time < 0.5 && from < thing.from.y) {
    thing.y = lerp(thing.from.y, from, 1 - (1 - out) ** 2);
    thing.x = lerp(thing.from.x, thing.from.x + (thing.to - thing.from.x) * 0.1, out);
    return false;
  }
  const t = clamp((thing.time - (from < thing.from.y ? 0.5 : 0)) / takes);
  const start = from < thing.from.y ? thing.from.x + (thing.to - thing.from.x) * 0.1 : thing.from.x;
  const swing = Math.sin(t * beats * Math.PI * 2);
  const calm = Math.sin(Math.PI * t) ** 0.7;
  const room = Math.min(wide, view.width * 0.14);
  thing.x = clamp(lerp(start, thing.to, t) + swing * room * calm, thing.half, view.width - thing.half);
  thing.angle = lerp(Math.cos(t * beats * Math.PI * 2) * tilt * calm, thing.lies, t ** 6);
  const bottom = restY(thing);
  thing.y = lerp(from, bottom, t) - Math.abs(swing) * 9 * calm;
  if (t < 1) return false;
  thing.y = bottom;
  if (!thing.quiet) announce(thing);
  return true;
}

// Leaves the page at the side, on foot or on wheels.
function goOff(thing, dt, speed, { hop = 0, turns = false } = {}) {
  const { state: own } = thing;
  own.way ??= thing.x < view.width / 2 ? -1 : 1;
  thing.flip = turns ? 1 : -own.way; // they're all sketch looking left
  own.speed = towards(own.speed ?? 0, speed, 3, dt);
  own.gone = (own.gone ?? 0) + own.speed * dt;
  thing.x += own.way * own.speed * dt;
  thing.squash = 1;
  if (turns) thing.angle += (own.way * own.speed * dt * 360) / (Math.PI * thing.w);
  else thing.angle *= Math.exp(-9 * dt);
  const up = hop ? Math.abs(Math.sin((own.gone / (hop * 3.4)) * Math.PI)) * hop : 0;
  thing.y = floorAtPage(thing.x) - thing.h / 2 - up;
  thing.svg.classList.add('runs');
  thing.gone = thing.x < -thing.w || thing.x > view.width + thing.w;
}

// Waits a moment after landing, and then goes.
const thenGoes = (wait, go) => (thing, dt) => {
  const { state: own } = thing;
  if (!own.down) {
    own.down = plummet(thing, dt, thing.what);
    return;
  }
  own.waited = (own.waited ?? 0) + dt;
  if (own.waited < wait) lieDown(thing, dt);
  else go(thing, dt);
};

// On a thread from higher up in the tree, or from who knows where if there isn't any tree that high.
function lower(thing, dt, { takes = 1.1, stays = 6.5, bob = 0 } = {}) {
  const { state: own, h } = thing;
  const ground = floorAtPage(thing.to);
  if (own.low == undefined) {
    const isTall = thing.apex == thing.from.y && thing.from.y < ground - 130;
    own.top = isTall ? thing.from.y - h / 2 : -h;
    own.low = ground - h / 2 - Math.max(16, 0.35 * peopleScale());
    thing.x = isTall ? thing.from.x : thing.to;
    if (Math.abs(thing.x - state.personX) < thing.half + 0.3 * peopleScale()) thing.x = thing.to;
    const thread = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    thread.setAttribute('stroke', state.dark ? '#cbb79a' : '#8a6a4a');
    thread.setAttribute('stroke-width', 1.1 / thing.scale);
    own.thread = thread;
    thing.svg.prepend(thread);
  }
  const { time } = thing;
  const end = takes + stays;
  let down = 1 - Math.exp(-5 * (time / takes)) * Math.cos((time / takes) * 5);
  if (time > end) down = 1 - ease(clamp((time - end) / 1.2));
  else if (bob && time > takes) down = 1 - 0.42 * Math.abs(Math.sin((time - takes) * bob));
  thing.y = lerp(own.top, own.low, down);
  thing.angle = 5 * Math.sin(time * 1.9) * Math.exp(-time / 6) + 2 * Math.sin(time * 1.1);
  const long = Math.max(0, thing.y - h / 2 - own.top + h / 2) / thing.scale;
  own.thread.setAttribute('d', `M0 ${-thing.what.size[1] / 2 + 1}v${-long}`);
  if (time > takes * 0.6) announceOnce(thing);
  if (time > end + 1.2) thing.gone = true;
}

// Falls for a bit, thinks better of it and flies off.
function flyOff(thing) {
  const { time, from, state: own } = thing;
  own.way ??= thing.to < view.width / 2 ? 1 : -1;
  const t = time / 3.4;
  const low = floorAtPage(thing.to) - thing.h / 2 - Math.max(36, 0.5 * peopleScale());
  const out = own.way > 0 ? view.width + thing.w : -thing.w;
  const at = (a, b, c, d) =>
    (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
  const before = [thing.x, thing.y];
  thing.x = at(from.x, lerp(from.x, thing.to, 0.6), lerp(thing.to, out, 0.4), out);
  thing.y = at(from.y, lerp(from.y, low, 1.5), low + 20, Math.max(view.words, 60));
  const [dx, dy] = [thing.x - before[0], thing.y - before[1]];
  if (time > 0.1) thing.angle = clamp(degrees(Math.atan2(dy, Math.abs(dx) + 1)), -28, 28) * own.way;
  thing.flip = -own.way;
  thing.svg.classList.add('runs');
  if (t > 0.3) announceOnce(thing);
  if (t >= 1) thing.gone = true;
}

// Goes up instead of down.
function goUp(thing, dt) {
  const { state: own } = thing;
  own.speed = towards(own.speed ?? 0, 62, 1.2, dt);
  if (!own.at) {
    // comes out of the side of the tree first
    own.at = thing.from.x;
    thing.y = Math.min(thing.from.y, floorAtPage(thing.to) - 90);
  }
  const t = ease(clamp(thing.time / 2.4));
  thing.y -= own.speed * dt;
  thing.x = lerp(own.at, thing.to, t) + Math.sin(thing.time * 1.5) * 12;
  thing.angle = Math.sin(thing.time * 1.5 + 1) * 7;
  if (thing.time > 0.9) announceOnce(thing);
  if (thing.y < -thing.h) thing.gone = true;
}

const FALLS = {
  drop: (thing, dt) => plummet(thing, dt, { bounce: thing.what.bounce ?? 0.4 }),
  thud: (thing, dt) => plummet(thing, dt, { bounce: 0.14 }),
  crash: (thing, dt) => plummet(thing, dt, { bounce: 0.1 }),
  splat: (thing, dt) => plummet(thing, dt, { bounce: 0 }),
  stick(thing, dt) {
    const { state: own } = thing;
    if (!own.down) own.down = plummet(thing, dt, { bounce: 0 });
    else {
      own.shiver = (own.shiver ?? 0) + dt;
      thing.angle = thing.lies + 9 * Math.exp(-own.shiver * 5) * Math.sin(own.shiver * 42);
      thing.y = restY(thing);
      return own.shiver > 1.2;
    }
    return false;
  },
  hatch(thing, dt) {
    const isDown = plummet(thing, dt, { bounce: 0 });
    if (isDown) setTimeout(() => thing.svg.classList.add('open'), 500);
    return isDown;
  },
  flutter: (thing, dt) => flutterDown(thing, dt, { takes: 3.1, wide: 46, tilt: 34, beats: 2 }),
  glide: (thing, dt) => flutterDown(thing, dt, { takes: 2.6, wide: 110, tilt: 16, beats: 1 }),
  slow: (thing, dt) =>
    flutterDown(thing, dt, {
      takes: thing.what.takes ?? 2.3,
      wide: 12,
      tilt: thing.what.tilt ?? 14,
      beats: 1.5,
    }),
  chute: (thing, dt) => flutterDown(thing, dt, { takes: 4.2, wide: 26, tilt: 11, beats: 1.5 }),
  dangle: (thing, dt) => lower(thing, dt),
  yoyo: (thing, dt) => lower(thing, dt, { stays: 7, bob: 2.6 }),
  rise: goUp,
  away: flyOff,
  dash: thenGoes(0.9, (thing, dt) => goOff(thing, dt, 190, { hop: thing.what.hop ?? 0 })),
  roll: thenGoes(0.05, (thing, dt) => goOff(thing, dt, 110, { turns: true })),
  hop: thenGoes(1.1, (thing, dt) => goOff(thing, dt, 120, { hop: 34 })),
  flop: thenGoes(0.7, (thing, dt) => {
    goOff(thing, dt, 62, { hop: 20 });
    thing.angle = 26 * Math.sin(thing.time * 9);
  }),
  // straight onto the person's head, and then off to the side
  bonk(thing, dt) {
    const { state: own } = thing;
    const head = groundY(state.personX) - 1.7 * peopleScale() - yard.hat - thing.h / 2;
    if (!own.hit && thing.vy > 0 && thing.y > head) {
      thing.y = head;
      Object.assign(thing, { vy: -0.55 * Math.sqrt(2 * gravity() * 70), spin: -260 });
      thing.vx = (thing.x > view.width * 0.75 ? -1 : 1) * 0.55 * peopleScale() + 20;
      own.hit = true;
      const you = $('you');
      you.classList.add('ouch');
      setTimeout(() => you.classList.remove('ouch'), 600);
      announce(thing);
    }
    return plummet(thing, dt, { bounce: 0.3 });
  },
  // out to the side, and back again
  return(thing) {
    const { time, from } = thing;
    const t = clamp(time / 3);
    const way = state.personX > view.width / 2 ? -1 : 1;
    thing.x = lerp(from.x, thing.to, t) + way * Math.sin(Math.PI * t) * view.width * 0.8;
    thing.y = lerp(Math.min(from.y, thing.apex), restY(thing), t ** 3) - Math.sin(Math.PI * t) * 40;
    thing.angle = time * 620 * (1 - t ** 5);
    if (time > 0.3) announceOnce(thing);
    return t >= 1;
  },
  // stops just short of the ground, until it doesn't
  hover(thing, dt) {
    const { state: own } = thing;
    if (!own.up) {
      plummet(thing, dt, { bounce: 0 });
      const low = restY(thing) - 30;
      if (thing.y >= low) Object.assign(own, { up: low, since: thing.time });
      return false;
    }
    const t = thing.time - own.since;
    if (t < 4) {
      thing.y = own.up + 9 * Math.exp(-t * 2) * Math.sin(t * 9) + 3 * Math.sin(t * 2.6);
      thing.angle = 7 * Math.exp(-t * 1.5) * Math.cos(t * 6);
      announceOnce(thing);
      return false;
    }
    if (!own.flat) Object.assign(own, { flat: true });
    return plummet(thing, dt, { bounce: 0.15 });
  },
  smash(thing, dt) {
    if (!plummet(thing, dt, { bounce: 0 })) return false;
    for (const colour of ['#ffffff', '#c9d1cc', '#5ba5b8']) crumbs(thing.x, 9, colour, thing.w, 4.5);
    thing.gone = true;
    return true;
  },
  puff(thing) {
    thing.y = thing.from.y - 16 * thing.time;
    thing.x = thing.from.x + 10 * Math.sin(thing.time);
    thing.clear = Math.min(1, 2 * thing.time) * clamp(3.4 - thing.time);
    announceOnce(thing);
    thing.gone = thing.time > 3.4;
  },
  // one of many
  shower(thing, dt) {
    const { slow, bounce = 0.4 } = thing.what;
    if (slow) return flutterDown(thing, dt, { takes: 2 + thing.state.own, wide: 30, tilt: 60, beats: 2 });
    return plummet(thing, dt, { bounce });
  },
};

/* ---------- leaves and crumbs ---------- */

// The colours the leaves have right now. In winter a bare tree has none to lose.
function leafColours() {
  const season = seasonNow();
  if (!clothes.uEvergreen && season == 3) return [];
  const { leaves } = clothes[state.dark ? 'night' : 'day'];
  const from = season * 30; // two lists of five for every season
  return [1, 2, 3, 4].map((i) => {
    const rgb = Array.from(leaves.slice(from + 3 * i, from + 3 * i + 3), (v) => Math.round(255 * v));
    return `rgb(${rgb})`;
  });
}

function loseLeaves(many) {
  const colours = leafColours();
  const grove = chosenGrove();
  if (!colours.length || still) return;
  const [wide, tall] = [grove.half * zoom(), grove.tall * zoom()];
  const foot = trunkOf(grove);
  for (let i = 0; i < many; i++) {
    const x = foot + wide * (1.7 * Math.random() - 0.85);
    shaking.bits.push({
      x,
      y: groundY(x) - tall * (0.35 + 0.6 * Math.random()),
      vx: 30 * (Math.random() - 0.5),
      vy: 20 + 30 * Math.random(),
      size: 2.6 + 2.2 * Math.random(),
      turn: 6 * Math.random(),
      colour: colours[i % colours.length],
      left: 5,
      isLeaf: true,
    });
  }
}

function crumbs(x, many, colour, wide, size = 2.6) {
  for (let i = 0; i < many; i++) {
    const side = 2 * Math.random() - 1;
    shaking.bits.push({
      x: x + (side * wide) / 2,
      y: groundY(x) + 2,
      vx: side * 90 + 30 * (Math.random() - 0.5),
      vy: -60 - 150 * Math.random(),
      size: size * (0.5 + Math.random()),
      turn: 6 * Math.random(),
      colour,
      left: 1.1 + 0.5 * Math.random(),
    });
  }
}

function moveBits(dt) {
  for (const bit of shaking.bits) {
    bit.left -= dt;
    bit.turn += 3 * dt;
    if (bit.isLeaf) {
      bit.x += (bit.vx + 34 * Math.sin(bit.turn * 1.4)) * dt;
      bit.vy = Math.min(bit.vy + 60 * dt, 78);
    } else {
      bit.x += bit.vx * dt;
      bit.vy += 620 * dt;
    }
    bit.y = Math.min(bit.y + bit.vy * dt, groundY(bit.x) + 3);
    if (bit.isLeaf && bit.y > groundY(bit.x) + 2) bit.left = Math.min(bit.left, 0.6);
  }
  shaking.bits = shaking.bits.filter(({ left }) => left > 0);
}

// thicket.js wipes the layer first.
function drawBits() {
  for (const { x, y, size, turn, colour, left, isLeaf } of shaking.bits) {
    pen.globalAlpha = Math.min(1, left * 2);
    pen.fillStyle = colour;
    pen.beginPath();
    pen.ellipse(x, y, size, size * (isLeaf ? 0.25 + 0.3 * Math.abs(Math.sin(turn)) : 0.8), turn, 0, 7);
    pen.fill();
  }
  pen.globalAlpha = 1;
}

/* ---------- shaking it ---------- */

// How far the top goes over because of it, like uLean in weather.js.
const jolt = () => (still ? 0 : 0.055 * shaking.force * Math.sin(shaking.time * 24));

const canShake = () =>
  !!chosenGrove() &&
  thicket.open &&
  !thicket.waiting &&
  !thicket.rewind &&
  chosenGrove().risen >= 1 &&
  Math.abs(thicket.at - thicket.chosen) < 0.3;

const MOST_LYING = 5;

function shake() {
  if (!canShake()) return;
  if (shaking.force < 0.15) shaking.time = 0;
  shaking.force = 1;
  shaking.idle = -Infinity;
  loseLeaves(12);
  if (shaking.rest > 0) return; // give it a moment
  shaking.rest = still ? 0.2 : 0.9;
  letGo(pick());
}

function letGo(kind) {
  const { many, tints, falls } = kind;
  const own = shaking.things.filter((thing) => !thing.leaving);
  own.slice(0, Math.max(0, own.length - MOST_LYING + 1)).forEach(sweep);
  shaking.recent = [...shaking.recent, kind.kind].slice(-25);
  if (!many || still) {
    toss(kind);
    if (still) announce(shaking.things.at(-1));
    return;
  }
  // the first one does the talking
  for (let i = 0; i < many; i++) {
    const late = falls ? (1.3 * i) / many : 0.16 * i;
    const thing = toss(kind, { late, quiet: i > 0, tint: tints?.[i % tints.length] });
    thing.state.own = Math.random();
    thing.isOneOf = many;
  }
}

const sweep = (thing) => (thing.leaving = true);

// Everything goes when you move along or look at another year.
function clearPile() {
  shaking.things.forEach(({ svg }) => svg.remove());
  Object.assign(shaking, { things: [], bits: [], force: 0, rest: 0, wave: null });
  untell();
}

const STAYS = 26; // seconds on the ground

function tickShaking(dt) {
  const { things } = shaking;
  shaking.time += dt;
  shaking.force = shaking.force < 0.01 ? 0 : shaking.force * Math.exp(-2.6 * dt);
  shaking.rest = Math.max(0, shaking.rest - dt);
  moveBits(dt);
  const at = `${thicket.chosen} ${Math.round(thicket.look)}`;
  if (shaking.at != at || !canShake()) {
    shaking.at = at;
    if (things.length) things.forEach(sweep);
    untell();
  }
  for (const thing of things) {
    thing.time += dt;
    if (thing.time < 0) continue;
    if (thing.leaving) thing.clear -= dt * 3;
    else if (thing.clear < 1 && thing.mode != 'puff') thing.clear = Math.min(1, thing.clear + dt * 7);
    if (thing.lying) {
      lieDown(thing, dt);
      thing.still += dt;
      if (thing.still > (thing.isOneOf > 7 ? 7 : STAYS)) sweep(thing);
    } else thing.lying = !!FALLS[thing.mode]?.(thing, dt);
    putThing(thing);
  }
  const isDone = (thing) => thing.gone || (thing.leaving && thing.clear <= 0);
  things.filter(isDone).forEach(({ svg }) => svg.remove());
  shaking.things = things.filter((thing) => !isDone(thing));
  placeDocket(dt);

  // nobody tells you that you can do this. So if you haven't found out yet, the tree lets something go by itself
  if (
    countFinds() ||
    !thicket.settled ||
    thicket.look ||
    yard.talker ||
    document.querySelector('dialog[open], .telly')
  )
    return;
  shaking.idle += dt;
  if (shaking.idle < 14) return;
  shaking.idle = -Infinity;
  shaking.force = 0.35;
  loseLeaves(3);
  letGo({
    ...JUNK.find(({ kind }) => kind == 'crop'),
    hint: { text: 'Shake the tree', go: shake },
  });
}

/* ---------- saying what it is ---------- */

function announce(thing) {
  const { what } = thing;
  keepFound(what.kind);
  fillCompany();
  hush(); // one at a time
  const isUnder = ['rise', 'puff'].includes(thing.mode);
  shaking.told = { thing, x: thing.x, top: thing.y - thing.h / 2, isUnder };
  docket.classList.toggle('under', isUnder);
  const { name, line } = what;
  const link = what.hint ?? what.link;
  const [head, text, button] = docket.children;
  head.textContent = name;
  text.textContent = line;
  button.hidden = !link;
  button.textContent = link?.text ?? '';
  button.onclick = (e) => {
    e.stopPropagation();
    untell();
    link.go();
  };
  shaking.left = 3.4 + (name.length + line.length) * 0.05 + (link ? 2.5 : 0);
  docket.classList.remove('off');
  $('live').textContent = `${name}. ${line.replaceAll('\n', ' ')}`;
  placeDocket(0);
}

function announceOnce(thing) {
  if (thing.state.told) return;
  thing.state.told = true;
  announce(thing);
}

function untell() {
  if (!shaking.told) return;
  shaking.told = null;
  docket.classList.add('off');
}

// Above the thing it's about, and it stays there when that leaves.
function placeDocket(dt) {
  const { told } = shaking;
  if (!told) return;
  if (!isOver(docket) && !docket.matches(':focus-within')) shaking.left -= dt;
  if (shaking.left <= 0 || yard.talker) {
    untell();
    return;
  }
  const { thing } = told;
  if (
    thing.lying ||
    !['dash', 'roll', 'hop', 'flop', 'away', 'rise', 'puff', 'return'].includes(thing.mode)
  ) {
    told.x = thing.x;
    const top = thing.y - reachDown(thing);
    told.top = dt ? towards(told.top, top, 9, dt) : top;
  }
  const [wide, high] = [docket.offsetWidth, docket.offsetHeight];
  const left = clamp(told.x - wide / 2, 10, view.width - wide - 10);
  // what goes up would be behind it
  const above = told.isUnder ? told.top + thing.h + 12 : told.top - high - 14;
  const top = clamp(above, view.words + 4, view.ground - high - 10);
  docket.style.setProperty('--head', `${clamp(told.x - left, 22, wide - 22)}px`);
  docket.style.transform = `translate(${left.toFixed(1)}px,${top.toFixed(1)}px)`;
}
docket.onclick = untell;
addEventListener('keydown', (e) => {
  if (e.key == 'Escape' && !document.querySelector('dialog[open]')) untell();
});

/* ---------- with a finger or a mouse ---------- */

// thicket.js asks these about everything that happens on the drawing layer.
function startWave(e) {
  shaking.wave = treeAt(e) == thicket.chosen ? { x: e.clientX, way: 0, turns: [], did: false } : null;
}

// Three quick turns is a shake. Says true from then on, so that the trees stay where they are.
function keepWaving(e) {
  const { wave } = shaking;
  if (!wave) return false;
  const by = e.clientX - wave.x;
  const way = Math.sign(by);
  if (way == wave.way || !wave.way) {
    if (Math.abs(by) > 9) Object.assign(wave, { x: e.clientX, way });
  } else if (Math.abs(by) > 12) {
    Object.assign(wave, { x: e.clientX, way });
    wave.turns = [...wave.turns.filter((time) => e.timeStamp - time < 700), e.timeStamp];
    if (wave.turns.length >= 3) {
      wave.did = true;
      wave.turns = [];
      shake();
    }
  }
  return wave.did;
}

// Something that's lying there says it again.
function pickUp(e) {
  const r = stage.getBoundingClientRect();
  const [x, y] = [e.clientX - r.left, e.clientY - r.top];
  const isHit = (thing) =>
    thing.clear > 0.5 &&
    thing.time > 0 &&
    Math.abs(x - thing.x) < Math.max(20, thing.w / 2) &&
    Math.abs(y - thing.y) < Math.max(20, thing.h / 2);
  return shaking.things.findLast(isHit);
}

/* ---------- lost property ---------- */

function fillLost() {
  const { finds } = thicket.book;
  const all = JUNK.filter(({ kind }) => finds[kind]).sort((a, b) => finds[b.kind] - finds[a.kind]);
  const count = all.length;
  let line = `${count} of ${JUNK.length} so far, and nobody has come for any of it.`;
  if (count == JUNK.length) line = `All ${count}. There’s nothing left up there but the tree.`;
  write('handed-in', count ? line : 'Nothing yet.');
  $('shelf').innerHTML = all
    .map(
      (thing) =>
        `<li><button type="button" data-kind="${thing.kind}" aria-label="${whole(thing).name}">${likeness(thing)}</button></li>`,
    )
    .join('');
  if (all[0]) showOff(all[0]);
  $('item').hidden = !all[0];
}

function showOff(thing) {
  const { name, line, kind } = whole(thing);
  const [picked, words] = $('item').children;
  picked.innerHTML = likeness(thing);
  const [head, text] = words.children;
  head.textContent = name;
  text.textContent = line.replaceAll('\n', ' ');
  for (const button of $('shelf').querySelectorAll('button'))
    button.setAttribute('aria-pressed', button.dataset.kind == kind);
}

$('shelf').onclick = (e) => {
  const button = e.target.closest('button');
  if (button) showOff(JUNK.find(({ kind }) => kind == button.dataset.kind));
};

function openLost() {
  untell();
  hush();
  fillLost();
  lost.showModal();
  lost.querySelector('div').scrollTop = 0;
}
$('finds').onclick = openLost;
$('shake-it').onclick = () => {
  lost.close();
  shake();
};
$('shake-them').onclick = () => {
  order.close();
  shake();
};
