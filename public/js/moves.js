'use strict';

// How the animals move: wings that beat, legs that walk, and what they get up to while they sit there.
// animals.js has them at rest, cut into parts, and visitors.js says where they're going. None of this
// happens for people who asked for less motion.
//
// A pose is how one of them holds itself at one moment. Most of it is how many degrees a part has turned,
// clockwise, under the name of that part, and "headX" and "headY" move it, in the units of the drawing.
// SHAPES and wingShape() have the rest. Whatever a pose leaves out is as it was drawn.

const RAD = Math.PI / 180;
const wave = (turns) => Math.sin(2 * Math.PI * turns); // up, down and back for every 1

// These two go up and down again while "t" goes from 0 to 1. The first stays up in between, and the
// second is only up between two moments.
const hold = (t, edge = 0.2) => ease(t / edge) * ease((1 - t) / edge);
const bump = (t, from, to) => Math.sin(Math.PI * clamp((t - from) / (to - from)));

// Adds up a few poses.
function mix(...poses) {
  const all = {};
  for (const pose of poses)
    for (const name in pose)
      all[name] = typeof pose[name] == 'number' ? (all[name] ?? 0) + pose[name] : pose[name];
  return all;
}

/* ---------- taking a drawing apart ---------- */

// These are only there some of the time, and most of them take the place of something else.
const EXTRAS = { stride: 'sit', awake: 'asleep', kick: 'hind', scurry: '' };

// How wide and how tall a part gets.
const SHAPES = {
  body: ({ squash = 0, shy = 0 }) => [1 + 0.7 * squash - 0.42 * shy, 1 - squash],
  eye: ({ blink = 0 }) => [1, 1 - 0.92 * clamp(blink)],
  head: ({ look = 0 }) => [1 - 2 * look, 1], // at 1 it's looking over its shoulder
  legs: ({ tuck = 0 }) => [1, 1 - tuck],
  tail: ({ fan = 0 }) => [1, 1 + fan],
  throat: ({ puff = 0 }) => [1 + puff, 1 + puff],
  silk: ({ pull = 0 }) => [1, 1 + pull],
  horn: ({ shy = 0 }) => [1 - shy, 1 - shy],
};

// Finds everything that can move. In the drawing, data-part has the name of a part and the point it turns
// around. data-leg has where a leg starts, which way its knee goes, and when it's its turn.
function takeApart(svg, { wings }) {
  const parts = [...svg.querySelectorAll('[data-part]')].map((one) => {
    const [name, x, y] = one.dataset.part.split(' ');
    return { one, name, x: +x, y: +y, was: '', gone: one.hasAttribute('display') };
  });
  const legs = [...svg.querySelectorAll('[data-leg]')].map((leg) => {
    const [x, y, side, turn] = leg.dataset.leg.split(' ').map(Number);
    const [line, paw] = leg.children;
    return { line, paw, x, y, side, turn };
  });
  const body = parts.find(({ name }) => name == 'body');
  return { parts, legs, wings: wings ? hang(body.one, wings) : [] };
}

function hide(what, gone) {
  if (what.gone == gone) return;
  what.gone = gone;
  if (gone) what.one.setAttribute('display', 'none');
  else what.one.removeAttribute('display');
}

// Puts an animal in a pose.
function dress({ rig, who }, pose) {
  const { shown = [], open = 0 } = pose;
  for (const part of rig.parts) {
    const { one, name, x, y } = part;
    const isSpare = name in EXTRAS && !shown.includes(name);
    const isReplaced = (name == 'wing' && open > FOLDED) || shown.some((extra) => EXTRAS[extra] == name);
    hide(part, isSpare || isReplaced);
    if (part.gone) continue;
    const size = (SHAPES[name]?.(pose) ?? [1, 1]).map((n) => n.toFixed(3));
    const [turn, right, down] = ['', 'X', 'Y'].map((what) => pose[name + what] ?? 0);
    const to = [x + right, y + down].map((n) => n.toFixed(2));
    const now = `translate(${to}) rotate(${turn.toFixed(2)}) scale(${size}) translate(${-x} ${-y})`;
    if (now != part.was) one.setAttribute('transform', (part.was = now));
  }
  if (shown.includes('stride')) stepOut(rig.legs, who.gait, pose);
  for (const wing of rig.wings) (who.wings.blur ? buzz : bend)(wing, who.wings, pose);
}

/* ---------- wings ---------- */

const FOLDED = 0.3; // wings that are open less than this are drawn the way they look when it sits
const FROM_ABOVE = 0.3; // how far you look down on a wing that you see from the side, in radians
const PAIR = /(-?[\d.]+) (-?[\d.]+)/g;

// The colour of something that's in the shade.
const shaded = (colour) =>
  colour.replace(/[\da-f]{2}/g, (part) =>
    Math.round(parseInt(part, 16) * 0.86)
      .toString(16)
      .padStart(2, 0),
  );

