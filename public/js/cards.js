'use strict';

// The cards: planting real trees, looking after them, your tab, and logging in.

const order = $('order');
const tabCard = $('tab');
const door = $('door');

// Does something that might go wrong. If it does, the card says so. Pressing the button again while
// it's still busy does nothing.
async function attempt(button, work) {
  if (button.dataset.busy) return;
  const oops = button.closest('dialog > div').querySelector('.oops');
  oops.textContent = '';
  button.dataset.busy = true;
  try {
    await work();
  } catch (error) {
    if (!(error instanceof Trouble)) throw error;
    oops.textContent = error.message;
  } finally {
    delete button.dataset.busy;
  }
}

function typedEmail(field) {
  const email = tidy(field.value);
  if (isEmail(email)) return email;
  field.focus();
  throw new Trouble('That doesn’t look like an email.');
}

const onEnter = (field, button) =>
  $(field).addEventListener('keydown', (e) => {
    if (e.key != 'Enter' || e.isComposing) return;
    e.preventDefault();
    $(button).click();
  });

/* ---------- the tag, close up ---------- */

// It's one card with a few faces, and shows one at a time.
function turnTag(face) {
  for (const id of ['plant', 'wait', 'done', 'care', 'out', 'bill']) $(id).hidden = id != face;
  $('price').hidden = ['wait', 'done', 'out'].includes(face);
  for (const oops of order.querySelectorAll('.oops')) oops.textContent = '';
  if (order.open) $('order-title').focus();
  else order.showModal();
}

$('tag').onclick = () => {
  if (thicket.open) openCare();
  else if (state.what == 'jets') openBill();
  else openPlant(howMany(), { strokes: state.strokes, floor: state.tree.y });
};

/* ---------- the bill for the jets ---------- */

function openBill() {
  const { name, year, jets: fleet, tonnes, note } = flyer();
  write('order-title', `The bill for ${name}`);
  write('price', `About ${money(tonnes * TONNE_PRICE)}`);
  write('tonnes', digits(tonnes));
  write('fleet', `${fleet.length == 1 ? 'one jet' : 'two jets'} in ${year}`);
  write('machines', money(tonnes * MACHINE_PRICE));
  write('people', say(tonnes / LIVING.World));
  $('fair').textContent = note ?? '';
  $('fair').hidden = !note;
  turnTag('bill');
}

$('yours').onclick = () => {
  order.close();
  $('what').value = 'fly';
  ask();
};

/* ---------- planting ---------- */

// What's about to be planted, and the trip it's for if there is one: { kind, kg, name }. It keeps its ids
// until the trees are in the ground, so that trying again doesn't plant everything twice.
const basket = {
  count: 1,
  drawing: null,
  trip: null,
  id: '',
  tripId: '', // for on the tab
  tried: '', // the email it was last sent under, if nobody knows whether that worked
  paid: false, // whether the charity says so
  confirmed: 0, // and for how many trees
  at: 0, // when they opened the card
};

function fillBasket(count, drawn) {
  const { what } = state;
  const drawing = shorten(drawn); // so the sums on the tag are about exactly what gets planted
  const isSame = basket.tried && JSON.stringify(drawing) == JSON.stringify(basket.drawing);
  if (!isSame) Object.assign(basket, { id: newId(), tripId: newId(), tried: '' });
  const isTrip = !thicket.open && what != 'jets';
  const trip = isTrip ? { kind: what, kg: Math.round(debt().kg), name: tripName() } : null;
  Object.assign(basket, { count, drawing, trip, paid: false, confirmed: 0, at: Date.now() });
}

function openPlant(count, drawing) {
  if (bringUpPaid()) return;
  fillBasket(count, drawing);
  $('how-many').value = count;
  fillPlant();
  turnTag('plant');
}

function fillPlant() {
  const { count, trip } = basket;
  const trees = count == 1 ? 'a tree' : `${count} trees`;
  write('order-title', thicket.open ? 'Return the thicket' : `Plant ${trees} for real`);
  write('price', count == 1 ? dollars(TREE_PRICE) : `${dollars(count * TREE_PRICE)}, a dollar each`);
  write('extra', count == 1 ? 'one more tree' : `${count} more trees`);
  if (trip) fillOdds();
  write('buy', `Plant ${trees}`);
  $('buy').href = plantLink(count);

  write('how-many-unit', count == 1 ? 'tree' : 'trees');
  $('fewer').classList.toggle('off', count == 1);
  $('greater').classList.toggle('off', count == MOST_TREES);
  if (thicket.open) write('sooner', difference(count, basket.drawing) + moreCompany(count));
}

