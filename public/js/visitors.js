'use strict';

// The animals that drop in on your thicket: who comes, where they sit, what they think, and the card with
// everybody who has been. animals.js has who they are. None of this does anything for the trees, and
// nobody minds if you stay away.

const layer = $('visitors');
const thought = $('thought');
const arrivals = $('arrivals');

/* ---------- day and night ---------- */

const HOUR = 60 * 60 * 1000;

// The thicket is dark from eight in the evening until six in the morning, by your own clock.
function isNight(time = Date.now()) {
  const hour = new Date(time).getHours();
  return hour >= 20 || hour < 6;
}

// Somebody new can turn up once a day and once a night. A night belongs to the day it started on.
const slotOf = (time) => `${new Date(time - 6 * HOUR).toDateString()} ${isNight(time) ? 'night' : 'day'}`;

/* ---------- who comes ---------- */

const LONG_GONE = 5; // days away before the shy ones dare to come

// The same words always give the same order, so a reload doesn't change who's there.
function shuffled(list, words) {
  const random = seeded([...words].reduce((sum, c) => Math.imul(sum, 31) + c.charCodeAt(0), 7));
  const drawn = new Map(list.map((one) => [one, random()]));
  return [...list].sort((a, b) => drawn.get(a) - drawn.get(b));
}

// Whether there's something here for them right now.
function isTempted({ likes }) {
  const { book, groves } = thicket;
  if (likes == 'flowers') return groves.some(({ waterings }) => waterings);
  if (likes == 'dark') return state.dark;
  if (likes == 'quiet') return yard.away >= LONG_GONE;
  return likes == 'anything' || likes == book.menu;
}

// Who's new. It's one at a time, or a few if you've been away. The number of trees has nothing to do with
// it, so one is enough to meet everybody. "after" is what you've just put out for them, if anything.
function newcomers(after) {
  if (!thicket.groves.length) return []; // nobody comes for an empty hill
  const { guests } = thicket.book;
  const times = Object.values(guests);
  if (!times.length) return ['pigeon']; // always the first to turn up anywhere
  const slot = slotOf(rightNow());
  // the second one doesn't have to wait, so that there's something to see on the first day
  if (times.length > 1 && times.some((time) => slotOf(time) == slot)) return [];

  // whoever likes what you've just done goes first, and then the ones who are hard to catch
  const rank = ({ likes }) => [after, 'quiet', 'dark'].indexOf(likes) + 1 || 4;
  const strangers = VISITORS.filter((one) => !guests[one.kind] && isTempted(one));
  return shuffled(strangers, slot + thicket.groves[0].id)
    .sort((a, b) => rank(a) - rank(b))
    .filter(({ likes }, i) => likes != 'quiet' || i == 0) // and only one of the shy ones at a time
    .slice(0, yard.away >= 2 * LONG_GONE ? 3 : yard.away >= LONG_GONE ? 2 : 1)
    .map(({ kind }) => kind);
}

// Asks somebody in, and writes them down straight away, so that a reload doesn't bring somebody else.
// They still have to get here. If it can't be saved, it goes along with the next lot.
async function invite({ menu, after = menu } = {}) {
  const { book, email } = thicket;
  if (menu) book.menu = menu;
  const came = newcomers(after);
  const seen = localDay();
  const news = came.length || menu || book.seen != seen;
  for (const kind of came) book.guests[kind] = rightNow();
  book.seen = seen;
  yard.coming.push(...came);
  yard.unsaved.push(...came);
  if (!news) return;
  const saving = yard.unsaved.slice(0, 5); // the server doesn't take more than that at once
  await store.welcome(email, { seen, came: saving, menu });
  yard.unsaved = yard.unsaved.filter((kind) => !saving.includes(kind));
}

const quietly = (error) => {
  if (!(error instanceof Trouble)) throw error;
};

// Everybody who has been, the latest first. The ones who are nearly here don't count yet.
const met = () => {
  const { guests } = thicket.book;
  const isNear = (who) => yard.here.some((guest) => guest.who == who && guest.isNew);
  const been = VISITORS.filter((who) => guests[who.kind] && !yard.coming.includes(who.kind) && !isNear(who));
  return been.sort((a, b) => guests[b.kind] - guests[a.kind]);
};

// How many can be here at once, from how many trees on. More trees means more company, up to what
// fits on the screen.
const ROOM = [
  [1, 2],
  [2, 3],
  [5, 4],
  [10, 5],
  [25, 6],
];
const mostHere = () => (view.width < 700 || view.height < 520 ? 4 : 6);
const roomFor = (trees) =>
  Math.min(
    mostHere(),
    ROOM.reduce((room, [from, more]) => (trees >= from ? more : room), 0),
  );

/* ---------- where they sit ---------- */