// Hangs a pair of wings on a body. From the side the far one goes behind it and the near one in front.
function hang(body, { shoulders, sheets, spread }) {
  return shoulders.map((shoulder, i) => {
    const one = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    one.innerHTML = '<path/>'.repeat(sheets.length);
    one.setAttribute('transform', `translate(${shoulder})`);
    one.setAttribute('stroke-linecap', 'round');
    one.setAttribute('stroke-linejoin', 'round');
    one.setAttribute('display', 'none');
    const isFar = i == 0 && !spread;
    const layers = sheets.map(([top, under, flat, line, thick], j) => {
      const path = one.children[j];
      if (line) path.setAttribute('stroke', line);
      if (line) path.setAttribute('stroke-width', thick);
      return { path, flat, colours: isFar ? [shaded(top), shaded(under)] : [top, under] };
    });
    if (i == 0 || spread) body.prepend(one);
    else body.append(one);
    return { one, layers, side: i ? 1 : -1, gone: true, face: -1 };
  });
}

// The shape of the wings at one moment of a beat: how far up they point at the body and at the tip, in
// radians, how far they're folded, and how far they're tilted. The tip is always a bit late, and they fold
// on the way up, or it would look like rowing. "held" is how much they're just gliding, 0 to 1.
function wingShape(beat, { up, down, glide = 14, lag = 0.14 }, held = 0) {
  const middle = lerp((up - down) / 2, glide, held) * RAD;
  const swing = ((up + down) / 2) * RAD * (1 - held);
  return {
    root: middle + swing * Math.cos(2 * Math.PI * beat),
    tip: middle + 1.12 * swing * Math.cos(2 * Math.PI * (beat - lag)) + 0.12 * held,
    fold: 0.8 * (1 - held) * Math.max(0, -wave(beat - 0.08)),
    twist: -0.3 * (1 - held) * wave(beat),
  };
}

// Draws one wing. In animals.js it's flat: x is how far back a point is, and y how far along the wing.
// "open" goes from 0, when it's folded away, to 1.
function bend(wing, { long, spread }, pose) {
  const { open = 0, root = 0, tip = 0, fold = 0, twist = 0 } = pose;
  const { side, layers } = wing;
  hide(wing, open <= FOLDED);
  if (wing.gone) return;

  const from = lerp(spread ? -1.4 : -0.5, root, open); // down along the body
  const curl = (open * (tip - root)) / long || 1e-6;
  const size = lerp(0.5, 1, open);
  const lean = spread ? 0 : (1 - open) * 1.9; // from the side it folds towards the tail
  const [c, s] = [Math.cos(lean) * size, Math.sin(lean) * size];
  const place = (_, back, along) => {
    const h = Math.max(0, along) * (1 - (0.3 * fold * along) / long);
    const up = (Math.cos(from) - Math.cos(from + curl * h)) / curl;
    const out = (Math.sin(from + curl * h) - Math.sin(from)) / curl;
    let x = +back + (0.5 * fold * h * h) / long;
    let y;
    if (spread) {
      y = x * spread[0] - up * spread[1];
      x = side * out;
    } else {
      y = back * twist * (0.25 + along / long) - Math.min(0, along);
      y += side * out * Math.sin(FROM_ABOVE) - up * Math.cos(FROM_ABOVE);
    }
    return `${(x * c - y * s).toFixed(1)} ${(x * s + y * c).toFixed(1)}`;
  };
  for (const { path, flat } of layers) path.setAttribute('d', flat.replace(PAIR, place));

  // whether you see it from above or from below
  const face = spread ? 0 : +(side * (from + (curl * long) / 2) > FROM_ABOVE);
  if (face != wing.face) for (const { path, colours } of layers) path.setAttribute('fill', colours[face]);
  wing.face = face;
}

// Wings that go too fast to see: everywhere they've just been, and a few faint ones that keep jumping.
function buzz(wing, { reach }, { open = 0, buzz: beat = 0, sweep = 0 }) {
  hide(wing, open <= 0);
  if (wing.gone) return;
  wing.layers.forEach(({ path, flat, colours }, i) => {
    if (wing.face < 0) {
      path.setAttribute('d', flat);
      path.setAttribute('fill', colours[0]);
      path.setAttribute('opacity', i ? 0.34 : 0.22);
    }
    const turn = sweep + (i ? lerp(...reach, 0.5 + 0.5 * wave(beat + i * 0.27)) : 0);
    path.setAttribute('transform', `rotate(${turn.toFixed(1)})`);
  });
  wing.face = 0;
}

/* ---------- legs ---------- */

// Where a foot is during a step, seen from the middle of it. First it's on the ground, and goes back just
// as fast as the body goes forward, so it stays where it is. Then it comes to the front through the air.
function footAt(turn, { stride, lift, duty }, effort) {
  const t = ((turn % 1) + 1) % 1;
  const swing = (t - duty) / (1 - duty);
  const [x, y] = t < duty ? [t / duty - 0.5, 0] : [0.5 - ease(swing), -Math.sin(Math.PI * swing)];
  return [effort * stride * x, effort * lift * y];
}