// The drawing page pretends that nothing ever dies, and your thicket doesn't. So before anybody pays, this
// says how many trees it really takes, or when they'd really be done. In the thicket it comes to the same.
function fillOdds() {
  const { count, trip, drawing } = basket;
  const tree = treeFrom(drawing);
  const name = { fly: 'the flight', drive: 'the driving', live: 'the year' }[trip.kind];
  const takes = treesShort([], trip.kg, tree);
  const isEnough = count >= takes;
  const isClose = takes <= 20;
  let line = `, so paying off ${name} takes\xa0${digits(takes)}.`;
  if (!isClose)
    line = `, so paying off ${name} takes ${digits(takes)} like this one. Drawing a bigger one is cheaper.`;
  if (isEnough) {
    const year = Math.floor(workNow() + yearsToSoak([{ tree, trees: count, worked: 0 }], trip.kg));
    line = `. Counting that in, ${name} is paid off in ${year}.`;
  }
  write('trip-name', name);
  write('odds', `Nearly half of planted trees die young${line}`);
  $('enough').hidden = isEnough || !isClose;
  write('enough', `Make it ${takes}`);
}
$('enough').onclick = () => {
  step(treesShort([], basket.trip.kg, treeFrom(basket.drawing)));
  $('order-title').focus(); // this button is gone now
};

const TOO_MANY = `${MOST_TREES} at a time, please. You can do this again.`;

// The buttons go up and down in the same steps as the slider in the other view.
function step(next = basket.count) {
  $('how-many').value = basket.count = next;
  fillPlant();
}
$('fewer').onclick = () => step(MANY.findLast((count) => count < basket.count));
$('greater').onclick = () => step(MANY.find((count) => count > basket.count));

// Any other number can be typed. If it's not one you can plant, the last one that was still counts.
$('how-many').addEventListener('input', () => {
  const typed = Math.floor($('how-many').value);
  if (typed < 1) return;
  basket.count = Math.min(typed, MOST_TREES);
  fillPlant();
  if (typed > MOST_TREES) write('sooner', TOO_MANY);
});
$('how-many').addEventListener('change', () => ($('how-many').value = basket.count));

// Typing replaces the number that's there, or a 1 after a 5 would be 51 trees.
for (const id of ['how-many', 'number']) $(id).onclick = () => $(id).select();

// How much sooner, in words. Both are years, like 2041.5.
function gained(before, after) {
  const years = before - after;
  if (years >= 1) return plural(Math.round(years), 'year');
  return years * 12 >= 1 ? plural(Math.round(years * 12), 'month') : 'a few days';
}

// What that many more trees would do for the tab.
function difference(count, drawing) {
  const tree = treeFrom(drawing);
  const all = owed();
  const they = count == 1 ? 'it' : 'they';
  if (!all) return `In the long run ${they}’d soak up about ${weight(count * tree.kg * SURVIVORS)}.`;
  const lots = [...thicket.groves, { tree, trees: count, worked: 0 }];
  const before = thicket.payday;
  const after = workNow() + yearsToSoak(lots, all);
  if (after == Infinity) {
    const short = treesShort(lots, all, tree);
    return `You’d still be ${plural(short, 'tree')} short of paying off your tab.`;
  }
  if (before == Infinity) return `That would pay off your tab in ${Math.floor(after)}.`;
  if (before - workNow() < 0.003) return 'Your tab is paid off already. This is just showing off.';
  return `That pays off your tab in ${Math.floor(after)}, ${gained(before, after)} sooner.`;
}

// And what they'd do for the animals, if that's anything.
function moreCompany(count) {
  const [now, then] = [roomFor(allTrees()), roomFor(allTrees() + count)];
  return now && then > now ? ` There’d be room for ${inWords(then)} visitors at a time.` : '';
}