// Everything they can sit on or have to stay clear of, in pixels.
function lookAround() {
  const { width, words } = view;
  const scale = zoom();
  const narrow = width < 700;
  const { sign } = thicket;
  const { personX: x } = state;
  const geo = {
    width,
    words,
    narrow,
    sign,
    scale, // for every metre
    unit: Math.max(0.62, (scale / 100) * (narrow ? 0.85 : 1)), // for every centimetre of animal
    trunk: trunkOf(chosenGrove()),
    person: { x, top: groundY(x) + 3 - 1.635 * scale },
  };
  // the bowl goes at the foot of the sign if there's no room next to it
  const next = sign.left - 45 * geo.unit;
  geo.bowl = next > 20 * geo.unit ? next : sign.left + sign.wide * 0.25;
  return geo;
}

const onGround = (find, { flip = false, low = false } = {}) => ({
  flip,
  low,
  at(geo, wide) {
    const x = find(geo, wide);
    return { x, y: groundY(x) + 4 };
  },
});
const atBowl = onGround(({ bowl, unit }, wide) => bowl - 26 * unit - wide / 2, { flip: true });
const pastBowl = onGround(({ bowl, unit }) => bowl - 175 * unit, { flip: true });
const nextToYou = onGround(({ person, unit }) => person.x + 95 * unit);
const furtherOn = onGround(({ person, unit }) => person.x + 190 * unit);
const underCan = onGround(({ person, scale }, wide) => person.x - 0.16 * scale - wide / 2, { low: true });
const rightEdge = onGround(({ width }, wide) => width - 4 - wide / 2);
const leftEdge = onGround((geo, wide) => 4 + wide / 2, { flip: true });
const GROUND = [atBowl, nextToYou, pastBowl, furtherOn, underCan, rightEdge, leftEdge];
const NARROW_GROUND = [underCan, rightEdge, leftEdge];

const onSign = (share) => ({
  at: ({ sign }) => ({ x: sign.left + sign.wide * share, y: sign.top + 3 }),
});
const SIGN = [onSign(0.3), onSign(0.72)];

const HEAD = [{ flip: true, at: ({ person, scale }) => ({ x: person.x + 0.04 * scale, y: person.top + 3 }) }];

// These are always on the move. "side" is which side of the page or the tree they keep to.
const FLOATING = ['sky', 'flowers', 'moon'];
const SIDES = [{ side: 1 }, { side: -1 }];

// How far one of them reaches to the left and right. On the sign they can overlap a little.
function reach(who, spot, geo) {
  const wide = who.wide * geo.unit;
  const { x } = spot.at(geo, wide);
  const half = SIGN.includes(spot) ? wide * 0.4 : wide / 2;
  return [x - half, x + half];
}

// Where one of them could go: where it is already if that's still fine, or else the best place that's
// free. "taken" has the spots that are gone, and what's gone of the ground and the top of the sign.
function findSpot(who, geo, taken, now) {
  const { narrow, width, scale, unit } = geo;
  const [, , w, h] = who.box.split(' ').map(Number);
  const tall = (who.wide * unit * h) / w;
  const isFree = (spot) => {
    if (taken[who.sits]?.includes(spot)) return false;
    if (spot.side || HEAD.includes(spot)) return true;
    if (spot.low && tall > 0.46 * scale) return false;
    const [left, right] = reach(who, spot, geo);
    const isGround = GROUND.includes(spot);
    if (isGround && (left < 2 || right > width - 2)) return false;
    return (isGround ? taken.grass : taken.board).every(([from, to]) => right <= from || left >= to);
  };
  const ground = narrow ? NARROW_GROUND : GROUND;
  const choices = {
    head: [...(scale > 75 ? HEAD : []), ...SIGN, ...ground], // a tiny person has no room up there
    sign: [...SIGN, ...ground],
    ground,
    sky: SIDES,
    flowers: SIDES,
    moon: SIDES.slice(0, 1),
  }[who.sits];
  return choices.includes(now) && isFree(now) ? now : choices.find(isFree);
}

// Gives as many of them a place as there's room for. Whoever is in "keep" stays put if possible.
function seat(list, geo, most, keep = new Map()) {
  const { person, scale, sign, trunk, narrow, bowl, unit } = geo;
  const half = (BOWL.wide / 2) * unit;
  const grass = [
    [sign.left + (narrow ? 18 : 0), sign.left + sign.wide],
    [trunk - 5, trunk + 5],
    // there's no room next to the person on a phone, so there they can stand in front of one leg
    [person.x - 0.14 * scale, person.x + (narrow ? -0.14 : 0.2) * scale],
    [bowl - half, bowl + half],
  ];
  const taken = { grass, board: [], head: [], sky: [], flowers: [], moon: [] };
  const seated = new Map();
  const ordered = [...list].sort((a, b) => keep.has(b.kind) - keep.has(a.kind));
  for (const who of ordered) {
    if (seated.size >= most) break;
    const spot = findSpot(who, geo, taken, keep.get(who.kind));
    if (!spot) continue;
    taken[who.sits]?.push(spot);
    if (SIGN.includes(spot)) taken.board.push(reach(who, spot, geo));
    if (GROUND.includes(spot)) {
      const [from, to] = reach(who, spot, geo);
      grass.push([from - 6, to + 6]);
    }
    seated.set(who.kind, spot);
  }
  return seated;
}

