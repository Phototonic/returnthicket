'use strict';

// The other view: the trees you've really planted, as big as they should be by now, and what's on your
// tab. cards.js has the cards you do things on.

const chosenGrove = () => thicket.groves[thicket.chosen];

/* ---------- time ---------- */

const YEAR_LONG = 365.25 * DAY;
const rightNow = () => Date.now() + thicket.ahead; // by the server's clock
const yearsSince = (then) => Math.max(0, rightNow() - then) / YEAR_LONG;
const workNow = () => workDone(rightNow(), thicket.months); // a year, but with the hours real trees keep

// How long they've been there says how big they look, and how much they've worked what they've soaked up.
function ageTrees() {
  for (const grove of thicket.groves) {
    grove.age = yearsSince(grove.planted);
    grove.worked = yearsWorked(grove.planted, rightNow(), thicket.months);
  }
}

// How grown a real tree looks, 0 to 1. The equations are for proper trees and make a seedling too tall,
// so for its first few years it's drawn smaller than they say.
const looksLike = (tree, age) => lived(tree, age) * (1 - 0.72 * Math.exp(-age / 3));

/* ---------- taking in what's there ---------- */

// The same drawing always grows into the same tree, so it only has to be worked out once.
const nursery = new Map();
function treeFrom(drawing) {
  const key = JSON.stringify(drawing);
  if (!nursery.has(key)) {
    const usable = isDrawing(drawing?.strokes) && isNear(drawing.floor);
    const { strokes, floor } = usable ? drawing : { strokes: DOODLES[0], floor: 0 };
    const grow = (strokes, floor) => growShape(strokes, () => floor, clothes.palm);
    nursery.set(key, loadTree(grow(strokes, floor) ?? grow(DOODLES[0], 0)));
  }
  return nursery.get(key);
}

// Takes an answer from store.js. Trees that were here already carry on where they were.
function fillThicket({ now, groves, tab, removed, book }) {
  thicket.ahead = now - Date.now();
  const before = new Map(thicket.groves.map((grove) => [grove.id, grove]));
  const inTheMiddle = chosenGrove()?.id;
  thicket.groves = groves.map((kept) => {
    const fresh = { tree: treeFrom(kept.drawing), risen: 0, blooms: 0, growth: 0, half: 0, tall: 0, x: 0 };
    return Object.assign(before.get(kept.id) ?? fresh, kept);
  });
  Object.assign(thicket, { tab, removed, book: { ...newBook(), ...book } });
  const waiting = [basket.id, keptBasket()?.id];
  if ([...groves, ...removed].some(({ id }) => waiting.includes(id))) dropBasket(); // they got here
  for (const kind of yard.unsaved) thicket.book.guests[kind] ??= now;
  addUnsentFinds();
  keepOnlyRoutes(tab, removed);
  const same = thicket.groves.findIndex(({ id }) => id == inTheMiddle);
  thicket.chosen = same < 0 ? clamp(thicket.chosen, 0, lastGrove()) : same;
  thicket.at = clamp(thicket.at, 0, lastGrove());
  countUp();
  thicket.filled = true;
  if (!thicket.open) return;
  arrangeThicket();
  if (thicket.waiting) {
    stopWaiting();
    return;
  }
  fillControls();
  gather();
  fillCompany();
}

const lastGrove = () => Math.max(0, thicket.groves.length - 1);
const allTrees = () => thicket.groves.reduce((sum, { trees }) => sum + trees, 0);
const owed = () => thicket.tab.reduce((sum, { kg }) => sum + kg, 0);

// Works out when the tab will be paid off, which only changes when the trees or the tab do.
function countUp() {
  const { groves } = thicket;
  ageTrees();
  thicket.payday = workNow() + yearsToSoak(groves, owed());
  thicket.leeway = leeway(groves, owed());
}

/* ---------- where everything stands ---------- */

const CLOSEST = 3.2; // metres between the ground and the words, when the trees are tiny
const FURTHEST = 16.3; // the same as in the other view

const zoom = () => (view.scale * FURTHEST) / thicket.metres;