$('redraw').onclick = () =>
  fade(() => {
    order.close();
    leaveThicket();
    clearSky();
    setMode('empty');
  });

/* ---------- while they're paying ---------- */

// The charity's checkout gets a window of its own and says from there when it's been paid, see checkout.js.
// Where that doesn't work the button is an ordinary link, and the page has to ask.
$('buy').onclick = (e) => {
  const isPlain = !e.ctrlKey && !e.metaKey && !e.shiftKey; // the others are for opening links your own way
  const paying = { ...basket };
  if (!isPlain || !openCheckout(basket.count, (news) => hearCheckout(paying, news))) {
    askWhether();
    return;
  }
  e.preventDefault();
  keepBasket();
  openWait();
};

function openWait() {
  write('order-title', 'At the checkout');
  write('over-there', 'It’s the charity’s own. Come back here once you’ve paid.');
  turnTag('wait');
}
const isWaiting = () => order.open && !$('wait').hidden;

// Once it says what's in the basket, it's sure to say when that's been paid as well.
function hearCheckout(paying, news) {
  if (news?.isPaid) {
    const count = Math.min(news.trees, MOST_TREES);
    const grove = thicket.groves.find(({ id }) => id == paying.id);
    if (grove) {
      countAsPaid(grove, count); // they've told the page themselves
      return;
    }
    Object.assign(basket, paying, { count, paid: true, confirmed: count });
    plantPaid();
    return;
  }
  if (!isWaiting()) return;
  if (!news) {
    openWait(); // it won't say anything anymore
    return;
  }
  const { trees, cents } = news;
  basket.count = Math.min(trees, MOST_TREES);
  const one = trees == 1;
  const they = `${capital(inWords(trees))} ${one ? 'tree is' : 'trees are'}`;
  const itself = one ? 'it turns up here by itself' : 'they turn up here by themselves';
  write('over-there', `${they} in your basket over there. Once you’ve paid, ${itself}.`);
  write('price', `US$${cents % 100 ? (cents / 100).toFixed(2) : digits(cents / 100)}`);
  $('price').hidden = cents == null; // it's in some other money
}

$('to-checkout').onclick = () => {
  if (isCheckoutGone()) $('buy').click();
  else checkout.window.focus();
};
$('have-paid').onclick = () => openDone('Nice. How many?');

// Right after paying they're still looking at the charity's window, so whatever there is to see here waits.
let show = null;
function whenLooking(what) {
  if (document.hasFocus()) what();
  else show = what;
}

// If the other window is gone without a word, or never said one, it has to ask.
function lookAgain() {
  if (document.hidden) return;
  show?.();
  show = null;
  // a window that's being closed may only say so a moment later
  setTimeout(() => {
    if (isWaiting() && isCheckoutSilent()) askWhether();
  }, 100);
}
for (const what of ['focus', 'visibilitychange']) addEventListener(what, lookAgain);

// Phones like to drop a page while you're in another one. So whatever somebody has gone off to pay for is
// written down, and when they come back it asks again.
const keepBasket = () => keepText(BASKET, JSON.stringify(basket));
function dropBasket() {
  basket.tried = '';
  keepText(BASKET, '');
}
function keptBasket() {
  try {
    return JSON.parse(recallText(BASKET));
  } catch {
    return null; // there's nothing there, or it isn't ours
  }
}

// After a week it doesn't bring it up anymore, unless it's sure that they paid.
function askAgain() {
  const kept = keptBasket();
  if (!kept || document.querySelector('dialog[open]')) return;
  const isIn = thicket.groves.some(({ id }) => id == kept.id);
  const isOld = !kept.paid && !(Date.now() - kept.at < 7 * DAY);
  if (isIn || isOld || !isDrawing(kept.drawing?.strokes)) {
    dropBasket();
    return;
  }
  if (!bringUpPaid()) {
    Object.assign(basket, kept);
    askWhether();
  }
  $('order-title').focus(); // or browsers would put a ring around the button that closes it
}

// Trees that are paid for and still don't have a thicket come before anything else.
function bringUpPaid() {
  const kept = keptBasket();
  if (!kept?.paid) return false;
  Object.assign(basket, kept);
  plantPaid();
  return true;
}

/* ---------- once they're planted ---------- */

