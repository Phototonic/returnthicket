'use strict';

// The card where you pick a city, either from its country's list or by typing its name.

const picker = $('picker');
const nation = $('nation');
const search = $('search');
const cityList = $('cities');
nation.append(...[...COUNTRIES.values()].map(({ name, code }) => new Option(name, code)));

let trip = state; // the flight it's for, which has a from and a to
let end = 'from'; // and the end of it that's being picked
let picked; // what to do afterwards
const otherEnd = () => (end == 'from' ? 'to' : 'from');

/* ---------- filling in the list ---------- */

function cityOption({ city, note }) {
  const option = document.createElement('div');
  option.id = `city-${city.code}`;
  option.textContent = city.name;
  option.setAttribute('role', 'option');
  option.setAttribute('aria-selected', city == trip[end]);
  if (note) {
    const small = document.createElement('small');
    small.textContent = note;
    option.append(' ', small);
  }
  return option;
}

function cityGroup(name, label, options) {
  const group = document.createElement('div');
  group.className = name;
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', label);
  group.append(...options.map(cityOption));
  return group;
}

// A long list starts with the biggest cities. The rest follow in alphabetical order.
function showCountry() {
  const country = COUNTRIES.get(nation.value);
  const { compare } = new Intl.Collator('en');
  const all = [...country.cities].sort((a, b) => compare(a.name, b.name) || compare(a.region, b.region));
  const big = [...all].sort(biggestFirst).slice(0, all.length > 200 ? 24 : all.length > 15 ? 12 : 0);
  const rest = all.filter((city) => !big.includes(city));
  const named = (city) => ({ city, note: isShared(city) ? city.region : '' });

  cityList.replaceChildren(cityGroup('rest', 'Cities', rest.map(named)));
  if (big.length) cityList.prepend(cityGroup('big', 'Biggest cities', big.map(named)));
  $('found').textContent = '';
  fitMenus();

  // one tap to the country at the other end, for flights that never leave it
  const there = trip[otherEnd()].country;
  $('near').hidden = there == country;
  $('near').lastElementChild.textContent = there.name;

  cityList.scrollTop = 0;
  pointAt(null);
  cityList.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
}

function showFound() {
  if (!search.value.trim()) {
    showCountry();
    return;
  }
  const found = findCities(search.value, COUNTRIES.get(nation.value));
  const options = found.map(({ city, note }) => ({
    city,
    note: [note, city.country.name].filter((part) => part && part != city.name).join(', '),
  }));
  cityList.replaceChildren(...(found.length ? [cityGroup('found', 'Matches', options)] : []));
  $('found').textContent = found.length ? '' : 'Nothing there. Try the nearest big city.';
  cityList.scrollTop = 0;
  pointAt(cityList.querySelector('[role=option]'));
}

/* ---------- choosing ---------- */

// The option the arrow keys are on, which is also the one Enter picks.
let pointed = null;
function pointAt(option) {
  pointed?.classList.remove('on');
  pointed = option;
  pointed?.classList.add('on');
  if (option) search.setAttribute('aria-activedescendant', option.id);
  else search.removeAttribute('aria-activedescendant');
}

function choose(option) {
  const city = AIRPORTS.get(option.id.slice('city-'.length));
  picker.close();
  if (city == trip[end]) return;
  if (city == trip[otherEnd()]) trip[otherEnd()] = trip[end]; // that's the way back, so swap them
  trip[end] = city;
  picked();
}

// The option above, below or beside the one the arrow keys are on.
function neighbour(key) {
  const options = [...cityList.querySelectorAll('[role=option]')];
  if (!pointed) return cityList.querySelector('[aria-selected=true]') ?? options[0];
  if (key == 'ArrowLeft') return options[options.indexOf(pointed) - 1];
  if (key == 'ArrowRight') return options[options.indexOf(pointed) + 1];
  const down = key == 'ArrowDown' ? 1 : -1;
  const { offsetLeft: x, offsetTop: y } = pointed;
  const beyond = options.filter((o) => (o.offsetTop - y) * down > 0);
  const row = down * Math.min(...beyond.map((o) => o.offsetTop * down));
  const across = beyond.filter((o) => o.offsetTop == row);
  return across.sort((a, b) => Math.abs(a.offsetLeft - x) - Math.abs(b.offsetLeft - x))[0];
}

search.addEventListener('keydown', (e) => {
  if (e.isComposing) return; // still putting together a Japanese or Chinese word
  if (e.key == 'Enter' && pointed) {
    e.preventDefault();
    choose(pointed);
  }
  const sideways = e.key == 'ArrowLeft' || e.key == 'ArrowRight';
  if (e.key != 'ArrowUp' && e.key != 'ArrowDown' && !(sideways && !search.value)) return;
  e.preventDefault();
  const next = neighbour(e.key);
  if (!next) return;
  pointAt(next);
  next.scrollIntoView({ block: 'nearest' });
});
search.addEventListener('input', showFound);
cityList.addEventListener('click', (e) => {
  const option = e.target.closest('[role=option]');
  if (option) choose(option);
});

function goTo(country) {
  nation.value = country.code;
  search.value = '';
  showCountry();
}
nation.addEventListener('change', () => goTo(COUNTRIES.get(nation.value)));

// On a phone, the search box would bring up the keyboard and hide half the list.
const settle = () => (matchMedia('(pointer: fine)').matches ? search : cityList).focus();

$('near').lastElementChild.onclick = () => {
  goTo(trip[otherEnd()].country);
  settle();
};

/* ---------- opening it ---------- */

function openPicker(which, flight, then) {
  [end, trip, picked] = [which, flight, then];
  $('picker-title').textContent = end == 'from' ? 'Where from?' : 'Where to?';
  picker.showModal();
  goTo(trip[end].country);
  settle();
}
$('from').onclick = () => openPicker('from', state, ask);
$('to').onclick = () => openPicker('to', state, ask);

// A phone's keyboard covers the bottom of the page, so the card shrinks to what's left above it.
window.visualViewport?.addEventListener('resize', () => {
  const { height, scale } = visualViewport; // zooming in makes the height smaller too
  picker.style.maxHeight = `${height * scale - 28}px`;
});