// One tree of every grove stands at the front. The rest go on the hills, in the same places as the extra
// trees in the other view. New ones go at the end, so the ones already there stay put.
function arrangeThicket() {
  const { groves } = thicket;
  const side = groves.length > 4 ? 2048 : 1024;
  if (thicket.sheet?.side != side) {
    if (thicket.sheet) dropSheet(thicket.sheet);
    thicket.sheet = makeSheet(side, 6);
    for (const grove of groves) grove.square = null;
  }
  const across = Math.max(1, Math.ceil(Math.sqrt(groves.length)));
  const room = Math.floor(side / across);
  groves.forEach((grove, i) => {
    const square = [(i % across) * room, Math.floor(i / across) * room, room];
    if (`${square}` != `${grove.square}`) Object.assign(grove, { square, picture: null, key: '' });
  });

  const extras = groves.map(({ trees }) => trees - 1);
  const all = extras.reduce((a, b) => a + b, 0);
  const share = Math.min(1, view.spots.length / all); // a very big thicket is thinned out evenly
  const owners = extras.flatMap((count, i) => Array(Math.round(count * share)).fill(i));
  if (thicket.copies) Object.values(thicket.copies).forEach(drop);
  thicket.copies = arrange(view.spots.slice(0, owners.length), (number) => owners[number]);
  thicket.many = Math.min(owners.length, view.spots.length);
}

// How big a tree looks at that age: how tall it is, and half its width, both in metres.
function measureTree(tree, growth) {
  const { box, spare } = boxAround(tree, growth);
  return { tall: box[3] - spare, half: (box[1] - box[0]) / 2 - spare };
}

// Trees at the front need more room as they grow.
function spaceOut() {
  let x = 0;
  thicket.groves.forEach((grove, i, { [i - 1]: last }) => {
    if (last) x += Math.max(2.3, (last.half + grove.half) * 0.92 + 0.8);
    grove.x = x;
  });
}

// Something about the trees at the front, partway from one to the next. "at" can go a bit past the ends.
function between(at, what) {
  const { groves } = thicket;
  if (groves.length < 2) return groves[0]?.[what] ?? 0;
  const i = clamp(Math.floor(at), 0, groves.length - 2);
  return lerp(groves[i][what], groves[i + 1][what], at - i);
}

const trunkOf = (grove) => view.width / 2 + (grove.x - between(thicket.at, 'x')) * zoom();

/* ---------- coming and going ---------- */

// The browser's back button doesn't care whether there's a card open, and a card belongs to one of the views.
const closeCards = () => document.querySelectorAll('dialog[open]').forEach((card) => card.close());

// Why it takes longer in here than the drawing page said it would.
const ODDS = 'Nearly half of planted trees die young, so each one counts for just over half.';

// After planting, it starts with the trees fully grown like the one you just drew, and runs the years
// back to today. Otherwise they come up out of the ground. If the server hasn't said yet what's there, it's
// only a hill until it does.
function enterThicket(planted) {
  if (state.hand) {
    const { strokes } = state.hand;
    state.hand = null;
    grow(strokes, true);
  }
  if (state.mode == 'grow') skip();
  dropTree(state.old);
  Object.assign(state, { old: null, risen: 1, growth: 1 });

  const { groves, filled } = thicket;
  const { scale } = view;
  const back = planted && !still;
  Object.assign(thicket, {
    open: true,
    waiting: !filled,
    goal: 0,
    look: 0,
    rewind: null,
    at: thicket.chosen,
  });
  const note = planted && owed() ? { text: ODDS, left: 6.5 } : null;
  Object.assign(thicket, { tagged: 0, note, flown: null });
  closeCards();
  document.body.classList.add('thicket');
  document.body.classList.toggle('waiting', !filled);
  thicket.season = state.heading % 4;
  goToSeason(seasonAt(rightNow()), !back);
  tellThicket();
  measure(); // the words are shorter here, so everything moves a little
  if (back) {
    const from = chosenGrove().tree.years;
    Object.assign(thicket, { rewind: { from, time: -0.18 }, look: from, shown: thicket.many });
    thicket.metres = (FURTHEST * view.scale) / scale; // carry on from where the other view was
    appear('h1, #small, #big, #sub, #ahead, #left, #right');
  } else Object.assign(thicket, { shown: still ? thicket.many : 0, metres: 0 });
  for (const grove of groves) Object.assign(grove, { risen: back ? 1 : 0, blooms: 0 });
  openYard();
  fillControls();
  tickThicket(0);
  setAddress('#thicket');
  if (filled) readOut();
}