// "London to New York", whether that's all of it, and which seat if it wasn't a cheap one
const routeName = ({ from, to, oneWay, seat }) => {
  const name = `${from.name} to ${to.name}${oneWay ? ', one way' : ''}`;
  return seat == 'economy' ? name : `${name}, ${$('seat').querySelector(`[value=${seat}]`).text}`;
};

// "the flight" and so on, as it goes on the tab
const tripName = () => {
  if (state.what == 'fly') return routeName(state);
  if (state.what == 'drive') return '10,000 km of driving';
  const land = $('land').value;
  return land == 'World' ? 'A year of living' : `A year of living in ${$('the').hidden ? '' : 'the '}${land}`;
};

// The charity says it's paid for, so nobody has to say so. They go straight into your thicket if you're logged
// in. Otherwise it has to ask whose they are.
async function plantPaid() {
  openDone(basket.count == 1 ? 'It’s planted' : 'They’re planted');
  if (!thicket.email) return;
  await attempt($('watch'), async () => {
    const before = thicket.payday;
    const id = await plantBasket(thicket.email);
    if (basket.id != id) return; // they've moved on
    fillDone();
    if (thicket.open) whenLooking(() => showPlanted(id, before));
  });
}

function openDone(title) {
  const { count, trip, tried } = basket;
  write('order-title', title);
  $('number').value = count;
  $('new-email').value ||= tried;
  fillDone();
  $('for-tab').hidden = !trip;
  if (trip) {
    const name = { fly: 'the flight', drive: 'the driving', live: 'the year of living' }[trip.kind];
    write('on-tab-name', `Put ${name} on my tab too`);
    $('on-tab').checked = !isOnTab(trip.name);
  }
  keepBasket();
  turnTag('done');
}
const askWhether = () => openDone(basket.count == 1 ? 'Did you plant it?' : 'Did you plant them?');

function fillDone() {
  const { paid, count, id } = basket;
  const isIn = paid && thicket.groves.some((grove) => grove.id == id);
  const one = $('number').value == 1;
  let word = 'The charity hasn’t told this page anything, so your word will do.';
  if (paid) {
    const where = one ? 'so it’s in your thicket' : 'so they’re in your thicket';
    word = `The charity says you’ve paid for ${inWords(count)} ${one ? 'tree' : 'trees'}${isIn ? `, ${where}` : ''}. Now for the slow bit.`;
  }
  write('word', word);
  $('claim').hidden = paid;
  write('unit', one ? 'tree' : 'trees');
  write('find-again', `Your email, so you can find ${one ? 'it' : 'them'} again`);
  write('watch', `Watch ${one ? 'it' : 'them'} grow`);
  $('into').hidden = !thicket.email || thicket.open || paid;
  write('whose-now', thicket.email);
  $('sign-up').hidden = !!thicket.email;
  $('no-password').hidden = !!thicket.email;
  write('not-now', paid ? 'No thanks' : 'Not this time');
  $('not-now').parentElement.hidden = isIn;
}
$('number').addEventListener('input', fillDone);
$('already').onclick = () => openDone('Nice. How many?');
$('not-now').onclick = () => {
  dropBasket();
  order.close();
};
// Closing it is an answer too, unless they've paid or some of it may have got through already.
order.addEventListener('close', () => {
  const isAsking = !$('wait').hidden || !$('done').hidden;
  if (isAsking && !basket.tried && !basket.paid) dropBasket();
});
$('not-me').onclick = () => {
  logOut();
  fillDone();
  $('new-email').focus();
};

$('watch').onclick = () =>
  attempt($('watch'), async () => {
    const trees = +$('number').value;
    if (!Number.isInteger(trees) || trees < 1) throw new Trouble('How many was it? At least one, please.');
    if (trees > MOST_TREES) throw new Trouble(TOO_MANY);
    const email = thicket.email || typedEmail($('new-email'));
    basket.count = trees;
    const before = thicket.payday;
    showPlanted(await plantBasket(email, basket.trip && $('on-tab').checked), before);
  });