// Works out who should be here right now and where: first the new ones, then the ones who like what's
// on the menu, then whoever feels like it today. Anybody else leaves.
function gather() {
  if (!thicket.open || !thicket.sign) return;
  if (!thicket.groves.length) {
    // there's nothing left to sit about in
    for (const { button } of yard.here) button.remove();
    Object.assign(yard, { here: [], full: [], news: null });
    return;
  }
  const { book } = thicket;
  const slot = slotOf(rightNow());
  const isNew = ({ kind }) => slotOf(book.guests[kind]) == slot;
  const score = (who) => isNew(who) * 2 + (who.likes == book.menu);
  const around = VISITORS.filter(
    ({ kind, likes }) => book.guests[kind] && !yard.coming.includes(kind) && (likes != 'dark' || state.dark),
  );
  const list = shuffled(around, slot).sort((a, b) => score(b) - score(a));
  const most = Math.max(roomFor(allTrees()), list.filter(isNew).length);

  const geo = lookAround();
  const present = yard.here.filter((guest) => !guest.leaving);
  const plan = seat(list, geo, most);
  const chosen = list.filter(({ kind }) => plan.has(kind));
  const gentle = seat(chosen, geo, most, new Map(present.map(({ who, spot }) => [who.kind, spot])));
  const seated = gentle.size == plan.size ? gentle : plan;

  yard.full = list.filter(({ kind }) => !seated.has(kind));

  for (const guest of present) if (!seated.has(guest.who.kind)) guest.leaving = yard.shown ? 0.001 : 1;
  let late = 0;
  for (const who of chosen) {
    const spot = seated.get(who.kind);
    const guest = present.find((one) => one.who == who);
    if (guest) guest.spot = spot;
    else yard.here.push(join(who, spot, yard.begun && !still ? -0.3 * late++ : 1));
  }
  yard.begun = true;
}

// Puts one of them on the page. "trip" is how much of the way here they've done, 0 to 1.
function join(who, spot, trip) {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', who.name);
  button.innerHTML = `<svg viewBox="${who.box}" aria-hidden="true">${who.art}</svg>`;
  button.classList.toggle('floats', FLOATING.includes(who.sits));
  const guest = {
    who,
    spot,
    trip,
    button,
    svg: button.firstElementChild,
    unit: 0, // the size it was last drawn at
    clock: Math.random() * 60, // its own time, so that they don't all move together
    rest: 2 + 6 * Math.random(), // seconds until it next moves for no reason
    act: '', // what it's doing until then: peck, hop, turn
    done: 0, // how far along that is, 0 to 1
    hops: 0, // how many hops are left, when there's something to hop about
    calm: 0, // how far a flying one has slowed down, so that you can read what it thinks
    remarks: slotOf(thicket.book.guests[who.kind]) == slotOf(rightNow()) ? 0 : 1, // what it says next
    leaving: 0, // how far gone it is
    x: 0,
    y: 0,
  };
  button.onclick = () => think(guest);
  layer.append(button);
  return guest;
}

/* ---------- moving about ---------- */

// How long it takes them to get here, in seconds.
const PACE = { fly: 2.3, float: 5, walk: 3.2, hop: 4, waddle: 5, crawl: 7 };