// Now it's known what's there, so the trees come up and the rest of the words arrive.
function stopWaiting() {
  Object.assign(thicket, { waiting: false, metres: 0 }); // 0 is straight to where you have to stand
  document.body.classList.remove('waiting');
  openYard(); // the animals need to know how long you've been away
  fillControls();
  tellThicket();
  fillCompany();
  tickThicket(0);
  appear('#you');
  appear('#small', 0, 6);
  appear('#big, #sub, #ahead', 0.2, 6);
  appear('#along, #right', 0.4);
  readOut();
}

// Your thicket has its own address, so the back button works.
function setAddress(hash) {
  if (location.hash == hash) return;
  try {
    history.pushState(null, '', hash || location.pathname + location.search);
  } catch {
    location.hash = hash; // not every page is allowed to do that
  }
}

function leaveThicket() {
  if (!thicket.open) return;
  telly.off();
  digOut(true);
  Object.assign(thicket, { open: false, waiting: false, held: null });
  closeCards();
  document.body.classList.remove('thicket', 'waiting');
  $('you').classList.remove('pour', 'pace');
  growOld(0);
  ink.style.cursor = '';
  closeYard();
  clearPile();
  goToSeason(thicket.season, true);
  setAddress('');
  state.extra = 0; // the extra trees come up again
  measure();
  write('amount', amount());
  setMode(state.mode);
  regrow();
}

addEventListener('hashchange', () => {
  if (STREAM) return;
  const wanted = location.hash == '#thicket';
  if (wanted && !thicket.open) visitThicket();
  if (!wanted && thicket.open) fade(leaveThicket);
});

/* ---------- putting it into words ---------- */

// A weight that's still going up, with enough decimals to see it move.
function ticking(kg, perSecond) {
  const [unit, name] = kg < 1e-3 ? [1e-6, 'milligrams'] : kg < 1 ? [1e-3, 'grams'] : [1, 'kg'];
  const places = clamp(Math.ceil(-Math.log10(perSecond / unit)), 0, 7);
  const look = { minimumFractionDigits: places, maximumFractionDigits: places };
  return `${(kg / unit).toLocaleString('en-GB', look)} ${name}`;
}

const heft = (kg) => {
  if (kg < 1e-3) return plural(kg * 1e6, 'milligram');
  if (kg < 1) return plural(kg * 1e3, 'gram');
  return kg < 10 ? `${say(kg)} kg` : weight(kg);
};

// How far a car gets on it.
const road = (kg) => {
  const metres = (kg / 1659.1) * 1e7;
  if (metres < 0.001) return 'less than a millimetre';
  if (metres < 0.01) return `${Math.round(metres * 1000)} mm`;
  if (metres < 1) return `${Math.round(metres * 100)} cm`;
  return metres < 1000 ? plural(metres, 'metre') : `${say(metres / 1000)} km`;
};

const dateOf = (time) => {
  const day = (t) => new Date(t).toDateString();
  if (day(time) == day(rightNow())) return 'today';
  const long = { day: 'numeric', month: 'long', year: 'numeric' };
  return `on ${new Date(time).toLocaleDateString('en-GB', long)}`;
};

const them = (grove) => (grove.trees == 1 ? 'it' : 'them');

const monthName = (month) => new Date(2027, month).toLocaleDateString('en-GB', { month: 'long' });

// What they're up to right now. It goes with the number, which can be going up, down or nowhere.
function doing() {
  const { groves, months, waiting } = thicket;
  if (!groves.length && !waiting) return 'today';
  const up = wakesIn(rightNow(), months);
  if (up != null) return `asleep till ${monthName(up)}`;
  if (pace(rightNow(), months) <= 0) return 'breathing out';
  if (!state.dark) return 'hard at work';
  // the hours are those of a real forest, so they don't quite match when the sun is up where you are
  return new Date(rightNow()).getHours() < 12 ? 'waking up' : 'calling it a day';
}

// Trees that have only just been planted, or that went in at night, haven't done a thing yet.
function whenTheyStart() {
  const { months } = thicket;
  const one = allTrees() == 1;
  const them = one ? 'it' : 'them';
  const up = wakesIn(rightNow(), months);
  if (up != null) return `It’s winter. Give ${them} till ${monthName(up)}.`;
  if (pace(rightNow(), months) > 0) return `Give ${them} a second.`;
  return `${one ? 'It starts' : 'They start'} in the morning.`;
}

