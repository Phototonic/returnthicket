'use strict';

// The animals that drop in on your thicket: who comes, where they sit, what they think, and the card with
// everybody who has been. animals.js has who they are and moves.js how they move. None of this does anything
// for the trees, and nobody minds if you stay away.

const layer = $('visitors');
const thought = $('thought');
const arrivals = $('arrivals');

/* ---------- day and night ---------- */

const HOUR = 60 * 60 * 1000;

// Whoever is new stays for the rest of the day or the night. In the far north and south that can take months,
// so there it's until the sun has been round once.
function slotOf(time) {
  const { dial } = sunAt(time);
  return isNight(time) ? `night ${Math.round(dial)}` : `day ${Math.floor(dial)}`;
}

// The next moment that it's dark, give or take five minutes.
function nextDark(time) {
  const end = time + 200 * DAY;
  while (!isNight(time) && time < end) time += HOUR / 12;
  return time;
}

/* ---------- who comes, and when ---------- */

const LONG_GONE = 5; // days away before the shy ones dare to come

// The same words always give the same numbers, so a reload doesn't change who's there.
const luck = (words) => seeded([...words].reduce((sum, c) => Math.imul(sum, 31) + c.charCodeAt(0), 7));

function shuffled(list, words) {
  const random = luck(words);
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

// When the next new one is due. The first one finds a new thicket in three minutes, and then it takes longer
// every time: seven hours or so for the second, a day for the tenth and two for the last. The number of
// trees has nothing to do with it, so one is enough to meet everybody.
function dueAt() {
  const { groves, book } = thicket;
  const times = Object.values(book.guests);
  if (!groves.length || times.length == VISITORS.length) return Infinity;
  if (!times.length) return groves[0].planted + HOUR / 20;
  const late = 0.75 + 0.5 * luck(groves[0].id + times.length)();
  return Math.max(...times) + (5 + 1.9 * times.length) * late * HOUR;
}

// Who that would be right now, if there's anybody.
function nextOne() {
  const { groves, book } = thicket;
  const { guests, menu } = book;
  if (rightNow() < dueAt() && !(yard.extra && groves.length)) return null;
  const met = Object.keys(guests).length;
  if (!met) return VISITORS[0]; // a pigeon is always the first to turn up anywhere
  const strangers = VISITORS.filter((who) => !guests[who.kind] && isTempted(who));
  // the ones who are hard to catch go first, and then whoever you've put something out for
  const rank = ({ likes }) => ({ quiet: 0, dark: 1, flowers: 2, [menu]: 2 })[likes] ?? 3;
  return shuffled(strangers, groves[0].id + met).sort((a, b) => rank(a) - rank(b))[0];
}

// They go in the book straight away, so that a reload doesn't bring somebody else, and then they still have
// to get here. If you've been away for a while, a few more follow. Only the first of those can be shy.
function bringIn({ kind }) {
  if (rightNow() < dueAt()) yard.extra--;
  yard.away = 0;
  thicket.book.guests[kind] = rightNow();
  yard.unsaved.push(kind);
  gather();
  const guest = yard.here.find(({ who, leaving }) => who.kind == kind && !leaving);
  if (guest && still) think(guest);
  else if (guest) guest.isNew = true;
  fillCompany();
  keepBook().catch(quietly);
}

// Saves who's new, what's on the menu and that you've been here today. If that doesn't work, the new ones go
// along with the next lot.
async function keepBook(menu) {
  const { book, email } = thicket;
  const seen = localDay();
  if (!yard.unsaved.length && !menu && seen == book.seen) return;
  Object.assign(book, { seen, menu: menu ?? book.menu });
  const came = yard.unsaved.slice(0, 5); // the server doesn't take more than that at once
  await store.welcome(email, { seen, came, menu });
  yard.unsaved = yard.unsaved.filter((kind) => !came.includes(kind));
}

const quietly = (error) => {
  if (!(error instanceof Trouble)) throw error;
};

// Everybody who has been, the latest first. Whoever is nearly here doesn't count yet.
const met = () => {
  const { guests } = thicket.book;
  const isNear = (who) => yard.here.some((guest) => guest.who == who && guest.isNew);
  const been = VISITORS.filter((who) => guests[who.kind] && !isNear(who));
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
  const size = peopleScale(); // the same for the person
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
    person: { x, size, top: groundY(x) + 3 - 1.635 * size },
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
const underCan = onGround(({ person }, wide) => person.x - 0.16 * person.size - wide / 2, { low: true });
const rightEdge = onGround(({ width }, wide) => width - 4 - wide / 2);
const leftEdge = onGround((geo, wide) => 4 + wide / 2, { flip: true });
const GROUND = [atBowl, nextToYou, pastBowl, furtherOn, underCan, rightEdge, leftEdge];
const NARROW_GROUND = [underCan, rightEdge, leftEdge];

const onSign = (share) => ({
  at: ({ sign }) => ({ x: sign.left + sign.wide * share, y: sign.top + 3 }),
});
const SIGN = [onSign(0.3), onSign(0.72)];

const HEAD = [
  { flip: true, at: ({ person: { x, size, top } }) => ({ x: x + (0.04 - family.lean) * size, y: top + 3 }) },
];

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
  const { narrow, width, person, unit } = geo;
  const [, , w, h] = who.box.split(' ').map(Number);
  const tall = (who.wide * unit * h) / w;
  const isFree = (spot) => {
    if (taken[who.sits]?.includes(spot)) return false;
    if (spot.side || HEAD.includes(spot)) return true;
    if (spot.low && tall > 0.46 * person.size) return false;
    const [left, right] = reach(who, spot, geo);
    const isGround = GROUND.includes(spot);
    if (isGround && (left < 2 || right > width - 2)) return false;
    return (isGround ? taken.grass : taken.board).every(([from, to]) => right <= from || left >= to);
  };
  const ground = narrow ? NARROW_GROUND : GROUND;
  const choices = {
    head: [...(person.size > 75 ? HEAD : []), ...SIGN, ...ground], // a tiny person has no room up there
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
  const { person, sign, trunk, narrow, bowl, unit } = geo;
  const half = (BOWL.wide / 2) * unit;
  const grass = [
    [sign.left + (narrow ? 18 : 0), sign.left + sign.wide],
    [trunk - 5, trunk + 5],
    // there's no room next to the person on a phone, so there they can stand in front of one leg
    [person.x - 0.14 * person.size, person.x + (narrow ? -0.14 : 0.2) * person.size],
    [bowl - half, bowl + half],
  ];
  if (family.comes) grass.push([person.x - 1.5 * person.size, person.x]);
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

// Works out who should be here right now and where: first the new ones, then whoever has gone for the
// fewest turns, then the ones who like what's on the menu, and then whoever feels like it today. Anybody
// else leaves. If it's only about a turn, nobody who's here already has to get up for somebody else.
function gather(isTurn = false) {
  if (!thicket.open || !thicket.sign) return;
  if (!thicket.groves.length) {
    // there's nothing left to sit about in
    for (const { button } of yard.here) button.remove();
    Object.assign(yard, { here: [], full: [], news: null });
    return;
  }
  const { guests, menu } = thicket.book;
  const slot = slotOf(rightNow());
  const present = yard.here.filter((guest) => !guest.leaving);
  const isNew = ({ kind }) => slotOf(guests[kind]) == slot;
  const stays = (who) => isTurn && present.some((guest) => guest.who == who);
  const score = (who) =>
    100 * isNew(who) + 50 * stays(who) - 2 * (yard.turns.get(who.kind) ?? 0) + (who.likes == menu);
  const around = VISITORS.filter(
    ({ kind, likes }) => guests[kind] && !yard.out.has(kind) && (likes != 'dark' || state.dark),
  );
  const list = shuffled(around, slot).sort((a, b) => score(b) - score(a));
  const most = Math.max(roomFor(allTrees()), list.filter(isNew).length);

  const geo = lookAround();
  const plan = seat(list, geo, most);
  const chosen = list.filter(({ kind }) => plan.has(kind));
  const gentle = seat(chosen, geo, most, new Map(present.map(({ who, spot }) => [who.kind, spot])));
  const seated = gentle.size == plan.size ? gentle : plan;

  yard.full = list.filter(({ kind }) => !seated.has(kind));

  for (const guest of present) if (!seated.has(guest.who.kind)) guest.leaving = yard.shown ? 1e-6 : 1;
  // when you open your thicket they're all there already, except for one who's always late. That's never
  // the snail, or you'd have to wait until Thursday
  const last = chosen.findLast(({ kind }) => kind != 'snail');
  let late = 0;
  for (const who of chosen) {
    const spot = seated.get(who.kind);
    const guest = present.find((one) => one.who == who);
    if (guest) moveOver(guest, spot);
    else if (still || (!yard.begun && who != last)) yard.here.push(join(who, spot));
    else yard.here.push(join(who, spot, 0.8 + 0.9 * late++));
  }
  yard.begun = true;
}

// Puts one of them on the page: there already, or on its way after a wait of so many seconds.
function join(who, spot, wait) {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', who.name);
  button.innerHTML = `<svg viewBox="${who.box}" aria-hidden="true">${who.art}</svg>`;
  button.classList.toggle('floats', FLOATING.includes(who.sits));
  const svg = button.firstElementChild;
  const isThere = wait == null;
  const guest = {
    who,
    spot,
    button,
    svg,
    rig: still ? null : takeApart(svg, who), // see moves.js
    trip: isThere ? 1 : 0, // how much of the way here it has done
    wait: wait ?? 0, // seconds until it sets off
    leaving: 0, // how far gone it is, 0 to 1
    takes: 0, // how many seconds the trip takes, in or out
    edge: 0, // x of where that starts or ends
    from: null, // where it was before, if it only has to come from another place on the page
    start: null, // where it was when it left

    unit: 0, // how big it was last drawn: pixels for every centimetre
    px: 0, // and for every step in the drawing
    wide: 0,
    tall: 0,
    x: 0,
    y: 0,
    size: 1, // it starts out smaller when it comes from far away
    vx: 0, // how fast it's going, in pixels a second
    vy: 0,
    flip: false, // whether it looks to the right
    face: 0, // the same, but it takes a moment to turn round: 1 is left and -1 is right
    course: null, // which way it's heading, for the ones you see from above

    clock: Math.random() * 60, // its own time, so that they don't all move together
    beat: 0, // how many times its wings have beaten
    held: 0, // how much it's just gliding, 0 to 1
    since: isThere ? 99 : 0, // seconds since it got here
    rest: 2 + 6 * Math.random(), // seconds until it next does something for no reason
    act: '', // what that is, from ACTS in moves.js
    did: '', // what it was last time
    done: 0, // how far along it is, 0 to 1
    hops: 0, // how many hops are left, when there's something to hop about
    calm: 0, // how far a flying one has slowed down, so that you can read what it thinks
    anchor: null, // and where it was when it did
    dot: null, // the last of the dots behind it
    isNew: false, // whether it's on its way here for the very first time
    remarks: slotOf(thicket.book.guests[who.kind]) == slotOf(rightNow()) ? 0 : 1, // what it says next
  };
  button.onclick = () => think(guest);
  layer.append(button);
  return guest;
}

// Now and then one of them goes off for a bit, and somebody who's still circling takes the place.
function goForTurns(dt) {
  let isBack = false;
  for (const [kind, left] of yard.out) {
    if (left > dt) yard.out.set(kind, left - dt);
    else isBack = yard.out.delete(kind);
  }
  if (isBack) gather(true);
  if (still || (yard.stir -= dt) > 0) return;
  const isFree = ({ who, button, trip, since, leaving, isNew }) =>
    trip >= 1 &&
    since > 9 &&
    !leaving &&
    !isNew &&
    who.kind != 'snail' &&
    !isOver(button) &&
    !button.matches(':focus');
  const free = yard.here.filter((guest) => guest != yard.talker && isFree(guest));
  yard.stir = free.length ? 40 + 40 * Math.random() : 4;
  if (!free.length || yard.out.size) return;
  const { kind } = free[Math.floor(Math.random() * free.length)].who;
  yard.turns.set(kind, (yard.turns.get(kind) ?? 0) + 1);
  yard.out.set(kind, 9 + 12 * Math.random());
  gather(true);
}

/* ---------- moving about ---------- */

// One of the flowers under the tree in the middle, or nothing if there aren't any.
function flowerAt(n) {
  const grove = chosenGrove();
  const count = Math.min(6, Math.floor(grove.blooms));
  if (count < 1) return null;
  const [far, tall, , random] = gfx.bed.slice((n % count) * 4);
  const scale = zoom();
  const x = trunkOf(grove) + far * scale;
  const high = tall * scale + 3;
  return { x: x + (random - 0.5) * 0.5 * high, y: groundY(x) + 4 - high, isRight: far > 0 };
}

// Whoever likes flowers is around the top of the tree most of the time, and at a flower now and then.
function nearFlowers({ who, spot, px }, { scale, trunk }, t) {
  const { side } = spot;
  const high = clamp(chosenGrove().tall + 0.28, 0.62, 1.25) * scale;
  const middle = { x: trunk - side * 0.3 * scale, y: groundY(trunk) - high };

  if (who.kind == 'hummingbird') {
    // it stays in one place for a bit, and then it's at the next one before you know it
    const stay = 2.7;
    const place = (n) => {
      const flower = n % 3 == 2 && !still && flowerAt(Math.floor(n / 3));
      // the drawing is 112 wide, and the tip of its bill is 54 to the side of the middle and 12 up
      if (flower) {
        const { x, y, isRight } = flower;
        return { x: x + (isRight ? -54 : 54) * px, y: y + 12 * px, flip: isRight };
      }
      const random = luck(`${n}`);
      const [across, up] = [random() - 0.5, random() - 0.6];
      return { x: middle.x + across * 0.4 * scale, y: middle.y + up * 0.3 * scale, flip: side > 0 };
    };
    const [last, next] = [place(Math.floor(t / stay) - 1), place(Math.floor(t / stay))];
    const far = ease((t % stay) / 0.45);
    const x = lerp(last.x, next.x, far) + 1.5 * Math.sin(t * 2.9);
    return { x, y: lerp(last.y, next.y, far) + 2 * Math.sin(t * 2.1), flip: next.flip };
  }

  const x = middle.x - side * (13 * Math.sin(t * 0.9) + 16 * Math.sin(t * 0.37));
  const y = middle.y - 9 * Math.sin(t * 1.3) - 5 * Math.sin(t * 2.9);
  const flower = !still && flowerAt(Math.floor(t / 17) * 2 + 1);
  if (!flower) return { x, y };
  // nine seconds in the air, and then a rest on one of them
  const sat = ease(((t % 17) - 9) / 1.9) * ease((17 - (t % 17)) / 1.6);
  return { x: lerp(x, flower.x, sat), y: lerp(y, flower.y, sat), sat };
}

// A flying visitor's place on its round, and which way it's going.
function roundOf(guest, geo) {
  const { who, spot, wide, clock } = guest;
  const { width, words, narrow, person } = geo;
  const { side } = spot;
  const t = still ? 0.7 : clock;
  if (who.sits == 'flowers') return nearFlowers(guest, geo, t);

  if (who.sits == 'moon') {
    const [moonX, moonY, r] = view.sun;
    const half = 0.55 * wide;
    const far = r + half + 3 * Math.sin(t * 2.7) + 2.5 * Math.sin(t * 7.1);
    // clear of the words and the edge
    const [x, y] = [Math.max(moonX, r + 2 * half + 7), Math.max(moonY, words + r + 2 * half + 7)];
    const a = t * 0.9 + 0.25 * Math.sin(t * 1.7);
    return { x: x + far * Math.cos(a), y: y + far * Math.sin(a), turn: 10 };
  }

  // between the words and the lowest a bird can go without hitting anybody
  const tall = 0.5 * wide;
  const top = words + 10 + tall * 0.6;
  const floor = Math.max(top, Math.min(person.top - yard.hat - 16, yard.ceiling) - tall * 0.6);
  const middle = lerp(top, floor, 0.45);
  const high = Math.min((floor - top) / 2, 44);
  const across = narrow ? width * 0.16 : clamp(width * 0.1, 60, 130);
  const x = width * (narrow ? 0.5 - 0.2 * side : 0.5 + 0.31 * side);
  const most = Math.min(x, width - x) - wide / 2 - 6; // how far it can go without touching the edge
  if (who.moves == 'float')
    return {
      x: x + across * 0.6 * Math.sin(t * 0.21),
      y: middle + 5 * Math.sin(t * 0.8),
      turn: 5 * Math.sin(t * 0.6),
    };
  if (who.kind == 'bat') {
    // all over the place
    const far = Math.min(across, most / 1.2);
    const [dx, dy] = [
      0.22 * Math.sin(t * 2.3) + 0.12 * Math.sin(t * 4.1),
      5 * Math.sin(t * 5.2) + 4 * Math.sin(t * 3.4),
    ];
    return {
      x: x + far * (0.85 * Math.sin(t * 0.8) + dx),
      y: middle + high * 0.7 * Math.sin(t * 1.7) + dy,
    };
  }
  // a figure of eight, and the swift does it twice as fast
  const isSwift = who.kind == 'swift';
  const a = t * (isSwift ? 1 : 0.5);
  const far = Math.min(across * (isSwift ? 1.35 : 1), most);
  const [dx, dy] = [-far * Math.sin(a), 1.6 * high * Math.cos(2 * a)];
  const at = {
    x: x + far * Math.cos(a),
    y: middle + high * 0.8 * Math.sin(2 * a),
    trail: true,
    flip: dx > 0,
  };
  // the swift is drawn from above, with its head up, and the tern from the side
  const slope = isSwift ? Math.atan2(dx, -dy) : Math.atan2(dy, Math.abs(dx)) / 2.4;
  return { ...at, flip: !isSwift && dx > 0, turn: still || isSwift ? (slope * 180) / Math.PI : 0 };
}

// Where one of them belongs: the middle of its feet, or of all of it for the ones who never land.
function homeOf(guest, geo) {
  const { who, spot, clock, wide } = guest;
  if (!FLOATING.includes(who.sits)) {
    const { x, y } = spot.at(geo, wide);
    // it does 25 metres a day, and this is that
    const crept = who.kind == 'snail' ? Math.min(wide * 0.4, ((clock % 3600) * 25 * geo.scale) / 86400) : 0;
    return { x: x - crept, y, flip: !!spot.flip, on: GROUND.includes(spot) ? 'ground' : 'perch' };
  }
  const home = { ...roundOf(guest, geo), on: 'air' };
  if (guest.calm > 0) {
    // it stays more or less where it was while you're reading what it thinks
    const { x, y } = guest.anchor;
    const calm = ease(guest.calm);
    const [dx, dy] = still ? [0, 0] : [5 * Math.cos(clock * 2.2), 4 * Math.sin(clock * 2.2)];
    home.x = lerp(home.x, x + dx, calm);
    home.y = lerp(home.y, y + dy, calm);
    home.sat = 0;
  }
  return home;
}

// When they have to sit somewhere else they go there the way they'd come in, only from closer by.
function moveOver(guest, spot) {
  if (guest.spot == spot) return;
  guest.spot = spot;
  if (still || yard.shown < 1 || guest.trip < 1 || FLOATING.includes(guest.who.sits)) return;
  const { x, y } = guest;
  Object.assign(guest, { from: { x, y }, trip: 0, takes: 0, wait: 0, act: '' });
}

// Where it is right now, and how it holds itself.
function whereabouts(guest, geo, dt, isBusy) {
  const { who, button } = guest;
  const move = who.moves;
  if (guest.leaving) {
    if (!guest.start) {
      const { x, y, flip, size, trip, spot } = guest;
      guest.start = { x, y, flip, size, on: trip < 1 ? 'air' : homeOf(guest, geo).on };
      setOff(guest, guest.start, geo, true);
      if (trip >= 1 && SIGN.includes(spot)) yard.push -= 44;
      button.disabled = true;
    }
    guest.leaving = Math.min(1, guest.leaving + dt / guest.takes);
    return GO[move](guest, guest.start, geo, guest.leaving, dt);
  }
  const home = homeOf(guest, geo);
  if (guest.trip < 1) {
    if (!guest.takes) setOff(guest, home, geo, false);
    guest.wait -= dt;
    if (guest.wait <= 0) guest.trip = Math.min(1, guest.trip + dt / guest.takes);
    return COME[move](guest, home, geo, guest.trip, dt);
  }
  const pose = home.on == 'air' ? keepFlying(guest, home, dt, isBusy) : sitThere(guest, dt, isBusy);
  return { ...home, pose };
}

// Whether the mouse is on something. A finger leaves that behind wherever it last was, so it doesn't count.
const mouse = matchMedia('(hover: hover)');
const isOver = (one) => mouse.matches && one.matches(':hover');

function moveGuest(guest, geo, dt) {
  const { who, svg, button } = guest;
  const { unit } = geo;
  const floats = FLOATING.includes(who.sits);
  const isBusy = yard.talker == guest || isOver(button);
  guest.clock += dt;
  if (floats && isBusy && guest.trip >= 1) {
    const edge = guest.wide / 2 + 15;
    guest.anchor ??= { x: clamp(guest.x, edge, geo.width - edge), y: guest.y };
    guest.calm = Math.min(1, guest.calm + dt * 2);
  } else if (guest.calm > 0 && (guest.calm -= dt) <= 0) Object.assign(guest, { calm: 0, anchor: null });

  if (Math.abs(guest.unit / unit - 1) > 0.004 || !guest.unit) {
    const [, , w, h] = who.box.split(' ').map(Number);
    const wide = who.wide * unit;
    Object.assign(guest, { unit, wide, px: wide / w, tall: (wide * h) / w });
    svg.setAttribute('width', guest.wide.toFixed(1));
    svg.setAttribute('height', guest.tall.toFixed(1));
  }

  const wasOnTheWay = guest.trip < 1;
  const at = still ? homeOf(guest, geo) : whereabouts(guest, geo, dt, isBusy);
  if (still && guest.leaving) guest.leaving = 1;
  if (!still) {
    const { pose } = at;
    dress(guest, pose);
    at.y -= (pose.lift ?? 0) * guest.px;
    if (pose.flip) at.flip = !at.flip;
    // how fast it's going, unless the whole page has just changed size
    const [dx, dy] = [at.x - guest.x, at.y - guest.y];
    const isJump = !guest.face || Math.hypot(dx, dy) > 0.3 * geo.width;
    guest.vx = isJump ? 0 : towards(guest.vx, dx / Math.max(dt, 1e-3), 10, dt);
    guest.vy = isJump ? 0 : towards(guest.vy, dy / Math.max(dt, 1e-3), 10, dt);
    guest.course ??= at.turn ?? 0;
    if (who.flight?.heads) at.turn = courseOf(guest, dt);
    // up in the air it looks where it's going, if you can see that from the side
    const { blur, spread } = who.wings ?? { spread: true };
    if (at.on == 'air' && !blur && Math.abs(guest.vx) > 14) at.flip = guest.vx > 0 && !spread;
  }
  const { x, y, turn = 0, size = 1, show = 1 } = at;
  const face = at.flip ? -1 : 1;
  guest.face =
    still || !guest.face || Math.abs(face - guest.face) < 0.03 ? face : towards(guest.face, face, 13, dt);

  if (at.trail && !still && yard.shown >= 1) {
    // a dot every nine pixels
    const spot = { x, y: y - (floats ? 0 : guest.tall * 0.4) };
    const last = (guest.dot ??= spot);
    const far = Math.hypot(spot.x - last.x, spot.y - last.y);
    for (let d = 9; d <= far && far < 300; d += 9) {
      guest.dot = { x: lerp(last.x, spot.x, d / far), y: lerp(last.y, spot.y, d / far) };
      yard.dots.push({ ...guest.dot, left: 1 });
    }
    if (far >= 300) guest.dot = null; // the page has just changed size
  } else guest.dot = null;

  Object.assign(guest, { x, y, size, flip: at.flip });
  const top = y - guest.tall * (floats ? 0.5 : 1);
  button.style.transform = `translate(${(x - guest.wide / 2).toFixed(1)}px,${top.toFixed(1)}px)`;
  button.style.opacity = show;
  svg.style.transform = `scale(${(guest.face * size).toFixed(3)},${size.toFixed(3)}) rotate(${turn.toFixed(1)}deg)`;

  if (!wasOnTheWay || guest.trip < 1) return;
  Object.assign(guest, { since: 0, from: null });
  if (SIGN.includes(guest.spot) && !still) yard.push += 62; // the sign gives a little
  // whoever has just got here for the first time says so, unless you were first
  if (guest.isNew) {
    guest.isNew = false;
    fillCompany();
    if (!guest.remarks) think(guest);
  }
}

function tickVisitors(dt) {
  const { groves, look, rewind } = thicket;
  const grove = chosenGrove();

  // a new day or night, or the first look at this one
  const slot = groves.length ? slotOf(rightNow()) : '';
  if (slot != yard.slot) {
    yard.slot = slot;
    if (daysAway() >= LONG_GONE) countDays(); // the page can stay open all the while
    if (slot && !nextOne()) keepBook().catch(quietly); // or else that waits until they're here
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
  const isBusy = yard.talker || shaking.told || document.querySelector('dialog[open]') || thicket.pour > 0;
  if (yard.shown >= 1 && !isBusy) {
    if (yard.news) {
      const { hops, ...words } = yard.news;
      yard.news = null;
      if (hops && !still) yard.here.forEach((guest, i) => (guest.hops = hops + 0.3 * i));
      const one =
        yard.here.find(({ leaving, who }) => !leaving && !FLOATING.includes(who.sits)) ?? yard.here[0];
      if (one) think(one, words);
    } else if ((yard.wait -= dt) <= 0) {
      const next = nextOne();
      if (next) bringIn(next);
      yard.wait = next ? 12 + 8 * Math.random() : 1;
    } else if ((yard.air -= dt) <= 0) {
      yard.air = 2;
      airTheWeather();
    }
    goForTurns(dt);
  }

  const geo = lookAround();
  const onHead = yard.here.find(({ spot, trip, leaving }) => HEAD.includes(spot) && trip > 0.6 && !leaving);
  const hat = onHead ? onHead.tall - 3 : 0;
  yard.hat = still ? hat : towards(yard.hat, hat, 7, dt);
  const onLand = yard.talker && !FLOATING.includes(yard.talker.who.sits);
  yard.ceiling = towards(yard.ceiling, onLand ? yard.top - 8 : view.ground, 6, dt);
  for (const guest of yard.here) moveGuest(guest, geo, dt);
  for (const { button } of yard.here.filter(({ leaving }) => leaving >= 1)) button.remove();
  yard.here = yard.here.filter(({ leaving }) => leaving < 1);
  for (const dot of yard.dots) dot.left -= dt / 2.4;
  yard.dots = yard.dots.filter(({ left }) => left > 0);
  // the sign is on a springy stick
  yard.push = (yard.push - 260 * yard.dip * dt) * Math.exp(-dt * 9);
  yard.dip += yard.push * dt;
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
  const { bits } = shaking;
  if (!dots.length && !bits.length && !dotted) return;
  paint(); // wipes it clean
  dotted = dots.length + bits.length > 0;
  drawBits();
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
    let text = 'You know some of us\ndo that for free.';
    if (thicket.tab.length > 1) text = 'Another one?\nWe’ll need a bigger thicket.';
    if (thicket.trip.oneWay && !yard.hurt) {
      text = 'One way?\nWas it something we said?';
      yard.hurt = true; // it's only funny once
    }
    yard.news = { text, link: 'Plant more', go: openMore };
  }
}

// They all have something to say about the weather, but only once.
function onTheWeather(guest) {
  const sky = smallTalk();
  const { kind, weather: lines } = guest.who;
  const about = sky == 'storm' && !lines.storm ? 'rain' : sky;
  if (!lines[about] || yard.aired.has(`${kind} ${about}`)) return null;
  yard.aired.add(`${kind} ${about}`);
  return { text: lines[about] };
}

// When it has just started, one of them brings it up.
function airTheWeather() {
  const sky = smallTalk();
  const { shower } = night;
  if (shower && state.dark && weather.now.cloud < 0.5 && !yard.aired.has(shower.name)) {
    const one = yard.here.find(({ trip, leaving, isNew }) => trip >= 1 && !leaving && !isNew);
    if (!one) return;
    yard.aired.add(shower.name);
    think(one, { text: `It’s the ${shower.name}.\nLook up.` });
    return;
  }
  if (!sky || yard.aired.has(sky)) return;
  for (const guest of shuffled(yard.here, `${sky} ${yard.slot}`)) {
    const words = guest.trip >= 1 && !guest.leaving && !guest.isNew && onTheWeather(guest);
    if (!words) continue;
    yard.aired.add(sky);
    think(guest, words);
    return;
  }
}

// They say one thing when they turn up and another if you tap them after that, or if they've been before.
// If the trees aren't up to it yet, the second one is about those.
function remark(guest) {
  const { says, nudge } = guest.who;
  const fresh = guest.remarks && onTheWeather(guest);
  if (fresh) return fresh;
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
  untell();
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
  const { sign, person } = lookAround();
  const inTheWay = [
    [sign.left - 6, sign.left + sign.wide + 6],
    [person.x - 0.25 * person.size, person.x + 0.25 * person.size],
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
  closeYard();
  countDays();
  Object.assign(yard, { wait: 5 + 7 * Math.random(), stir: 25 + 25 * Math.random(), air: 15 });
  yard.aired.clear();
}

const daysAway = () => {
  const { seen } = thicket.book;
  return seen ? Math.round((Date.parse(localDay()) - Date.parse(seen)) / DAY) : 0;
};
function countDays() {
  yard.away = daysAway();
  yard.extra = yard.away >= 2 * LONG_GONE ? 2 : yard.away >= LONG_GONE ? 1 : 0;
}

function closeYard() {
  hush();
  yard.here.forEach(({ button }) => button.remove());
  yard.out.clear();
  yard.turns.clear();
  Object.assign(yard, { slot: '', here: [], full: [], begun: false, shown: 0, news: null, dots: [] });
  Object.assign(yard, { hat: 0, dip: 0, push: 0, ceiling: view.ground });
}

/* ---------- the list of arrivals ---------- */

// The line under the title, which is the way in.
function fillCompany() {
  const count = met().length;
  const finds = countFinds();
  $('company').hidden = !count && !finds;
  $('guests').hidden = !count;
  write('guests', plural(count, 'arrival'));
  $('finds').hidden = !finds;
  write('finds', finds ? plural(finds, 'find') : '');
  write('and', count && finds ? ' and ' : '');
  fitWords();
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

// Roughly when to expect somebody new, if anybody would come for what's here now.
function forecast(strangers) {
  const isNocturnal = ({ likes }) => likes == 'dark';
  const willCome = strangers.filter((who) => isNocturnal(who) || (who.likes != 'quiet' && isTempted(who)));
  if (!thicket.groves.length || !willCome.length) return '';
  let due = Math.max(dueAt(), rightNow());
  const needsDark = willCome.every(isNocturnal) && !isNight(due);
  if (needsDark) due = nextDark(due);
  const wait = due - rightNow();
  const midnight = new Date(rightNow()).setHours(24, 0, 0, 0);
  let when = wait < 7 * DAY ? 'in a couple of days' : 'once the nights are back';
  if (due < midnight + DAY) when = 'tomorrow';
  if (due < midnight) when = new Date(due).getHours() < 18 ? 'later today' : 'this evening';
  if (due < midnight && needsDark) when = 'once it’s dark';
  if (wait < HOUR) when = wait < HOUR / 10 ? 'any minute now' : 'within the hour';
  return `Somebody new should turn up ${when}.`;
}

// The line under the menu: that, or a tip if what's out won't bring anybody.
function menuNews(isFresh) {
  const { guests, menu } = thicket.book;
  if (nextOne() || yard.here.some(({ isNew }) => isNew)) return 'Somebody’s on their way.';
  const strangers = VISITORS.filter(({ kind }) => !guests[kind]);
  if (!strangers.length) return '';
  const hasFans = strangers.some(({ likes }) => likes == menu);
  const everybody = `Everybody who ${menu == 'nothing' ? 'comes for nothing' : `likes ${menu}`} has been.`;
  if (!hasFans && menuTip()) return `${everybody} Try something else.`;
  const when = forecast(strangers);
  if (isFresh) return `Word will get round. ${when}`.trim();
  return when || (hasFans ? '' : everybody);
}

function fillArrivals(isFresh = false) {
  const { menu } = thicket.book;
  const been = met();
  const strangers = VISITORS.filter((one) => !been.includes(one));
  const none = 'Nobody yet. Word has to get round first.';
  const some = `${been.length} of ${VISITORS.length} so far, and not one litre of fuel.`;
  const all = `All ${VISITORS.length} of them, and not one litre of fuel.`;
  write('met', !been.length ? none : strangers.length ? some : all);

  $('menu').value = menu;
  fitMenu($('menu'));
  write('menu-news', menuNews(isFresh));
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
    const saving = keepBook(value);
    yard.wait = Math.max(yard.wait, 6 + 6 * Math.random()); // it isn't a drive-through
    fillArrivals(true);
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