// Where the knee goes if a leg has to reach from one point to another. Both halves are just as long.
function kneeOf(x, y, u, v, long, side) {
  const far = Math.min(Math.hypot(u - x, v - y), long * 0.999);
  const out = (side * Math.sqrt(long * long - far * far)) / 2 / far;
  return [(x + u) / 2 - (v - y) * out, (y + v) / 2 + (u - x) * out];
}

// Draws the legs of somebody who's walking.
function stepOut(legs, gait, { steps = 0, effort = 1, stride: lean = 0, strideY = 0 }) {
  const { floor } = gait;
  for (const { line, paw, x, y, side, turn } of legs) {
    const [right, down] = footAt(steps + turn, gait, effort);
    // the legs are part of the body, so while that's sitting down they have to end higher up to stay put
    const sunk = strideY + (x - legs[0].x) * Math.sin(lean * RAD);
    const foot = [x + right, floor + down - sunk];
    const knee = kneeOf(x, y, ...foot, (floor - y) * 1.1, side);
    const [a, b] = [knee, foot].map((point) => point.map((n) => n.toFixed(1)));
    line.setAttribute('d', `M${x} ${y}L${a}L${b}`);
    paw?.setAttribute('transform', `translate(${b})`);
  }
}

/* ---------- in the air ---------- */

// Moves the wings along. Most of them flap for a bit and then just glide, but nobody glides while landing.
function beatOn(guest, dt, effort = 0) {
  const { beats, flaps = 1, glides = 0 } = guest.who.flight;
  const isGliding = glides && !effort && guest.clock % (flaps + glides) > flaps;
  guest.held = towards(guest.held, isGliding ? 1 : 0, 9, dt);
  guest.beat += dt * beats * (1 + 0.3 * effort) * (1 - 0.8 * guest.held);
}

// How it holds itself up there: flat, with its legs out of the way. "brake" is how hard it's slowing down
// for a landing, and "open" how far its wings are out.
function aloft(guest, { brake = 0, open = 1 } = {}) {
  const { flight, wings } = guest.who;
  const { beat, held } = guest;
  const vx = guest.flip ? -guest.vx : guest.vx; // the way the drawing sees it
  const { level = 0, neck = 0, head = 0, trail = 0, lean = 0, bob = 3 } = flight;
  const flying = open * (1 - brake);
  const pose = {
    open,
    ...wingShape(beat, flight, held),
    lift: -bob * open * (1 - held) * Math.cos(2 * Math.PI * (beat - 0.1)), // up when the wings go down
    fan: 0.9 * brake,
    tuck: trail ? 0 : 0.9 * flying,
  };
  if (wings.blur) return { ...pose, lift: 0, buzz: beat, body: level + clamp(vx / 185, -1, 1) * lean };
  if (wings.spread) {
    // you see these from the front or from above, so they lean into it instead
    const over = flying * clamp(vx * 0.14, -1, 1) * lean;
    return { ...pose, body: over, head: -over, feelers: 6 * wave(beat / 5), legs: 0 };
  }
  const nose = open * noseUp(guest) * (1 - brake);
  return {
    ...pose,
    body: open * level + nose + 30 * brake,
    neck: open * neck * (1 - 0.6 * brake),
    head: open * head - 0.6 * nose - 24 * brake,
    legs: flying * trail + 26 * brake,
    toes: flying * (trail && -80),
    thigh: flying * 30,
    shin: flying * -90,
  };
}

// How far it points up or down, from the way it's going. Only for the ones you see from the side.
const noseUp = ({ vx, vy }) => clamp((0.6 * Math.atan2(vy, Math.abs(vx) + 30)) / RAD, -26, 26) * -1;

// Which way it's going, for the ones you see from above: 0 is up and 90 is to the right.
function courseOf(guest, dt) {
  const to = Math.atan2(guest.vx, -guest.vy) / RAD;
  const by = ((to - guest.course + 540) % 360) - 180;
  guest.course += by * (1 - Math.exp(-dt * 9));
  return guest.course;
}

// A curve through the air from the first point to the last, pulled towards the two in the middle.
function curve(t, ...points) {
  const u = 1 - t;
  const share = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  const sum = (i) => points.reduce((all, point, n) => all + share[n] * point[i], 0);
  return { x: sum(0), y: sum(1) };
}

/* ---------- getting here, and going away ---------- */

const JUMP = 0.8; // seconds for every hop of a toad
const DUCK = 0.16; // and for a bird to get ready to take off

// Works out where a trip starts or ends and how many seconds it takes. "home" is where it lives here.
// Whoever flies comes from behind its own back and leaves the way it's looking. The others take the
// nearest edge of the page. Some only have to come from another place on the page.
function setOff(guest, home, { width }, isLeaving) {
  const { who, wide, px, from } = guest;
  let isRight = home.x > width / 2;
  if (who.moves == 'fly') isRight = home.flip == isLeaving;
  guest.edge = isRight ? width + wide : -wide;
  if (from && !isLeaving) guest.edge = from.x;
  const far = Math.abs(guest.edge - home.x);
  const times = {
    fly: () => who.flight.takes * clamp((far / 700) ** 0.5, 0.55, 1.25) * (isLeaving ? 0.8 : 1),
    walk: () => clamp(far / (who.gait.speed * px), 1.6, 9),
    hop: () => JUMP * clamp(Math.round(far / (1.5 * wide)), 2, 9),
    waddle: () => clamp(far / (1.7 * wide), 3, 8),
    crawl: () => clamp(far / (0.45 * wide), 3, 11),
    sidle: () => clamp(far / (1.1 * wide), 2.5, 9),
    float: () => 6,
  };
  guest.takes = times[who.moves]();
}

