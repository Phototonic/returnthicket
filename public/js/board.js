'use strict';

// Your tab as a departures board: every flight on it, the year it's paid back and how that's going.

const TILES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const board = $('board');
const flaps = new Set(); // the ones that are still turning
let flapping = 0;

// A row of little flaps that turn until they say what they should.
function makeFlaps(size) {
  const row = document.createElement('span');
  row.className = 'flaps';
  row.setAttribute('aria-hidden', 'true');
  row.style.setProperty('--many', size);
  for (let i = 0; i < size; i++) row.append(document.createElement('i'));
  return row;
}

function turnFlaps(row, text, wait = 0) {
  const letters = [...text.toUpperCase()].slice(0, row.children.length);
  [...row.children].forEach((cell, i) => {
    const to = letters[i] ?? '';
    const from = cell.dataset.to ?? '';
    if (to == from) return;
    cell.dataset.to = to;
    if (still) {
      cell.textContent = to;
      return;
    }
    flaps.add({ cell, to, left: 3 + Math.floor(Math.random() * 5), wait: wait + i * 0.6 });
  });
  if (!flapping && flaps.size) flapping = setInterval(flap, 55);
}

function flap() {
  for (const one of flaps) {
    if (one.wait-- > 0) continue;
    const isLast = one.left-- <= 0;
    one.cell.textContent = isLast ? one.to : TILES[Math.floor(Math.random() * TILES.length)];
    one.cell.animate([{ transform: 'scaleY(0.35)' }, { transform: 'none' }], 50);
    if (isLast) flaps.delete(one);
  }
  if (flaps.size) return;
  clearInterval(flapping);
  flapping = 0;
}

/* ---------- what's on it ---------- */

// When each of them is paid back. That goes one after the other, oldest first.
function schedule() {
  const { groves, tab } = thicket;
  const queue = [...tab].sort((a, b) => a.added - b.added);
  const done = groves.length ? soakedUp(groves, 0) : 0;
  let before = 0;
  return queue.map((thing, i) => {
    const need = before + thing.kg;
    const wait = groves.length ? yearsToSoak(groves, need) : Infinity;
    const share = clamp((done - before) / thing.kg);
    const isNext = done >= before && share < 1;
    before = need;
    const trip = tripOf(thing);
    let [year, remark, mood] = [`${Math.floor(workNow() + wait)}`, 'Delayed', ''];
    if (share >= 1) [year, remark, mood] = ['Done', 'Paid off', 'good'];
    else if (wait == Infinity)
      [year, remark, mood] = ['----', groves.length ? 'Not enough trees' : 'No trees yet', 'bad'];
    if (isNext && groves.length && wait < Infinity) {
      remark = trip ? whereNow(journey(done)) : `${Math.floor(share * 100)}% paid`;
      mood = 'now';
    }
    return { thing, trip, number: i + 1, year, remark, mood };
  });
}

const placeOn = ({ trip, thing }) =>
  trip?.to.name ?? { fly: 'Somewhere', drive: 'The road', live: 'Home' }[thing.kind];
const wordsOn = ({ trip, thing }) =>
  trip ? `from ${trip.from.name}${trip.oneWay ? ', one way' : ' and back'}` : nameOnTab(thing);

const boardRows = new Map();
function fillBoard() {
  const list = schedule();
  const size = clamp(Math.max(...list.map((one) => placeOn(one).length)), innerWidth < 700 ? 11 : 15, 18);
  if (board.dataset.size != size) {
    board.dataset.size = size;
    boardRows.clear();
  }
  const ids = new Set(list.map(({ thing }) => thing.id));
  for (const id of boardRows.keys()) if (!ids.has(id)) boardRows.delete(id);
  list.forEach((one, i) => {
    const { thing, number, year, remark, mood } = one;
    let row = boardRows.get(thing.id);
    if (!row) {
      const item = document.createElement('li');
      const [no, said] = [cell('small', ''), cell('small', '')];
      const [place, when] = [makeFlaps(size), makeFlaps(4)];
      const [about, status, off] = ['p', 'button', 'button'].map((kind) => document.createElement(kind));
      no.className = 'no';
      said.className = 'unseen';
      about.className = 'about';
      status.className = 'status';
      off.className = 'remove';
      status.type = off.type = 'button';
      off.textContent = 'Remove';
      item.append(no, said, place, when, about, status, off);
      row = { item, no, said, place, when, about, status, off };
      boardRows.set(thing.id, row);
      off.onclick = () =>
        attempt(off, async () => {
          fillThicket(await store.care(thicket.email, thing.id, { remove: true }));
          fillTab();
          $('put-on').focus();
        });
      status.onclick = () => {
        tabCard.close();
        openChart();
      };
    }
    row.no.textContent = `RT ${String(number).padStart(2, '0')}`;
    row.about.textContent = `${wordsOn(one)}, ${weight(thing.kg)}`;
    row.status.textContent = remark;
    row.status.dataset.mood = mood;
    row.status.disabled = mood != 'now' || !one.trip;
    row.off.setAttribute('aria-label', `Remove ${nameOnTab(thing)}`);
    row.said.textContent = `${nameOnTab(thing)}. ${mood == 'good' ? '' : `Paid back: ${year == '----' ? 'never' : year}.`}`;
    turnFlaps(row.place, placeOn(one), i * 4);
    turnFlaps(row.when, year, i * 4 + 6);
  });
  const rows = list.map(({ thing }) => boardRows.get(thing.id).item);
  const [last] = rows.slice(-1);
  const isNew = board.children.length && last && !last.isConnected;
  board.replaceChildren(...rows);
  if (isNew) last.scrollIntoView({ block: 'nearest' }); // it may be below the edge on a phone
  $('no-flights').hidden = !!list.length;
  const few = Object.keys(onlyHere()).length;
  $('only-here').hidden = !few;
  write('few', few == 1 ? 'one' : digits(few));
}