// How the tab is doing at the moment on the screen, given what's been soaked up by then.
function tabLine(kg) {
  const all = owed();
  if (thicket.payday == Infinity) {
    const short = treesShort(thicket.groves, all, chosenGrove().tree);
    return `You’re ${plural(short, 'tree')} short of paying it off.`;
  }
  if (kg >= all) return kg - all < 1 ? 'Paid off.' : `Paid off, with ${heft(kg - all)} to spare.`;
  const years = Math.round(thicket.leeway);
  const orSo = years ? plural(years, 'year') : 'a few months';
  return `Paid off in ${Math.floor(thicket.payday)}, give or take ${orSo}.`;
}

// The big line and the two small ones under it.
function thicketWords() {
  const { groves, look, note } = thicket;
  const all = owed();
  if (!groves.length) {
    const or = thicket.removed.some(({ trees }) => trees) ? ', or put back the ones you took out' : '';
    return [all ? `${heft(all)} to go` : 'An empty hill', `Plant some trees${or}.`];
  }
  const kg = soakedUp(groves, look);
  if (kg < 1e-8) return ['Nothing yet', note?.text ?? `${whenTheyStart()}\n${all ? tabLine(kg) : ''}`.trim()];
  const later = look >= 0.5;
  const big = later ? heft(kg) : ticking(kg, soakedUp(groves, 1 / YEAR_LONG + look) * 1000 - kg * 1000);
  if (note) return [big, note.text];
  if (all) {
    const trip = journey(kg);
    const where = trip ? whereNow(trip) : '';
    // it has to fit on one line of a phone
    const fits = (text) => `${text} ${where}`.length < (view.width - 62) / 7;
    const first = [`of ${heft(all)} soaked up.`, `of ${heft(all)}.`].find(fits) ?? '';
    return [big, `${first}\n${tabLine(kg)}`, where];
  }
  const when = later ? `by then` : 'so far';
  return [big, `of CO₂ soaked up ${when}, give or take.\nEnough to drive ${road(kg)}.`];
}

function tellThicket() {
  const { groves, look, waiting } = thicket;
  const later = look >= 0.5;
  write('when', later ? `Your thicket in ${Math.floor(today() + look)}` : `Your thicket, ${doing()}`);
  if (waiting) {
    write('amount', 'Nearly there'); // style.css only shows it if this takes more than a second
    return;
  }
  const trees = allTrees();
  const planted = groves.length ? dateOf(groves[0].planted) : '';
  const first = groves.length > 1 ? 'the first planted' : 'planted';
  write('amount', trees ? `${plural(trees, 'tree')}, ${first} ${planted}` : 'Plenty of room');
  const [big, sub, where] = thicketWords();
  write('big', big);
  writeSub(sub, where);
  if (chart.open) fillChart();
  $('big').style.setProperty('--fit', Math.min(1, 17 / big.length));
}

const readOut = () => {
  const words = ['when', 'amount', 'big', 'sub'].map((id) => $(id).textContent);
  $('live').textContent = words.join('. ').replaceAll('\n', ' ');
};

// Says something for a few seconds where the small lines are.
function mention(text) {
  thicket.note = { text, left: 3.6 };
  $('live').textContent = text;
}

/* ---------- the controls ---------- */

const years = $('years');

function fillYears() {
  const { goal } = thicket;
  years.style.setProperty('--share', `${(years.value / years.max) * 100}%`);
  const label = goal >= +years.max ? 'All fully grown' : `In ${plural(goal, 'year')}`;
  write('later', goal ? label : 'Look ahead');
  years.setAttribute('aria-valuetext', goal ? `${label}, ${Math.floor(today() + goal)}` : 'Today');
}