// Where it is on its way in, and how it holds itself. "t" goes from 0 to 1.
const COME = {
  // Swoops in, and lands with its wings and tail spread and its feet out in front.
  fly(guest, home, { words }, t, dt) {
    const { edge, takes, tall, from } = guest;
    const { x, y } = home;
    const high = from ? Math.min(from.y, y) - 0.6 * tall : Math.min(words + 20 + tall / 2, y - 40);
    const far = 1 - (1 - t) ** 1.7;
    // up to a sign or a head, down to the ground
    const under = { air: 0, perch: 0.32 * tall, ground: -0.75 * tall }[home.on];
    const at = curve(
      far,
      [edge, from ? from.y : high],
      [lerp(edge, x, from ? 0.3 : 0.55), high - 8],
      [lerp(x, edge, 0.13), y + under],
      [x, y],
    );
    const brake = home.on == 'air' ? 0 : ease((1 - ((1 - t) * takes) / 0.95) / 0.75);
    beatOn(guest, dt, brake);
    const size = from ? 1 : lerp(0.45, 1, far);
    return { ...home, ...at, size, trail: true, pose: aloft(guest, { brake }) };
  },

  walk(guest, home, geo, t) {
    const far = 1 - (1 - t) ** 1.25;
    return onFoot(guest, guest.edge, home.x, far, clamp(((1 - t) * guest.takes) / 0.35));
  },
  hop: (guest, home, geo, t) => onHops(guest, guest.edge, home.x, t),
  waddle: (guest, home, geo, t) => onFlatFeet(guest, guest.edge, home.x, t),
  crawl(guest, home, geo, t) {
    if (guest.who.sits == 'sign') return { ...home, show: t, pose: {} }; // nobody ever sees a snail arrive
    return onFlippers(guest, guest.edge, home.x, t);
  },
  sidle: (guest, home, geo, t) => onTiptoe(guest, home, guest.edge, home.x, t),
  float(guest, home, { words }, t) {
    const left = (1 - t) ** 1.5;
    const [x, y] = [lerp(home.x, guest.edge, left), home.y - left * 0.4 * words];
    return { ...home, x, y, pose: dangle(guest) };
  },
};

// And the same for when it leaves.
const GO = {
  // A crouch, a jump, and it's off.
  fly(guest, home, { words }, t, dt) {
    const { edge, takes, tall } = guest;
    const { x, y } = home;
    const isUp = home.on == 'air';
    const time = t * takes;
    const far = clamp(isUp ? t : (time - DUCK) / (takes - DUCK)) ** 1.5;
    const high = Math.min(words + 20 + tall / 2, y - 40);
    const leap = [lerp(x, edge, 0.08), y - (isUp ? 0 : 0.9 * tall)];
    const at = curve(far, [x, y], leap, [lerp(x, edge, 0.5), high], [edge, high]);
    if (isUp || time > DUCK) beatOn(guest, dt, 1 - clamp(time));
    else guest.beat = 0;
    const pose = aloft(guest, { open: isUp ? 1 : ease((time - 0.03) / 0.13) });
    if (!isUp) pose.squash = 0.16 * bump(time, 0, 0.22);
    return { ...home, ...at, size: lerp(home.size, 0.5, far), trail: true, pose };
  },

  walk(guest, home, geo, t) {
    const { who, takes, edge } = guest;
    const time = t * takes;
    const up = who.gait.floor && home.on != 'air' ? 0.35 : 0; // seconds to stand up, if it's sitting
    if (time < up) return { ...home, pose: sitDown(guest, 1 - time / up) };
    return onFoot(guest, home.x, edge, (time - up) / (takes - up), clamp((time - up) / 0.3));
  },
  hop: (guest, home, geo, t) => onHops(guest, home.x, guest.edge, t),
  waddle: (guest, home, geo, t) => onFlatFeet(guest, home.x, guest.edge, t),
  crawl(guest, home, geo, t) {
    if (guest.who.sits == 'sign') return { ...home, show: 1 - t, pose: {} };
    return onFlippers(guest, home.x, guest.edge, t);
  },
  sidle: (guest, home, geo, t) => onTiptoe(guest, home, home.x, guest.edge, t),
  float(guest, home, { words }, t) {
    return { ...home, y: home.y - t * t * words * 1.2, show: 1 - t ** 4, pose: dangle(guest) };
  },
};

/* ---------- on foot ---------- */