// A flying visitor's place on its round, and which way it's going.
function roundOf(guest, geo) {
  const { who, spot, clock } = guest;
  const { width, words, narrow, person, trunk, unit, scale } = geo;
  const { side } = spot;
  const t = still ? 0.7 : clock;

  if (who.sits == 'moon') {
    const [moonX, moonY, r] = view.sun;
    const half = 0.55 * who.wide * unit;
    const far = r + half + 3 * Math.sin(t * 2.7);
    // clear of the words and the edge
    const [x, y] = [Math.max(moonX, r + 2 * half + 7), Math.max(moonY, words + r + 2 * half + 7)];
    return { x: x + far * Math.cos(t * 0.8), y: y + far * Math.sin(t * 0.8), turn: 14 * Math.sin(t * 1.9) };
  }

  if (who.sits == 'flowers') {
    const high = clamp(chosenGrove().tall + 0.28, 0.62, 1.25) * scale;
    const x = trunk - side * (0.3 * scale + 6 * Math.sin(t * 0.9) + 9 * Math.sin(t * 0.37));
    const y = groundY(x) - high - 5 * Math.sin(t * 1.3) - 3 * Math.sin(t * 3.1);
    return { x, y, turn: 9 * Math.sin(t * 1.1), flip: side > 0 };
  }

  // between the words and the lowest a bird can go without hitting anybody
  const tall = who.sits == 'sky' ? 0.5 * who.wide * unit : 0;
  const top = words + 10 + tall * 0.6;
  const floor = Math.max(top, Math.min(person.top - yard.hat - 16, yard.ceiling) - tall * 0.6);
  const middle = lerp(top, floor, 0.45);
  const high = Math.min((floor - top) / 2, 44);
  const across = narrow ? width * 0.16 : clamp(width * 0.1, 60, 130);
  const x = width * (narrow ? 0.5 - 0.2 * side : 0.5 + 0.31 * side);
  if (who.moves == 'float')
    return {
      x: x + across * 0.6 * Math.sin(t * 0.21),
      y: middle + 5 * Math.sin(t * 0.8),
      turn: 5 * Math.sin(t * 0.6),
    };
  if (who.kind == 'bat') {
    const wobble = 4 * Math.sin(t * 7) + 3 * Math.sin(t * 4.3);
    return {
      x: x + across * Math.sin(t * 0.8),
      y: middle + high * 0.7 * Math.sin(t * 1.7) + wobble,
      turn: 10 * Math.cos(t * 0.8),
    };
  }
  // a figure of eight
  const speed = who.kind == 'swift' ? 0.75 : 0.5;
  const a = t * speed;
  const [dx, dy] = [-across * Math.sin(a), 2 * high * 0.8 * Math.cos(2 * a)];
  const at = { x: x + across * Math.cos(a), y: middle + high * 0.8 * Math.sin(2 * a), trail: true };
  // the swift is drawn from above, with its head up, and the tern from the side
  if (who.kind == 'swift') return { ...at, turn: (Math.atan2(dy, dx) * 180) / Math.PI + 90 };
  return { ...at, flip: dx > 0, turn: (Math.atan2(dy, Math.abs(dx)) * 180) / Math.PI / 2.4 };
}

// Where one of them is right now: the middle of its feet, or of all of it for the ones in the air.
function whereabouts(guest, geo) {
  const { who, spot, trip, clock } = guest;
  const { unit, width, words } = geo;
  const wide = who.wide * unit;
  const floats = FLOATING.includes(who.sits);
  let home;
  if (floats) {
    home = roundOf(guest, geo);
    if (guest.calm > 0) {
      const { x, y } = guest.anchor;
      const [cx, cy] = still ? [x, y] : [x + 13 * Math.cos(clock * 2.2), y + 6 * Math.sin(clock * 2.2)];
      const calm = ease(guest.calm);
      home.x = lerp(home.x, cx, calm);
      home.y = lerp(home.y, cy, calm);
    }
  } else {
    home = { flip: spot.flip, turn: 0, ...spot.at(geo, wide) };
    // it does 25 metres a day, and this is that
    if (who.kind == 'snail') home.x -= Math.min(wide * 0.4, ((clock % 3600) * 25 * geo.scale) / 86400);
  }
  if (trip >= 1) return { size: 1, show: 1, ...home };

  const left = 1 - Math.max(0, trip);
  if (who.kind == 'snail') return { size: 1, ...home, show: 1 - left }; // nobody ever sees one arrive
  if (who.moves == 'float')
    return {
      size: 1,
      show: 1,
      ...home,
      x: home.x + left ** 1.5 * width * 0.5,
      y: home.y - left ** 1.5 * 0.7 * words,
    };
  if (who.moves == 'fly') {
    // it swoops in from the side it has its back to
    const from = home.flip ? -wide : width + wide;
    const high = Math.min(words + 14, home.y - 30);
    const t = 1 - left ** 1.7;
    const u = 1 - t;
    const bend = (a, b, c, d) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
    const x = bend(from, lerp(from, home.x, 0.55), home.x + (from - home.x) * 0.16, home.x);
    const y = bend(high, high - 10, home.y - (floats ? 0 : 70), home.y);
    const turn = floats ? home.turn * t : -12 * Math.sin(Math.PI * t) + (home.turn ?? 0);
    return { ...home, x, y, turn, size: lerp(0.45, 1, t), show: 1, trail: true };
  }

  // the others come in from the nearest side, on foot
  const from = home.x < width / 2 ? -wide : width + wide;
  const x = lerp(home.x, from, left);
  const step = trip * PACE[who.moves];
  const lift = { walk: 3 * Math.abs(Math.sin(step * 9)), hop: 15 * unit * Math.abs(Math.sin(step * 5)) };
  return {
    x,
    y: groundY(x) + 4 - (lift[who.moves] ?? 0),
    flip: from < home.x,
    turn: { waddle: 8 * Math.sin(step * 8), crawl: 2.5 * Math.sin(step * 4) }[who.moves] ?? 0,
    size: 1,
    show: 1,
  };
}