// Everything that changes when there are other trees, or another one is in the middle.
function fillControls() {
  if (!thicket.open) return; // the drawing page has the tag back
  const { groves, chosen } = thicket;
  const grove = chosenGrove();
  write('fly', thicket.tab.length ? 'Flights' : 'Add a flight');
  const longest = Math.max(30, ...groves.map(({ tree, age }) => Math.ceil(tree.years - 1 - age)));
  years.max = longest;
  thicket.goal = Math.min(thicket.goal, longest);
  if (!thicket.rewind) years.value = thicket.goal;
  fillYears();

  // the flag marks the year it's all paid off
  const wait = thicket.payday - workNow();
  const flag = $('flag');
  flag.classList.toggle('off', !(groves.length && wait > 0.5 && wait <= longest));
  if (wait <= longest) flag.style.setProperty('--at', wait / longest);

  $('ahead').classList.toggle('off', !groves.length);
  $('along').classList.toggle('off', groves.length < 2);
  $('older').disabled = chosen < 1;
  $('newer').disabled = chosen >= groves.length - 1;
  $('tag').classList.toggle('off', !grove);
  $('more').textContent = grove ? 'Plant more' : 'Plant some';
  if (!grove) {
    canvas.setAttribute('aria-label', 'An empty hill');
    return;
  }
  $('tag').classList.add('stuck');
  const [name, note] = $('tag').children;
  name.textContent = grove.name || (grove.trees == 1 ? 'Name me' : 'Name us');
  // the hills are full of all the others, so it says how many of those there are too
  const all = plural(allTrees(), 'tree');
  note.textContent = groves.length > 1 ? `${digits(grove.trees)} of ${all}` : all;
  const room = $('tag').offsetWidth - 18;
  for (const words of [name, note]) {
    words.style.setProperty('--fit', 1);
    words.style.setProperty('--fit', Math.min(1, room / words.offsetWidth)); // long ones get smaller letters
  }
  canvas.setAttribute(
    'aria-label',
    `Your thicket on a hill. In the middle, ${plural(grove.trees, 'tree')} ${grove.name ? `called ${grove.name}` : 'without a name'}, planted ${dateOf(grove.planted)}.`,
  );
}

years.addEventListener('input', () => {
  Object.assign(thicket, { goal: +years.value, rewind: null });
  if (still) thicket.look = thicket.goal;
  fillYears();
});
years.addEventListener('change', () => {
  thicket.look = thicket.goal; // so that it reads out where it's going
  tellThicket();
  readOut();
});

function goAlong(to) {
  thicket.chosen = clamp(to, 0, lastGrove());
  if (still) slide(thicket.chosen);
  thicket.tagged = 0;
  fillControls();
}
$('older').onclick = () => goAlong(thicket.chosen - 1);
$('newer').onclick = () => goAlong(thicket.chosen + 1);

/* ---------- water ---------- */

// what they wonder when it's raining, and so on, and what they say afterwards
const WET = { ask: (it) => `Water ${it} anyway?`, done: 'Watered, in the rain. Thorough.' };
const WATERING = {
  rain: WET,
  storm: WET,
  snow: { ask: (it) => `Water ${it}? In this?`, done: 'Watered. That’ll be ice by tonight.' },
  heat: { ask: (it) => `Phew. Water ${it}?`, done: 'Watered, and not a minute too soon.' },
};

// The date where you are, like 2027-01-31.
const localDay = () => {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => `${n}`.padStart(2, '0')).join('-');
};
const isThirsty = (grove) => grove.watered < localDay();

async function water() {
  const grove = chosenGrove();
  if (!grove || !isThirsty(grove)) return;
  const { waterings, watered } = grove;
  const sky = smallTalk();
  Object.assign(grove, { waterings: waterings + 1, watered: localDay() }); // don't wait for the answer
  thicket.pour = 2;
  try {
    fillThicket(await store.care(thicket.email, grove.id, { water: localDay() }));
    const likes = `Watered. ${grove.trees == 1 ? 'It likes' : 'They like'} you now.`;
    const { done } = WATERING[sky] ?? {};
    if (!waterings) mention(`${done ?? likes} Here’s a flower.`);
    else if (done) mention(done);
  } catch (error) {
    if (!(error instanceof Trouble)) throw error;
    Object.assign(grove, { waterings, watered });
    mention(error.message);
  }
}
$('water').onclick = water;

/* ---------- pulling the trees along ---------- */

// Which tree at the front is under the pointer, if any.
function treeAt(e) {
  const r = stage.getBoundingClientRect();
  const x = e.clientX - r.left;
  const up = (view.ground + view.dip - (e.clientY - r.top)) / zoom();
  const near = (grove) => Math.abs(x - trunkOf(grove)) / zoom() < Math.max(grove.half, 0.35);
  return thicket.groves.findIndex(
    (grove) => near(grove) && up > -0.4 && up < Math.max(grove.tall, 0.6) + 0.4,
  );
}