// On four legs. Everything follows from how far it has gone, so its feet never slide.
function onFoot(guest, from, to, far, effort) {
  const { who, px } = guest;
  const { stride, duty, floor, head } = who.gait;
  const x = lerp(from, to, far);
  const steps = (Math.abs(x - from) * duty) / stride / px;
  const at = { x, y: groundY(x) + 4, flip: to > from };
  if (!floor) {
    // too short in the leg for knees
    const pose = {
      shown: ['scurry'],
      body: 1.5 * effort * wave(2 * steps),
      lift: 0.8 * effort * wave(2 * steps),
    };
    [0, 0.5, 0.5, 0].forEach((turn, i) => {
      [pose[`paw${i + 1}X`], pose[`paw${i + 1}Y`]] = footAt(steps + turn, who.gait, effort);
    });
    return { ...at, pose: mix(pose, { head: 3 * wave(steps / 3), nose: 9 * wave(steps * 1.3) }) };
  }
  const bob = -1.4 * effort * Math.cos(4 * Math.PI * steps);
  const [headX, headY] = head;
  const pose = { shown: ['stride', 'awake'], steps, effort, strideY: bob, headX, headY: headY + 0.7 * bob };
  return { ...at, pose: { ...pose, head: 1.5 * wave(steps + 0.2), tail2: 6 * wave(steps / 2) } };
}

// Its back half goes down first. "t" goes from 0, when it's standing, to 1.
function sitDown({ who }, t) {
  const along = ease(t * 1.1);
  const [headX, headY] = who.gait.head.map((far) => far * (1 - along));
  if (t >= 0.5) return { headX, headY, shown: ['awake'], squash: 0.12 * (1 - ease(2 * t - 1)) };
  const low = ease(2 * t);
  return { headX, headY, shown: ['stride', 'awake'], effort: 0, stride: 16 * low, strideY: 4 * low };
}

// It sits still after every hop, and only gets anywhere while it's in the air.
function onHops(guest, from, to, t) {
  const hops = Math.max(1, Math.round(guest.takes / JUMP));
  const now = Math.min(t, 0.99999) * hops;
  const part = now % 1;
  const air = clamp((part - 0.34) / 0.44);
  const x = lerp(from, to, (Math.floor(now) + air) / hops);
  const isUp = air > 0 && air < 1;
  const tilt = isUp ? lerp(20, -14, air) : 0;
  const pose = {
    shown: isUp ? ['kick'] : [],
    lift: 136 * air * (1 - air),
    squash: isUp ? -0.05 : 0.2 * bump(part, 0.12, 0.36) + 0.17 * bump(part, 0.77, 0.97),
    body: tilt,
    kick: tilt,
    fore: 46 * bump(air, 0, 1.15),
  };
  return { x, y: groundY(x) + 4, flip: to > from, pose };
}

// From one flat foot to the other. If it's far, it goes down on its belly for part of the way and slides,
// like they do at home.
function onFlatFeet(guest, from, to, t) {
  const { takes, wide } = guest;
  const isFar = Math.abs(to - from) > 5 * wide;
  const down = isFar ? ease((t - 0.3) / 0.07) * ease((0.76 - t) / 0.09) : 0;
  // a third of the way on foot, then half of it sliding, and the rest on foot again
  const slid = 1 - (1 - clamp((t - 0.33) / 0.4)) ** 1.6;
  const walked = clamp(t / 0.33) * 0.27 + clamp((t - 0.76) / 0.24) * 0.2;
  const pairs = Math.max(2, Math.round((takes * (isFar ? 0.55 : 1)) / 0.7));
  const turn = wave((isFar ? walked / 0.47 : t) * pairs) * (1 - down);
  const x = lerp(from, to, isFar ? walked + 0.53 * slid : t);
  const pose = {
    lift: 25 * down + 5 * bump(down, 0, 1) * (1 - down),
    foot1Y: -5 * Math.max(0, turn),
    foot2Y: -5 * Math.max(0, -turn),
    foot1: 12 * Math.max(0, turn) + 60 * down,
    foot2: 12 * Math.max(0, -turn) + 60 * down,
    body: 7 * turn,
    head: 40 * down - 5 * turn,
    fin1: 16 + 5 * turn + 50 * down,
    fin2: -16 + 5 * turn - 20 * down,
  };
  return { x, y: groundY(x) + 4, flip: to > from, turn: -80 * down, pose };
}

// Sideways on eight legs, in a few short dashes, and it keeps an eye on you all the way. Every other leg takes
// a turn, and like all feet these don't slide.
function onTiptoe(guest, home, from, to, t) {
  const gait = { stride: 15 * Math.sign(to - from), lift: 7, duty: 0.5 };
  const dashes = Math.max(1, Math.round(guest.takes / 1.7));
  const now = Math.min(t, 0.99999) * dashes;
  const part = clamp((now % 1) / 0.82);
  const x = lerp(from, to, (Math.floor(now) + part) / dashes);
  const steps = (Math.abs(x - from) * gait.duty) / 15 / guest.px;
  const effort = clamp(Math.min(part, 1 - part) / 0.08);
  const pose = { body: 2.5 * effort * Math.sign(to - from), lift: 1.5 * effort * Math.abs(wave(steps)) };
  for (let i = 0; i < 8; i++)
    [pose[`leg${i + 1}X`], pose[`leg${i + 1}Y`]] = footAt(steps + (i % 2) / 2 + (i > 3) / 4, gait, effort);
  const up = 9 * effort + 4 * wave(steps / 2) * effort;
  return { ...home, x, y: groundY(x) + 4, pose: { ...pose, claw1: up, claw2: -up } };
}