// A peck, a hop or a look over the shoulder, now and then.
function fidget(guest, dt) {
  const { who } = guest;
  const none = { turn: 0, lift: 0, flip: false };
  if (guest.hops > 0) {
    guest.hops = Math.max(0, guest.hops - dt * 2.6);
    return { ...none, lift: 14 * Math.abs(Math.sin(Math.PI * guest.hops)) };
  }
  if (!guest.act) {
    if ((guest.rest -= dt) > 0 || who.moves == 'crawl') return none;
    const acts = { fly: ['peck', 'peck', 'hop', 'turn'], waddle: ['rock', 'turn'] }[who.moves];
    guest.act = (acts ?? ['hop', 'turn'])[Math.floor(Math.random() * (acts ?? [1, 1]).length)];
    guest.done = 0;
  }
  const { act } = guest;
  guest.done += dt / { peck: 0.9, hop: 0.35, turn: 1.8, rock: 1.4 }[act];
  const wave = Math.sin(Math.PI * Math.min(1, guest.done));
  if (guest.done >= 1) Object.assign(guest, { act: '', rest: 3 + 7 * Math.random() });
  if (act == 'peck') return { ...none, turn: -17 * Math.sin(2 * Math.PI * guest.done) ** 2 };
  if (act == 'rock') return { ...none, turn: 6 * Math.sin(4 * Math.PI * guest.done) };
  return act == 'hop' ? { ...none, lift: 9 * wave } : { ...none, flip: true };
}

// Whether the mouse is on something. A finger leaves that behind wherever it last was, so it doesn't count.
const mouse = matchMedia('(hover: hover)');
const isOver = (one) => mouse.matches && one.matches(':hover');

function moveGuest(guest, geo, dt) {
  const { who, svg, button } = guest;
  const { unit } = geo;
  const floats = FLOATING.includes(who.sits);
  const talking = yard.talker == guest;
  guest.clock += dt;
  const busy = talking || isOver(button);
  if (floats && busy && guest.trip >= 1) {
    const edge = guest.wide / 2 + 15;
    guest.anchor ??= { x: clamp(guest.x, edge, geo.width - edge), y: guest.y };
    guest.calm = Math.min(1, guest.calm + dt * 2);
  } else if (guest.calm > 0 && (guest.calm -= dt) <= 0) Object.assign(guest, { calm: 0, anchor: null });

  const wasOnTheWay = guest.trip < 1;
  if (wasOnTheWay) guest.trip = still ? 1 : Math.min(1, guest.trip + dt / PACE[who.moves]);
  if (guest.leaving) guest.leaving = still ? 1 : Math.min(1, guest.leaving + dt / 1.3);

  if (Math.abs(guest.unit / unit - 1) > 0.004 || !guest.unit) {
    const [, , w, h] = who.box.split(' ').map(Number);
    Object.assign(guest, { unit, wide: who.wide * unit, tall: (who.wide * unit * h) / w });
    svg.setAttribute('width', guest.wide.toFixed(1));
    svg.setAttribute('height', guest.tall.toFixed(1));
  }

  const at = whereabouts(guest, geo);
  const small = still || floats || guest.trip < 1 || talking ? null : fidget(guest, dt);
  if (small) {
    at.y -= small.lift;
    at.turn += small.turn;
    if (small.flip) at.flip = !at.flip;
  }
  if (guest.leaving) {
    // whoever can fly flies off, and the others are just gone
    const gone = guest.leaving ** 2;
    if (who.moves == 'fly') {
      at.x += (at.flip ? 1 : -1) * gone * geo.width * 0.7;
      at.y -= gone * view.ground * 0.8;
    }
    at.show = 1 - ease(guest.leaving);
  }

  if (at.trail && !still && yard.shown >= 1 && !guest.leaving) {
    // a dot every nine pixels
    const [x, y] = [at.x, at.y - (floats ? 0 : guest.tall * 0.4)];
    const last = (guest.dot ??= { x, y });
    const far = Math.hypot(x - last.x, y - last.y);
    for (let d = 9; d <= far && far < 300; d += 9) {
      guest.dot = { x: lerp(last.x, x, d / far), y: lerp(last.y, y, d / far) };
      yard.dots.push({ ...guest.dot, left: 1 });
    }
    if (far >= 300) guest.dot = null; // the page has just changed size
  } else guest.dot = null;

  Object.assign(guest, { x: at.x, y: at.y });
  const top = at.y - guest.tall * (floats ? 0.5 : 1);
  button.style.transform = `translate(${(at.x - guest.wide / 2).toFixed(1)}px,${top.toFixed(1)}px)`;
  button.style.opacity = at.show;
  const size = `${((at.flip ? -1 : 1) * at.size).toFixed(3)},${at.size.toFixed(3)}`;
  svg.style.transform = `scale(${size}) rotate(${(at.turn * 1).toFixed(1)}deg)`;

  // whoever has just got here for the first time says so
  if (wasOnTheWay && guest.trip >= 1 && guest.isNew) {
    guest.isNew = false;
    fillCompany();
    think(guest);
  }
}