// Puts what's in the basket under that email, and what it's for on the tab if they want that too.
async function plantBasket(email, isForTab) {
  // under another email they're other trees
  if (basket.tried && basket.tried != email) Object.assign(basket, { id: newId(), tripId: newId() });
  basket.tried = email;
  keepBasket();
  // by the time there's an answer it can be another one
  const { id, tripId, drawing, trip, count, confirmed } = basket;
  let answer = await store.plant(email, id, drawing, count, confirmed);
  if (isForTab) {
    answer = await store.owe(email, tripId, trip.kind, trip.kg);
    keepRoute(tripId, trip.name);
  }
  logIn(email);
  fillThicket(answer);
  return id;
}

// They said they'd paid before the charity did. Nothing changes here, only the count gets it right.
async function countAsPaid({ id, drawing, trees }, paid) {
  try {
    await store.plant(thicket.email, id, drawing, trees, paid);
  } catch (error) {
    if (!(error instanceof Trouble)) throw error; // they've got their trees either way
  }
}

// Goes and has a look at them. "before" is when the tab would have been paid off without them.
function showPlanted(id, before) {
  if (!order.open || $('done').hidden || basket.id != id) return; // they've moved on
  order.close();
  const at = thicket.groves.findIndex((grove) => grove.id == id);
  if (!thicket.open) {
    thicket.chosen = at;
    enterThicket(true);
    return;
  }
  goAlong(at);
  gossip('planted');
  const after = thicket.payday;
  if (after == Infinity || before - workNow() < 0.003) mention('Planted. Now for the slow bit.');
  else if (before == Infinity) mention(`That does it. Paid off in ${Math.floor(after)}.`);
  else mention(`Planted. That’s ${gained(before, after)} off your tab.`);
}
onEnter('number', 'watch');
onEnter('new-email', 'watch');

/* ---------- looking after them ---------- */

function openCare() {
  if (!chosenGrove()) return;
  fillCare();
  turnTag('care');
}

function fillCare() {
  const grove = chosenGrove();
  const { trees, name, tree, age, worked, planted } = grove;
  const one = trees == 1;
  write('order-title', one ? 'One tree' : `${digits(trees)} trees`);
  write('price', `planted ${dateOf(planted)}`);
  $('name').value = name;
  $('name').placeholder = one ? 'Give it a name' : 'Give them a name';
  const kg = trees * soaked(tree, worked);
  const soFar = kg < 5e-7 ? 'nothing' : heft(kg);
  const tall = plural(Math.round(tree.height), 'metre');
  const done = Math.floor(today() + tree.years - 1 - age);
  write(
    'facts',
    one
      ? `It’s soaked up ${soFar} so far. If it makes it, it should be about ${tall} tall by ${done}.`
      : `They’ve soaked up ${soFar} so far. The ones that make it should be about ${tall} tall by ${done}.`,
  );
  const thirsty = isThirsty(grove);
  write('water-them', thirsty ? `Water ${them(grove)}` : 'Watered today');
  $('water-them').disabled = !thirsty;
  write('take-out', `Take ${them(grove)} out`);
}

const tidyName = (name) => name.replace(/[\s\p{Cc}]+/gu, ' ').trim();

// The tag has the new name straight away, and goes back to the old one if it couldn't be kept.
async function rename() {
  const grove = chosenGrove();
  const name = tidyName($('name').value);
  if (!grove || $('care').hidden || name == grove.name) return;
  const before = grove.name;
  grove.name = name;
  fillControls();
  try {
    fillThicket(await store.care(thicket.email, grove.id, { name }));
  } catch (error) {
    if (!(error instanceof Trouble)) throw error;
    grove.name = before;
    fillControls();
    if (order.open) $('care').querySelector('.oops').textContent = error.message;
    else mention(error.message);
  }
}
$('name').addEventListener('change', rename);
order.addEventListener('close', rename);
$('name').addEventListener('keydown', (e) => {
  if (e.key != 'Enter' || e.isComposing) return;
  e.preventDefault(); // or it would press the tag as well, now that the card is gone
  order.close();
});

$('water-them').onclick = () => {
  order.close();
  water();
};
$('again').onclick = () => {
  const { trees, drawing } = chosenGrove();
  openPlant(trees, drawing);
};