// One heave after the other, with both front flippers at once.
function onFlippers(guest, from, to, t) {
  const heaves = Math.max(1, Math.round(guest.takes / 1.5));
  const now = Math.min(t, 0.99999) * heaves;
  const part = now % 1;
  const x = lerp(from, to, (Math.floor(now) + ease((part - 0.1) / 0.6)) / heaves);
  return { x, y: groundY(x) + 4, flip: to > from, pose: heave(part) };
}
const heave = (t) => ({
  front: lerp(24, -10, ease((t - 0.08) / 0.5)) + 34 * ease((t - 0.64) / 0.34) - 24,
  back: 10 * bump(t, 0.1, 0.7),
  body: 3.5 * bump(t, 0.05, 0.65),
  head: 7 * bump(t, 0.1, 0.8),
});

// Hanging from a few threads.
const dangle = ({ clock }) => ({
  silk: 3 * wave(clock / 5.1),
  pull: 0.05 * wave(clock / 3.7),
  body: 4 * wave(clock / 4.3),
  tail: 6 * wave(clock / 2.9),
  left: 8 * wave(clock / 1.7) * Math.max(0, wave(clock / 7)),
  right: -8 * wave(clock / 1.5) * Math.max(0, wave(clock / 6 + 0.4)),
});

/* ---------- while it's here ---------- */

// Whoever never sits down. "sat" is how far it has settled on a flower, 0 to 1.
function keepFlying(guest, { sat = 0 }, dt, isBusy) {
  const { who, clock } = guest;
  if (who.moves == 'float') return dangle(guest);
  beatOn(guest, dt, isBusy ? 0.01 : 0);
  const pose = aloft(guest);
  if (!sat) return pose;
  // the wings open and close, slowly
  const slow = (38 + 34 * wave(clock / 2.6)) * RAD;
  const { lift, root, tip, fold, twist } = pose;
  const [up, end] = [lerp(root, slow, sat), lerp(tip, slow, sat)];
  return {
    ...pose,
    lift: lift * (1 - sat),
    root: up,
    tip: end,
    fold: fold * (1 - sat),
    twist: twist * (1 - sat),
  };
}

// The moment after getting here: the knees give, and the wings get put away.
function settleDown(guest, dt) {
  const { who, since } = guest;
  if (who.gait?.floor)
    return since < 0.5 ? sitDown(guest, since / 0.5) : since < 1.6 ? { shown: ['awake'] } : {};
  if (who.moves != 'fly' || since > 0.7) return {};
  const open = 1 - ease((since - 0.08) / 0.32);
  guest.held = 0;
  guest.beat = lerp(guest.beat, Math.round(guest.beat), clamp(dt * 14)); // they end up at the top
  const pose = aloft(guest, { open, brake: Math.min(open, 1 - ease(since / 0.4)) });
  return { ...pose, lift: 0, squash: 0.1 * bump(since, 0, 0.34) };
}

// Leans over until its beak is on the ground, and taps it a few times.
function dip({ body, neck = 0, head = 0 }, down, taps) {
  const near = down * (0.9 + 0.1 * Math.cos(2 * Math.PI * taps));
  return { body: body * near, neck: neck * near, head: head * near, tail: -0.35 * body * down };
}