function tickVisitors(dt) {
  const { groves, look, rewind } = thicket;
  const grove = chosenGrove();

  // a new day or night, or the first look at this one
  const slot = groves.length ? slotOf(rightNow()) : '';
  if (slot != yard.slot) {
    yard.slot = slot;
    setLight();
    if (slot) invite().catch(quietly);
    if (yard.begun) gather();
    fillCompany();
  }

  const out = !!grove && thicket.settled && !rewind && look < 0.5 && grove.risen >= 1;
  if (out && !yard.shown) gather(); // they find a new place whenever you've moved along
  yard.shown = still || !grove ? +out : clamp(yard.shown + (out ? dt * 4 : -dt * 8));
  layer.style.opacity = yard.shown;
  layer.style.visibility = yard.shown ? '' : 'hidden';
  if (!yard.shown) {
    hush();
    yard.dots = [];
    return;
  }

  // the new ones come one after the other, and wait until you can see them
  const busy = yard.talker || document.querySelector('dialog[open]') || thicket.pour > 0;
  if (yard.shown >= 1 && !busy) {
    if (yard.news) {
      const { hops, ...words } = yard.news;
      yard.news = null;
      if (hops && !still) yard.here.forEach((guest, i) => (guest.hops = hops + 0.3 * i));
      const one =
        yard.here.find(({ leaving, who }) => !leaving && !FLOATING.includes(who.sits)) ?? yard.here[0];
      if (one) think(one, words);
    } else if (yard.coming.length && (yard.wait -= dt) <= 0) {
      const kind = yard.coming.shift();
      yard.wait = 1.2;
      gather();
      const guest = yard.here.find(({ who }) => who.kind == kind);
      if (guest && still) think(guest);
      else if (guest) guest.isNew = true;
      fillCompany();
    }
  }

  const geo = lookAround();
  const onHead = yard.here.find(({ spot, trip, leaving }) => HEAD.includes(spot) && trip >= 1 && !leaving);
  yard.hat = onHead ? onHead.tall - 3 : 0;
  const onLand = yard.talker && !FLOATING.includes(yard.talker.who.sits);
  yard.ceiling = towards(yard.ceiling, onLand ? yard.top - 8 : view.ground, 6, dt);
  for (const guest of yard.here) moveGuest(guest, geo, dt);
  for (const { button } of yard.here.filter(({ leaving }) => leaving >= 1)) button.remove();
  yard.here = yard.here.filter(({ leaving }) => leaving < 1);
  for (const dot of yard.dots) dot.left -= dt / 2.4;
  yard.dots = yard.dots.filter(({ left }) => left > 0);
  placeBowl(geo);
  placeThought(dt);
}

/* ---------- the bowl, and the dots behind whoever is flying ---------- */

const bowl = $('bowl');

function placeBowl({ bowl: x, unit }) {
  const { menu } = thicket.book;
  if (bowl.dataset.menu != menu) {
    bowl.dataset.menu = menu;
    bowl.firstElementChild.innerHTML = BOWL.back + MENU[menu] + BOWL.front;
    bowl.setAttribute('aria-label', menu == 'nothing' ? 'An empty bowl' : `A bowl of ${menu}`);
  }
  const wide = BOWL.wide * unit;
  bowl.style.width = `${wide.toFixed(1)}px`;
  bowl.style.transform = `translate(${x - wide / 2}px,${groundY(x) + 5 - bowl.offsetHeight}px)`;
}

// They go on the layer that the other view uses for the pencil.
let dotted = false;
function drawDots() {
  const { dots, shown } = yard;
  if (!dots.length && !dotted) return;
  paint(); // wipes it clean
  dotted = dots.length > 0;
  pen.fillStyle = '#fff8ec';
  for (const { x, y, left } of dots) {
    pen.globalAlpha = Math.min(1, left * 2) * shown;
    pen.beginPath();
    pen.arc(x, y, 1.4, 0, 7);
    pen.fill();
  }
  pen.globalAlpha = 1;
}

/* ---------- what they think ---------- */

// Something about the menu, once everybody who likes what's out has been.
function menuTip() {
  const { menu, guests } = thicket.book;
  const left = Object.keys(MENU).filter((food) =>
    VISITORS.some(({ kind, likes }) => likes == food && !guests[kind]),
  );
  if (!left.length || left.includes(menu)) return null;
  const again = menu == 'nothing' ? 'Nothing again?' : `${capital(menu)} again?`;
  const other = left[0] == 'nothing' ? 'putting out nothing' : left[0];
  return { text: `${again}\nTry ${other}. You’ll meet people.`, link: 'Change the menu', go: openArrivals };
}