// app.js hands over what happens on the drawing layer while the thicket is open.
const pull = {
  down(e) {
    if (thicket.held || e.button) return;
    ink.setPointerCapture(e.pointerId);
    thicket.held = { id: e.pointerId, x: e.clientX, from: thicket.at, moved: false };
    startWave(e);
  },
  move(e) {
    const { held, groves } = thicket;
    if (!held) {
      ink.style.cursor = overSun(e) || treeAt(e) >= 0 || pickUp(e) ? 'pointer' : '';
      return;
    }
    if (e.pointerId != held.id) return;
    const by = e.clientX - held.x;
    if (Math.abs(by) > 7) held.moved = true;
    if (keepWaving(e)) {
      slide(towards(thicket.at, held.from, 20, 1 / 60));
      return;
    }
    if (!held.moved || groves.length < 2) return;
    const i = clamp(Math.floor(held.from), 0, groves.length - 2);
    const step = (groves[i + 1].x - groves[i].x) * zoom();
    slide(clamp(held.from - by / step, -0.3, groves.length - 0.7));
    ink.style.cursor = 'grabbing';
  },
  up(e) {
    const { held } = thicket;
    if (!held || e.pointerId != held.id) return;
    thicket.held = null;
    ink.style.cursor = '';
    if (shaking.wave?.did) {
      goAlong(Math.round(held.from));
      return;
    }
    if (held.moved) {
      // a short flick is enough to get to the next one
      const by = thicket.at - held.from;
      goAlong(Math.abs(by) > 0.12 ? Math.round(thicket.at + Math.sign(by) * 0.38) : Math.round(held.from));
      return;
    }
    if (e.type != 'pointerup') return;
    const thing = pickUp(e);
    if (thing) {
      announce(thing);
      return;
    }
    const tapped = treeAt(e);
    if (tapped == thicket.chosen) shake();
    else if (tapped >= 0) goAlong(tapped);
    else if (overSun(e)) nextSeason();
  },
};

// Moves along the row, and the grass with it.
function slide(at) {
  thicket.shift -= ((between(at, 'x') - between(thicket.at, 'x')) * zoom()) / view.width;
  thicket.at = at;
}

/* ---------- time passes ---------- */

function tickThicket(dt) {
  const { groves, rewind, note } = thicket;

  if (thicket.flown != null && !tabCard.open) thicket.flown += dt;
  if (rewind) {
    rewind.time += dt / 4.2;
    const left = 1 - ease(rewind.time);
    thicket.look = rewind.from * left * left; // the young years go by more slowly
    if (rewind.time >= 1) Object.assign(thicket, { rewind: null, look: 0 });
    years.value = thicket.look;
    years.style.setProperty('--share', `${Math.min(1, thicket.look / years.max) * 100}%`);
  } else {
    thicket.look = towards(thicket.look, thicket.goal, 7, dt);
    if (Math.abs(thicket.look - thicket.goal) < 0.02) thicket.look = thicket.goal;
  }
  thicket.shown = towards(thicket.shown, thicket.many, 4.5, dt);
  if (note && (note.left -= dt) <= 0) thicket.note = null;

  ageTrees();
  for (const grove of groves) {
    grove.risen = still ? 1 : Math.min(1, grove.risen + dt / 1.5);
    const full = looksLike(grove.tree, grove.age + thicket.look);
    if (!(Math.abs(full - grove.full) < full * 1e-3)) {
      Object.assign(grove, { full }, measureTree(grove.tree, full));
    }
    grove.growth = grove.full * Math.max(1e-4, ease(grove.risen));
    const wanted = grove.risen < 1 ? 0 : Math.min(grove.waterings, MOST_FLOWERS);
    grove.blooms = still ? wanted : Math.min(wanted, grove.blooms + dt * Math.max(1.6, wanted / 2));
  }
  spaceOut();

  // the taller the tree in the middle, the further back you stand
  const tall = between(clamp(thicket.at, 0, lastGrove()), 'tall');
  const metres = clamp(tall * 1.22, CLOSEST, FURTHEST);
  thicket.metres = thicket.metres && !still ? towards(thicket.metres, metres, 5, dt) : metres;

  if (!thicket.held?.moved) {
    const at = towards(thicket.at, thicket.chosen, 5, dt);
    slide(Math.abs(at - thicket.chosen) < 0.002 ? thicket.chosen : at);
  }

  if (thicket.pour > 0) thicket.pour -= dt;
  const arrived = Math.abs(thicket.at - thicket.chosen) < 0.04 && !rewind;
  thicket.settled = arrived && Math.abs(thicket.metres / metres - 1) < 0.02;
  placeThicket(dt, arrived);
  tickVisitors(dt);
  tickShaking(dt);
  tellThicket();

  const crowded = tall * zoom() > view.ground - view.words - 4;
  state.mist = towards(state.mist, crowded ? 1 : 0, 5, dt);
}