// What they get up to, and for how many seconds. "t" goes from 0 to 1.
const ACTS = {
  peck: [1.5, (t, { reach }) => dip(reach, hold(t), 5 * t)],
  feed: [4.2, (t, { reach }) => dip(reach, hold(t, 0.1), 13 * t)],
  look: [2.2, (t) => ({ look: hold(t, 0.06), blink: bump(t, 0.03, 0.12) + bump(t, 0.88, 0.97) })],
  tilt: [1.6, (t) => ({ head: 15 * hold(t, 0.1) })],
  preen: [
    3.4,
    (t, { nape: [headX, headY] }) => {
      const busy = hold(t, 0.22);
      const head = (18 + 5 * wave(t * 17)) * busy;
      const pose = { neck: 10 * busy, head, headX: headX * busy, headY: headY * busy };
      return { ...pose, look: hold(t, 0.08), wing: 2.5 * wave(t * 8.5) * busy, blink: 0.8 * busy };
    },
  ],
  ruffle: [
    0.9,
    (t) => {
      const up = hold(t);
      return { body: 3 * wave(t * 8) * up, squash: -0.05 * up, tail: 5 * wave(t * 8 + 0.2) * up };
    },
  ],
  // a hop to face the other way, and after a while one to turn back
  about: [
    4.5,
    (t) => {
      const [there, back] = [bump(t, 0.01, 0.09), bump(t, 0.91, 0.99)];
      const down = bump(t, 0.09, 0.13);
      return {
        flip: t > 0.045 && t < 0.95,
        lift: 9 * (there + back),
        squash: 0.08 * down,
        wing: -9 * (there + back),
      };
    },
  ],
  flutter: [
    1.1,
    (t, { flight }) => ({
      open: hold(t),
      ...wingShape(t * 3, flight),
      lift: 7 * hold(t, 0.3),
      body: 8 * hold(t),
    }),
  ],
  // waders do this when they've just landed
  raise: [1.7, (t) => ({ open: hold(t), root: 1.35, tip: 1.5, body: 3 * hold(t) })],
  caw: [
    2.2,
    (t) => {
      const up = hold(t);
      const cry = Math.max(0, wave(t * 3 - 0.08)) * hold(t, 0.1);
      return {
        body: -9 * up - 3 * cry,
        head: 6 * up + 5 * cry,
        jaw: -20 * cry,
        tail: -7 * cry,
        squash: 0.03 * cry,
      };
    },
  ],
  cuckoo: [
    3,
    (t) => {
      const up = hold(t, 0.12);
      const first = bump(t, 0.14, 0.22) + bump(t, 0.56, 0.64);
      const second = bump(t, 0.26, 0.38) + bump(t, 0.68, 0.8);
      const cry = up * (first + 0.7 * second);
      return {
        body: -11 * up,
        head: 13 * up,
        tail: -16 * up,
        jaw: -22 * cry,
        wing: 7 * up,
        squash: 0.03 * cry,
      };
    },
  ],
  // storks have no voice, so they throw their head back and rattle
  clatter: [
    3.2,
    (t) => {
      const back = hold(t, 0.18);
      return { neck: 24 * back, head: 104 * back, jaw: -9 * back * Math.abs(wave(t * 22)) };
    },
  ],
  crest: [1.8, (t) => ({ crest: -26 * hold(t, 0.12), head: 4 * hold(t, 0.12) })],
  swivel: [
    4.2,
    (t) => {
      const side = 2 * ease((t - 0.45) / 0.08) - ease(t / 0.08) - ease((t - 0.92) / 0.08);
      return { headX: 6 * side, head: 9 * side, blink: bump(t, 0.02, 0.08) + bump(t, 0.45, 0.53) };
    },
  ],
  // to work out how far away something is
  sway: [3, (t) => ({ headX: 6 * wave(t * 2) * hold(t, 0.15), headY: 5 * wave(t * 2) ** 2 * hold(t, 0.15) })],
  wake: [
    5,
    (t) => {
      const side = ease((t - 0.2) / 0.05) - 2 * ease((t - 0.55) / 0.05) + ease((t - 0.8) / 0.05);
      const shut = 1 - ease((t - 0.06) / 0.1) + ease((t - 0.84) / 0.1) + bump(t, 0.4, 0.52);
      const ears = { ear1: 9 * bump(t, 0.3, 0.36), ear2: -9 * bump(t, 0.62, 0.68) };
      return { ...ears, shown: t > 0.06 && t < 0.94 ? ['awake'] : [], blink: shut, headX: 2.5 * side };
    },
  ],
  ears: [
    1.6,
    (t) => ({ ear1: -14 * (bump(t, 0.1, 0.3) + bump(t, 0.4, 0.6)), ear2: 14 * bump(t, 0.5, 0.75) }),
  ],
  sniff: [2.2, (t) => ({ head: (7 + 2.5 * wave(t * 9)) * hold(t), nose: 14 * wave(t * 13) * hold(t) })],
  gulp: [
    1.4,
    (t) => ({ blink: bump(t, 0.1, 0.5), puff: 0.22 * bump(t, 0.3, 0.9), squash: 0.05 * bump(t, 0.1, 0.5) }),
  ],
  leap: [
    0.8,
    (t) => ({
      lift: 12 * bump(t, 0.3, 0.7),
      squash: 0.16 * bump(t, 0.05, 0.32) + 0.14 * bump(t, 0.68, 0.95),
    }),
  ],
  fins: [
    2,
    (t) => {
      const out = (34 + 12 * wave(t * 7)) * hold(t);
      return { fin1: out, fin2: -out, body: 1.5 * wave(t * 3.5) * hold(t) };
    },
  ],
  // what they do when they're pleased with themselves
  salute: [
    3,
    (t) => {
      const up = hold(t, 0.15);
      const out = (26 + 9 * wave(t * 9)) * up;
      return { head: 34 * up, headY: -3 * up, squash: -0.04 * up, fin1: out, fin2: -out };
    },
  ],
  heave: [1.5, (t) => heave(t)],
  gasp: [2.6, (t) => ({ head: 13 * hold(t, 0.25), headY: -2 * hold(t, 0.25), blink: bump(t, 0.35, 0.6) })],
  snip: [
    1.5,
    (t) => {
      const shut = 20 * Math.abs(wave(t * 2.5)) * hold(t, 0.1);
      return { claw1: 8 * hold(t), claw2: -8 * hold(t), pinch1: -shut, pinch2: shut };
    },
  ],
  beckon: [
    2.4,
    (t) => {
      const up = hold(t, 0.15);
      return {
        claw2: (-14 + 15 * wave(t * 4)) * up,
        pinch2: 12 * up,
        body: -3 * up,
        stalk1: 6 * up,
        stalk2: 6 * up,
      };
    },
  ],
  // something from the grass with one claw, and into its mouth with it, and then the same with the other
  nibble: [
    5.4,
    (t) => {
      const [one, two] = [0, 0.48].map((late) => {
        const [pick, eat] = [bump(t, late + 0.03, late + 0.2), hold((t - late - 0.19) / 0.3, 0.25)];
        const busy = eat * (1 + 0.04 * wave(t * 24));
        return {
          turn: 142 * busy - 84 * pick,
          in: -8 * busy,
          down: 3 * busy,
          shut: 12 * bump(t, late + 0.05, late + 0.45),
        };
      });
      return {
        ...{ claw1: one.turn, claw1X: one.in, claw1Y: one.down, pinch1: one.shut },
        ...{ claw2: -two.turn, claw2X: -two.in, claw2Y: two.down, pinch2: -two.shut },
      };
    },
  ],
  duck: [
    2.6,
    (t) => {
      const down = hold(t, 0.1);
      return {
        stalk1: -52 * down,
        stalk2: 52 * down,
        stalk1Y: 7 * down,
        stalk2Y: 7 * down,
        squash: 0.1 * down,
      };
    },
  ],
  hide: [3.4, (t) => ({ shy: hold(t, 0.12), hornX: 21 * hold(t, 0.12) })],
};