// What one of them has to say about what you've just done, once the cards are closed.
function gossip(what) {
  if (what == 'planted') yard.news = { text: 'That’s more like it.', hops: 3 };
  if (what == 'flown') {
    const again = thicket.tab.length > 1;
    const text = again
      ? 'Another one?\nWe’ll need a bigger thicket.'
      : 'You know some of us\ndo that for free.';
    yard.news = { text, link: 'Plant more', go: openMore };
  }
}

// They say one thing when they turn up and another if you tap them after that, or if they've been before.
// If the trees aren't up to it yet, the second one is about those.
function remark(guest) {
  const { says, nudge } = guest.who;
  const turn = guest.remarks++ % 3;
  if (turn == 0) return { text: says[0] };
  if (turn == 2) {
    const tip = menuTip();
    if (tip) return tip;
    guest.remarks = 1;
    return { text: says[0] };
  }
  const text = nudge?.({ trees: allTrees(), tall: chosenGrove().tall });
  return text ? { text, link: 'Plant more', go: openMore } : { text: says[1] ?? says[0] };
}

function think(guest, words) {
  const { text, link = '', go = null } = words ?? remark(guest);
  const [said, button] = thought.children;
  said.textContent = text;
  button.textContent = link;
  button.hidden = !link;
  button.onclick = () => {
    hush();
    go();
  };
  Object.assign(yard, { talker: guest, last: null, left: 2.6 + text.length * 0.065 + (link ? 2.4 : 0) });
  thought.classList.remove('off');
  $('live').textContent = `${guest.who.name}: ${text.replaceAll('\n', ' ')}`;
  placeThought(0);
}

function hush() {
  if (!yard.talker) return;
  yard.talker = null;
  thought.classList.add('off');
}

// How far from the left it goes: over the middle of whoever it is, or if they're on the ground, a bit to
// the side when that keeps the sign and your head in view.
function besideThem(middle, wide, onGround) {
  const { sign, person, scale } = lookAround();
  const inTheWay = [
    [sign.left - 6, sign.left + sign.wide + 6],
    [person.x - 0.25 * scale, person.x + 0.25 * scale],
  ];
  const [least, most] = [10, view.width - wide - 10];
  const centred = middle - wide / 2;
  const aside = inTheWay.map(([from, to]) => (middle < from ? from - wide : to));
  const fits = (left) =>
    left >= Math.max(least, middle - wide + 24) &&
    left <= Math.min(most, middle - 24) &&
    inTheWay.every(([from, to]) => left + wide <= from || left >= to);
  return (onGround && [centred, ...aside].find(fits)) || clamp(centred, least, most);
}

function placeThought(dt) {
  const { talker } = yard;
  if (!talker) return;
  const reading = isOver(thought) || isOver(talker.button) || thought.matches(':focus-within');
  if (!reading) yard.left -= dt;
  if (yard.left <= 0 || talker.leaving || !yard.here.includes(talker)) {
    hush();
    return;
  }
  const { x, y, tall = 0 } = talker;
  const floats = FLOATING.includes(talker.who.sits);
  const [wide, high] = [thought.offsetWidth, thought.offsetHeight];
  const [head, feet] = floats ? [y - tall / 2, y + tall / 2] : [y - tall, y];
  // It goes above them, unless there are words in the way. If it can't go below them either, it gets as
  // close as it can. It doesn't change sides halfway, or it would sweep over them.
  const fresh = yard.last != talker;
  const above = head - high - 20;
  const under = fresh ? floats && above < view.words : yard.under;
  const top = under ? feet + 22 : clamp(view.words + 2, above, above + 12);
  // what's going round in circles doesn't take it along
  const middle = floats && talker.anchor ? talker.anchor.x : x;
  const left = besideThem(middle, wide, GROUND.includes(talker.spot));
  const steady = floats && !fresh && !still;
  Object.assign(yard, { top: steady ? towards(yard.top, top, 3, dt) : top, under, last: talker });
  thought.classList.toggle('under', under);
  thought.style.setProperty('--head', `${clamp(middle - left, 24, wide - 24)}px`);
  thought.style.transform = `translate(${left.toFixed(1)}px,${yard.top.toFixed(1)}px)`;
}

thought.onclick = hush;
addEventListener('keydown', (e) => {
  if (e.key == 'Escape' && !document.querySelector('dialog[open]')) hush();
});

/* ---------- opening and closing ---------- */

function openYard() {
  const { seen } = thicket.book;
  closeYard();
  yard.away = seen ? Math.round((Date.parse(localDay()) - Date.parse(seen)) / DAY) : 0;
}