let takenOut = ''; // the id of the last trees to go
$('take-out').onclick = () =>
  attempt($('take-out'), async () => {
    const { id, trees } = chosenGrove();
    const answer = await store.care(thicket.email, id, { remove: true });
    takenOut = id;
    write('order-title', trees == 1 ? 'It’s out' : 'They’re out');
    write('put-back', trees == 1 ? 'Put it back' : 'Put them back');
    turnTag('out'); // before the middle one is another one
    fillThicket(answer);
  });
$('put-back').onclick = () =>
  attempt($('put-back'), async () => {
    fillThicket(await store.care(thicket.email, takenOut, { remove: false }));
    order.close();
    goAlong(thicket.groves.findIndex(({ id }) => id == takenOut));
  });

/* ---------- the tab ---------- */

const cell = (kind, text) => Object.assign(document.createElement(kind), { textContent: text });
let flight = newId(); // the id the next one will go by
const tabWay = $('tab-way');
const tabSeat = $('tab-seat');
tabSeat.append(...$('seat').cloneNode(true).options); // the same ones as in the sentence

function openTab() {
  const { trip } = thicket;
  trip.from ??= state.from;
  trip.to ??= state.to;
  trip.oneWay ??= state.oneWay;
  trip.seat ??= state.seat;
  tabWay.value = trip.oneWay ? 'one-way' : 'fly';
  tabSeat.value = trip.seat;
  tabCard.showModal();
  fillTab();
}

function fillTab() {
  const { trip, tab, groves, payday } = thicket;
  for (const end of ['from', 'to']) {
    const { name, country } = trip[end];
    $(`tab-${end}`).textContent = name;
    $(`tab-${end}`).setAttribute('aria-label', `Flying ${end} ${name}, ${country.name}`);
  }
  fitMenu(tabWay);
  fitMenu(tabSeat);
  write('put-on', `Put ${weight(flightDebt(trip).kg)} on the tab`);

  const all = owed();
  $('so-far').hidden = !tab.length;
  write('owed', `${weight(all)} in all`);
  let line = 'And no trees to pay for it.';
  if (groves.length) line = tabLine(soakedUp(groves, 0));
  write('owed-line', line);
  const wait = groves.length ? payday - workNow() : Infinity;
  $('speed-up').textContent =
    wait == Infinity ? 'Plant more' : wait < 0.003 ? 'Plant more anyway' : 'Speed it up';

  $('flights').replaceChildren(
    ...[...tab].reverse().map((thing) => {
      const name = nameOnTab(thing);
      const row = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'Take off';
      button.setAttribute('aria-label', `Take off ${name}`);
      button.onclick = () =>
        attempt(button, async () => {
          fillThicket(await store.care(thicket.email, thing.id, { remove: true }));
          fillTab();
          $('put-on').focus();
        });
      row.append(cell('span', name), cell('b', weight(thing.kg)), button);
      return row;
    }),
  );
}

$('fly').onclick = openTab;
$('tab-from').onclick = () => openPicker('from', thicket.trip, fillTab);
$('tab-to').onclick = () => openPicker('to', thicket.trip, fillTab);
tabWay.onchange = tabSeat.onchange = () => {
  Object.assign(thicket.trip, { oneWay: tabWay.value == 'one-way', seat: tabSeat.value });
  fillTab();
};
$('put-on').onclick = () =>
  attempt($('put-on'), async () => {
    const name = routeName(thicket.trip);
    const kg = Math.round(flightDebt(thicket.trip).kg);
    const answer = await store.owe(thicket.email, flight, 'fly', kg);
    keepRoute(flight, name);
    fillThicket(answer);
    flight = newId();
    thicket.flown = 0; // it flies past once the card is closed
    gossip('flown');
    fillTab();
  });
$('speed-up').onclick = () => {
  tabCard.close();
  openMore();
};

// "Plant more" plants the same tree as the one in the middle. If the tab is a few trees short, it starts
// with that many.
function openMore() {
  const grove = chosenGrove();
  if (!grove) return $('redraw').onclick();
  const short = treesShort(thicket.groves, owed(), grove.tree);
  openPlant(short && short <= 20 ? short : 5, grove.drawing);
}
$('more').onclick = openMore;

/* ---------- logging in ---------- */