// What some of them do all the time.
const HABITS = {
  cat: (time) => ({
    tail: 5 * wave(time / 3.3) + 7 * wave(time / 1.1) * Math.max(0, wave(time / 9)),
    squash: 0.012 * wave(time / 3.6),
  }),
  fox: (time) => ({ tail: 3 * wave(time / 4), squash: 0.01 * wave(time / 3.1) }),
  hedgehog: (time) => ({ nose: 6 * wave(time * 1.4) * Math.max(0, wave(time / 4)) }),
  toad: (time) => ({ puff: 0.05 + 0.05 * wave(time * 1.8) }),
  turtle: (time) => ({ head: 2.5 * wave(time / 5) }),
  snail: (time) => ({ horn: 7 * wave(time / 4.3) + 3 * wave(time / 1.9), squash: 0.03 * wave(time / 2.4) }),
  crab: (time) => ({
    stalk1: 7 * wave(time / 3.7),
    stalk2: 7 * wave(time / 4.9),
    claw1: 2 * wave(time / 2.9),
    claw2: 2 * wave(time / 3.3),
  }),
  owl: (time) => ({ squash: 0.01 * wave(time / 3) }),
};

// Two blinks that take turns, or it would look like a clock.
const blinkAt = (time) => Math.max(...[3.7, 5.3].map((nap) => bump(time % nap, 0, 0.17)));

// Hops with everybody else when there's something to hop about.
function cheer(guest, dt) {
  const { who } = guest;
  guest.hops = Math.max(0, guest.hops - dt * 2.6);
  const up = Math.abs(Math.sin(Math.PI * guest.hops));
  const pose = { shown: ['awake'], lift: 22 * up, squash: 0.12 * (1 - up) ** 3 };
  if (who.moves == 'waddle') Object.assign(pose, { fin1: 50 * up, fin2: -50 * up });
  if (who.moves == 'sidle') Object.assign(pose, { claw1: 20 * up, claw2: -20 * up });
  if (who.wings) Object.assign(pose, wingShape(guest.hops * 2, who.flight), { open: Math.min(1, up * 1.5) });
  return pose;
}

// Something for no reason, now and then.
function fidget(guest, dt, isBusy) {
  const { who } = guest;
  if (!guest.act) {
    if (isBusy || (guest.rest -= dt) > 0) return {};
    const others = who.acts.filter((act) => act != guest.did);
    guest.act = others[Math.floor(Math.random() * others.length)] ?? who.acts[0];
    guest.done = 0;
  }
  const [long, pose] = ACTS[guest.act];
  guest.done += dt / long;
  if (guest.done < 1) return pose(guest.done, who);
  Object.assign(guest, { did: guest.act, act: '', rest: 1.5 + 5 * Math.random() });
  return {};
}

// Whoever has found a place to sit.
function sitThere(guest, dt, isBusy) {
  const { who, clock } = guest;
  guest.since += dt;
  if (guest.since < 0.7 || (who.gait?.floor && guest.since < 1.6)) return settleDown(guest, dt);
  const habit = HABITS[who.kind]?.(clock) ?? {};
  const awake = isBusy ? { shown: ['awake'] } : {};
  return mix(
    habit,
    { blink: blinkAt(clock) },
    awake,
    guest.hops > 0 ? cheer(guest, dt) : fidget(guest, dt, isBusy),
  );
}