function closeYard() {
  hush();
  yard.here.forEach(({ button }) => button.remove());
  Object.assign(yard, {
    slot: '',
    coming: [],
    here: [],
    full: [],
    begun: false,
    shown: 0,
    wait: 1.2,
    news: null,
  });
  Object.assign(yard, { dots: [], hat: 0, ceiling: view.ground });
}

/* ---------- the list of arrivals ---------- */

// The line under the title, which is the way in.
function fillCompany() {
  const count = met().length;
  const before = $('head').offsetHeight;
  $('company').hidden = !count;
  write('guests', plural(count, 'arrival'));
  if ($('head').offsetHeight != before) measure();
}

// "the crow", but "the Arctic fox"
const theOne = ({ name }) =>
  `the ${/^(Ad|Arc|Bog)/.test(name) ? name : name[0].toLowerCase() + name.slice(1)}`;

// What a few more trees would do for the company, if anything.
function fillRoom() {
  const trees = allTrees();
  const now = roomFor(trees);
  const [from, more] = ROOM.find(([, room]) => room > now && room <= mostHere()) ?? [];
  let line = `There’s room for ${inWords(now)} visitors at a time. Any more and it’s an airport.`;
  if (!trees) line = 'Nobody lands on an empty hill. One tree has room for two visitors.';
  else if (from) {
    const have = trees == 1 ? 'One tree has' : `${capital(inWords(trees))} trees have`;
    const [first, second, ...others] = yard.full;
    let circling = '';
    if (first) circling = `, so ${theOne(first)} is still circling`;
    if (second) {
      const rest = others.length ? `${inWords(others.length + 1)} others` : theOne(second);
      circling = `, so ${theOne(first)} and ${rest} are still circling`;
    }
    line = `${have} room for ${inWords(now)} visitors${circling}. ${capital(inWords(from))} trees have room for ${inWords(more)}.`;
  }
  write('room', line);
  $('make-room').hidden = !from;
  $('make-room').textContent = trees ? 'Plant more' : 'Plant some';
}

const portrait = ({ box, art }) => `<svg viewBox="${box}" aria-hidden="true">${art}</svg>`;

function fillArrivals() {
  const { menu, guests } = thicket.book;
  const been = met();
  const strangers = VISITORS.filter((one) => !been.includes(one));
  const none = 'Nobody yet. Give it a moment.';
  const some = `${been.length} of ${VISITORS.length} so far, and not one litre of fuel.`;
  const all = `All ${VISITORS.length} of them, and not one litre of fuel.`;
  write('met', !been.length ? none : strangers.length ? some : all);

  $('menu').value = menu;
  fitMenu($('menu'));
  const fans = VISITORS.filter(({ likes }) => likes == menu);
  const tried = fans.every(({ kind }) => guests[kind]);
  let news = '';
  if (yard.coming.length) news = 'Somebody’s on their way.';
  else if (tried && strangers.length) {
    const who = menu == 'nothing' ? 'who comes for nothing' : `who likes ${menu}`;
    news = `Everybody ${who} has been. ${menuTip() ? 'Try something else.' : ''}`.trim();
  }
  write('menu-news', news);
  fillRoom();

  $('been').innerHTML = been
    .map((one) => {
      const { name, how, far, source } = one;
      const story = source ? `<a href="${source}" target="_blank" rel="noopener">${how}</a>` : how;
      return `<li><i>${portrait(one)}</i><span><b>${name}</b><small>${story}</small></span><span class="far">${far}<small>0 kg</small></span></li>`;
    })
    .join('');

  const rows = Object.entries(LIKES).map(([likes, [one, more]]) => {
    const some = strangers.filter((who) => who.likes == likes);
    const hint = some.length == 1 ? `Somebody who ${one}` : `${capital(inWords(some.length))} who ${more}`;
    return (
      some.length &&
      `<li><small>${hint}</small><span>${some.map((who) => `<i>${portrait(who)}</i>`).join('')}</span></li>`
    );
  });
  $('to-come').innerHTML = rows.filter(Boolean).join('');
}

function openArrivals() {
  hush();
  arrivals.showModal();
  arrivals.querySelector('.oops').textContent = '';
  fillArrivals();
  arrivals.querySelector('div').scrollTop = 0;
}
$('guests').onclick = openArrivals;
bowl.onclick = openArrivals;

$('menu').addEventListener('change', async () => {
  const { value } = $('menu');
  const oops = arrivals.querySelector('.oops');
  oops.textContent = '';
  try {
    const saving = invite({ menu: value });
    fillArrivals();
    if (!$('menu-news').textContent) write('menu-news', 'Word will get round.');
    gather();
    await saving;
  } catch (error) {
    quietly(error);
    oops.textContent = error.message;
  }
});

$('make-room').onclick = () => {
  arrivals.close();
  openMore();
};