// The person, their thought and the tag aren't part of the picture, so they have to be moved with it.
function placeThicket(dt, arrived) {
  const grove = chosenGrove();
  const scale = zoom();
  const size = peopleScale();
  const middle = view.width / 2;
  const half = between(thicket.at, 'half');
  tickFamily();

  // the other one needs some room as well when there are two of them, and so does the swing
  const swing = family.shows * (family.out + 1.1 * size);
  const gap = Math.max(
    clamp(half * 0.84, 0.86, 4.6) * scale,
    swing + family.comes * BESIDE * size,
    family.comes * (BESIDE + 0.6) * size,
  );
  const x = Math.min(middle + gap, view.width - 0.32 * size - 4);
  stand(x, size);
  growOld(family.years);
  placeHeir(x, size);
  placeSwing(dt, arrived);
  for (const id of ['you', 'heir']) $(id).classList.toggle('pace', !still && !arrived && !thicket.rewind);
  $('you').classList.toggle('pour', thicket.pour > 0.3 && family.given < 0.5);

  // one thought at a time, or nobody can read any of them
  const thirsty =
    grove &&
    arrived &&
    thicket.look < 0.5 &&
    isThirsty(grove) &&
    grove.risen >= 1 &&
    !yard.talker &&
    !shaking.told;
  const thought = $('water');
  thought.classList.toggle('off', !thirsty);
  if (thirsty) write('water', WATERING[smallTalk()]?.ask(them(grove)) ?? `Water ${them(grove)}?`);
  const across = thought.offsetWidth;
  const margin = lastGrove() && view.width >= 700 ? 74 : 10; // there's an arrow at the side of a wide page
  const over = clamp(x - 34, 10, view.width - across - margin);
  thought.style.setProperty('--head', `${Math.min(x - over, across - 24)}px`);
  thought.style.transform = `translate(${over}px,${groundY(x) - 1.72 * size - yard.hat - thought.offsetHeight - 16}px)`;

  if (!grove) return;
  const tag = $('tag');
  const wide = tag.offsetWidth / 2;
  const tagX = Math.max(
    wide + 8,
    middle - Math.max(wide + 16 + Math.min(half * scale, 26), half * scale * 0.5),
  );
  thicket.tagged = clamp(thicket.tagged + (arrived && grove.risen >= 1 ? dt * 4 : -dt * 8));
  if (still) thicket.tagged = 1;
  tag.style.opacity = thicket.tagged;
  tag.style.visibility = thicket.tagged > 0 ? '' : 'hidden';
  const top = groundY(tagX) - 28 - tag.offsetHeight + yard.dip;
  tag.style.transform = `translate(${tagX - wide}px,${top}px)`;
  thicket.sign = { left: tagX - wide, top, wide: 2 * wide };
}

/* ---------- drawing it ---------- */

// The small pictures are for the shadows and the hills. Only a couple are redrawn at a time, because
// looking ahead changes all of them at once.
function refreshPictures(colours) {
  const { groves, sheet, next } = thicket;
  let turns = 2;
  for (let i = 0; i < groves.length; i++) {
    const at = (next + i) % groves.length;
    const grove = groves[at];
    const key = [grove.growth.toPrecision(3), state.season.toFixed(2), state.dark].join();
    if (key == grove.key || (grove.picture && turns <= 0)) continue;
    grove.picture = drawSmall(sheet, grove.square, grove.tree, grove.growth, colours);
    grove.key = key;
    if (--turns == 0) thicket.next = at + 1;
  }
  if (turns < 2) finishSheet(sheet);
}