function logIn(email) {
  if (email != thicket.email) yard.unsaved = []; // those were somebody else's
  thicket.email = email;
  keepText(LOGIN, email);
}
function logOut() {
  logIn('');
  keepOnlyRoutes([], []);
  fillThicket({ now: Date.now(), groves: [], tab: [], removed: [] });
  thicket.filled = false;
}

function openDoor(face, trouble = '') {
  $('login').hidden = face != 'login';
  $('account').hidden = face != 'account';
  write('door-title', face == 'login' ? 'Your thicket' : 'Account');
  if (face == 'account') fillAccount();
  else $('email').value ||= thicket.email;
  for (const oops of door.querySelectorAll('.oops')) oops.textContent = trouble;
  if (!door.open) door.showModal();
}

// Goes to your trees, and asks the server for them on the way. If nobody's logged in it asks who you are
// first.
async function visitThicket() {
  const { email } = thicket;
  if (!email) {
    openDoor('login');
    return;
  }
  try {
    const asking = store.open(email);
    const inside = fade(() => thicket.open || enterThicket(false));
    const answer = await asking.finally(() => inside);
    if (thicket.email == email) fillThicket(answer); // or they've logged out since
  } catch (error) {
    if (!(error instanceof Trouble)) throw error;
    if (thicket.waiting) {
      await fade(() => {
        leaveThicket();
        openDoor('login', error.message);
      });
    } else if (thicket.open) mention(error.message);
  }
}
$('mine').onclick = visitThicket;
$('back').onclick = () => fade(leaveThicket);
$('me').onclick = () => openDoor('account');

$('enter').onclick = () =>
  attempt($('enter'), async () => {
    const email = typedEmail($('email'));
    const answer = await store.open(email);
    if (!answer.groves.length && !answer.tab.length && !answer.removed.length)
      throw new Trouble('There are no trees under that email. Check the spelling, or see below.');
    logIn(email);
    fillThicket(answer);
    await fade(() => enterThicket(false)); // that closes the card as well
    bringUpPaid();
  });
onEnter('email', 'enter');

// For somebody who has paid and then finds that the page knows nothing about it.
$('add-some').onclick = () => {
  const { tree, strokes, what } = state;
  $('new-email').value ||= $('email').value;
  door.close();
  if (bringUpPaid()) return;
  fillBasket(
    what == 'jets' ? 1 : howMany(),
    tree ? { strokes, floor: tree.y } : { strokes: DOODLES[0], floor: 0 },
  );
  openDone('Nice. How many?');
};

door.addEventListener('close', () => {
  if (!thicket.open) setAddress(''); // they didn't get in
});

/* ---------- your account ---------- */

function fillAccount() {
  const { removed, groves, tab, email } = thicket;
  write('whose', email);
  $('taken-out').hidden = !removed.length;
  $('all-gone').hidden = !groves.length && !tab.length;
  write('burn', 'Delete everything');
  delete $('burn').dataset.sure;

  const latestFirst = [...removed].sort((a, b) => b.removed - a.removed);
  $('gone').replaceChildren(
    ...latestFirst.map((thing) => {
      const { id, trees, name, kg } = thing;
      const row = document.createElement('li');
      const button = document.createElement('button');
      const what = trees ? [name, plural(trees, 'tree')].filter(Boolean).join(', ') : nameOnTab(thing);
      button.type = 'button';
      button.textContent = 'Put back';
      button.setAttribute('aria-label', `Put back ${what}`);
      button.onclick = () =>
        attempt(button, async () => {
          fillThicket(await store.care(thicket.email, id, { remove: false }));
          fillAccount();
          door.querySelector('.shut').focus();
        });
      row.append(cell('span', what), cell('b', kg ? weight(kg) : ''), button);
      return row;
    }),
  );
}

$('log-out').onclick = () =>
  fade(() => {
    door.close();
    leaveThicket();
    dropBasket();
    logOut();
  });

// It takes two presses.
$('burn').onclick = () => {
  const button = $('burn');
  if (!button.dataset.sure) {
    button.dataset.sure = true;
    button.textContent = 'Sure? Press it again';
    return;
  }
  attempt(button, async () => {
    const answer = await store.forget(thicket.email);
    Object.assign(yard, { slot: '', unsaved: [] }); // whoever was on their way as well
    forgetFinds();
    fillThicket(answer);
    fillAccount();
  });
};