// Leaves that are out right now, for the CO2 to drift to.
function pickLeaves({ tree, growth }) {
  const { dust } = thicket;
  if (dust?.tree == tree && Math.abs(dust.growth - growth) < growth * 0.05) return dust.spots;
  if (dust) drop(dust.spots);
  const grown = growth ** 0.32;
  const out = [];
  for (const leaves of [tree.back, tree.front])
    for (let i = 0; i < leaves.length; i += 11)
      if (leaves[i + 3] + 0.03 < grown && leaves[i + 4] > grown) out.push(leaves.subarray(i, i + 3));
  const random = seeded(8);
  const some = Array.from({ length: out.length ? 70 : 0 }, () => out[Math.floor(random() * out.length)]);
  const spots = rows(Float32Array.from(some.flatMap((leaf) => [...leaf, random()])), [4], false);
  thicket.dust = { tree, growth, spots };
  return spots;
}

// Which way the CO2 drifts, and how much of it: up to 1 on its way to the leaves, and below 0 when they
// breathe it out.
const drift = () => clamp(1.5 * pace(rightNow(), thicket.months), -0.6, 1);

const PETALS = hex('ff6a45 fdf3e4 f7c04a f093b2');
const HEART = hex('c4541f');

// The trees turn a little, so you can see they're not flat.
const treeTurn = () => (still ? 0 : 0.1 * Math.sin(state.time * 0.23) + state.turn);

function renderThicket() {
  const { groves, sheet, copies, shown } = thicket;
  const { width, height, dpr, ground } = view;
  const now = moment();
  const { colours, shared } = now;
  const scale = zoom();
  const page = { size: [width, height], dpr };
  refreshPictures(colours);
  drawSky(now);

  // what you flew leaves a trail, which goes as it gets paid off. If it has only just gone on the tab, you see
  // the plane as well
  const paidOff = groves.length ? trailGone(soakedUp(groves, thicket.look)) : 1;
  if (thicket.flown != null || paidOff < 1) {
    const { flight } = view;
    const along = (thicket.flown ?? 99) / 2.1;
    const gone = paidOff < 1 ? paidOff : clamp((thicket.flown - 2.6) / 3.4);
    drawTrail(flight, along, gone, { ...vapour(), amount: paidOff < 1 ? 0.85 : 1 }, now);
    drawPlane(PLANE, flight, along);
    if (thicket.flown > 6) thicket.flown = null;
  }

  const extras = { sheet, pictures: groves.map(({ picture }) => picture), scale, show: shown };
  drawCopies(copies.far, extras, colours.far, now);
  drawHill(now);
  drawFog(now, 0.9);
  const showing = groves
    .map((grove) => ({ ...grove, foot: trunkOf(grove) }))
    .filter(({ foot, half }) => Math.abs(foot - width / 2) < width / 2 + (half + 0.6) * scale);
  for (const { picture, foot } of showing) drawShadow(sheet, picture, foot, scale, now);
  drawCopies(copies.near, extras, colours.near, now);

  // the one in the middle goes last, so nothing's in front of it
  const turn = treeTurn();
  const middle = chosenGrove();
  showing.sort((a, b) => (a.id == middle.id) - (b.id == middle.id));
  for (const { id, tree, growth, foot } of showing)
    drawTree(
      tree,
      growth,
      colours,
      { ...page, at: [foot, groundY(foot), scale] },
      { turn, lean: id == middle.id ? jolt() : 0 },
    );

  if (middle && !still) {
    const foot = trunkOf(middle);
    const top = groundY(foot) - middle.tall * scale;
    const wide = Math.max(70, middle.half * scale * 1.5);
    // speck only uses the first 16% of the line, so it has to be that much longer
    const trail = {
      uTrail: [top - 10, top - 10 - 60 / 0.16, 0, 1],
      uTrailX: [foot - wide, foot - wide + (2 * wide) / 0.16],
      uPaid: 0.019,
    };
    const place = [foot, groundY(foot), scale, middle.tree.height];
    const flow = middle.risen * drift();
    drawSpecks(pickLeaves(middle), trail, place, middle.growth, flow, smoke(now), now);
  }
  drawFog(now, 0.4);
  drawMist(now);
  drawGround(now, thicket.shift);

  for (const { foot, blooms } of showing) {
    if (blooms <= 0) continue;
    const dim = state.dark ? [0.62, 0.7, 0.82] : [1, 1, 1];
    const flowers = { uFoot: foot, uScale: scale, uShow: blooms, uColour: soil() };
    use(gfx.flower, { ...shared, ...flowers, uPetals: tint(PETALS, dim), uHeart: tint(HEART, dim) });
    drawRows(gfx.flowers);
  }
  drawFalling(now);
  drawDots();
}
