'use strict';

// Handles on the page, and everything that changes while it runs.

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const ink = $('ink'); // the see-through layer you draw on
const panel = $('panel');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const state = {
  // empty: a blank sky          hand:  a doodle is being drawn for you
  // draw:  you're drawing       grow:  the tree is growing
  // grown: there's an answer on the screen
  mode: 'grown',
  what: 'fly', // what has to be soaked up: fly, drive, live or jets
  from: null, // the two ends of the flight, as cities from places.js
  to: null,
  oneWay: false, // or it's there and back
  seat: 'economy', // or premium, business or first

  // the drawing
  strokes: [], // lists of [x, y], in metres from the middle of the ground
  before: null, // the drawing before this one, for Undo
  mine: false, // whether the visitor asked for it, or it's the one the page opens with
  hand: null, // the doodle being drawn for you
  nextDoodle: 1,
  ink: 0, // how strongly the pencil lines show, 0 to 1

  // the tree
  tree: null,
  planted: 0, // how many there have been, which gives each one its own number
  growth: 1, // share of its growing life so far, 0 to 1
  risen: 1, // how far a tree that was here before has come back up, 0 to 1. See opening.js
  pause: 0, // seconds until it starts
  extra: 0, // how many copies are showing
  years: 0, // for the jets: how far ahead the date on the screen is, which races to the answer
  old: null, // the last tree, while it blows away
  oldGrowth: 1,
  blow: 0, // how far gone it is, 0 to 1

  // the plane, the car or the chimney smoke
  head: 0, // how far along its path it is. Past 1 it has left the page, and 99 is long gone
  paid: 0, // share of the trail that has been soaked up
  flow: 0, // how strongly specks drift from the trail to the tree

  // the scene
  time: 0, // seconds
  dark: null, // whether it's dark. setLight() in app.js decides
  star: null, // a shooting star on its way down. See night.js
  // the season. It starts out as the one you're really having
  season: 1, // 0 spring, 1 summer, 2 autumn, 3 winter, 4 spring again and so on
  settled: 1, // the one it stays in when nothing is growing
  heading: 1, // the one it's on its way to
  turn: 0, // a slight turn of the tree, following the mouse
  turnTo: 0,
  mist: 0, // soft sky behind the words, for when the tree reaches them
  personX: 0, // where the person last stood
  tag: null, // the tag on the tree: where it's tied, and how it's swinging
  small: '', // what the small picture of the tree was last drawn from
  smallAt: -1, // and when. The first one is due straight away
};

// The weather. weather.js looks after it.
const weather = {
  // how much there is of everything right now, from 0 to 1, and how much there's going to be
  now: { cloud: 0, fog: 0, rain: 0, snow: 0, storm: 0, wind: 0, heat: 0 },
  next: { cloud: 0, fog: 0, rain: 0, snow: 0, storm: 0, wind: 0, heat: 0 },
  seen: { rain: 0, snow: 0, heat: 0 }, // what the season on the screen has made of it
  from: 'nobody', // who says so: a real "report", the "address" of the page, or "nobody" if it's made up
  due: Infinity, // when to ask what it's really like
  left: Infinity, // seconds until something else gets made up
  isOn: false, // whether that's something, or a break between two of them
  had: [], // what it has been lately
  gust: 0, // how hard the wind blows at this moment, 0 to 1
  blown: 0, // how far it has carried things, in page widths
  thunder: 3, // seconds until the next lightning
  bolt: null, // where that struck: how far across, where it branches, and a random number
  flash: 0, // how bright it still is, 0 to 1
};

// The other view: the trees you've really planted, as they are now. thicket.js looks after it.
const thicket = {
  open: false,
  filled: false, // whether it's known what's in there
  waiting: false, // whether it's open and still finding that out
  email: '', // who's logged in
  ahead: 0, // how far the server's clock is ahead of this one, in milliseconds

  months: almanac(HERE[0]), // how a year's work is spread where you are, see hours.js
  season: 1, // the one it was in the other view, to go back to

  // One for every time trees were added, oldest first. Each has what store.js keeps: id, drawing, trees,
  // planted, name, waterings, watered. On top of that come its tree, how old and how big that is right
  // now, and how many years' worth of work it has done.
  groves: [],
  tab: [], // what they have to pay off: id, kind, kg, added
  removed: [], // everything taken out in the last 30 days, trees or flights
  book: { menu: 'seeds', seen: '', guests: {}, finds: {} }, // who and what has turned up. See newBook() in store.js
  payday: Infinity, // when the tab is paid off, like workNow() in thicket.js, or Infinity if it never is
  leeway: 0, // how many years sooner or later that could be
  trip: { from: null, to: null, oneWay: null, seat: null }, // the next flight for the tab
  chosen: 0, // the grove in the middle
  at: 0, // the same, but on its way there, so 1.5 is halfway from the second to the third
  held: null, // the finger or mouse that's pulling the trees along

  // time
  look: 0, // how many years ahead it's showing
  goal: 0, // and how many the slider is asking for
  rewind: null, // running back from a full-grown tree to today: how far through, and from how many years

  // the scene
  metres: 16.3, // how much fits between the ground and the words
  shift: 0, // how far the grass has moved sideways, in page widths
  many: 0, // how many extra trees there are, besides the one at the front of each grove
  shown: 0, // and how many of them are up
  copies: null, // where they go
  sheet: null, // a small picture of every grove
  next: 0, // the next one of those to bring up to date
  dust: null, // some leaves of the tree in the middle, for the CO2 to drift to
  tagged: 0, // how far the tag has faded in
  sign: null, // where that is, in pixels: left, top, wide
  settled: false, // whether nothing is moving, so the animals can come out
  flown: null, // seconds since the last flight on the tab took off
  pour: 0, // seconds of watering left
  note: null, // something to say for a moment: { text, left }, where left is in seconds
};

// The animals that have dropped in on your thicket. visitors.js looks after them.
const yard = {
  slot: '', // the day or night it was a moment ago
  away: 0, // how many days you'd been gone when you opened your thicket, until somebody new has come
  extra: 0, // how many new ones may come right after that one, because of it
  unsaved: [], // the kinds that are new and still have to be saved by the store
  here: [], // the ones you can see. join() in visitors.js says what's in there
  full: [], // everybody who'd be here as well if there were room
  out: new Map(), // the kinds that have gone off for a bit, and for how many seconds more
  turns: new Map(), // and how often each kind has done that
  begun: false, // whether the first lot is in place. Whoever comes after that has to get here first
  shown: 0, // how far they've faded in
  wait: 0, // seconds until it looks whether somebody new can come
  stir: 0, // seconds until one of them goes off for a bit
  news: null, // something for one of them to say about what you've just done. See gossip() in visitors.js
  air: 0, // seconds until one of them may bring up the weather
  aired: new Set(), // and what they've said already: 'rain' if anybody did, and 'cat rain'
  hurt: false, // whether they've asked about a one-way flight yet

  // what one of them thinks
  talker: null, // who it is
  left: 0, // for how many seconds more
  top: 0, // y of the top of the bubble
  under: false, // whether it hangs below them instead of above
  last: null, // whose it was a moment ago, or null if it has only just come up

  dip: 0, // how far the sign has gone down, because somebody has just landed on it
  push: 0, // and how fast it's going, in pixels a second
  hat: 0, // how high whoever sits on the person's head is, in pixels
  ceiling: 0, // how low the ones in the sky can go, in pixels from the top
  dots: [], // the trail behind whoever is flying: x, y, and how much of its time is left, 1 to 0
};

// Sizes and positions, all in CSS pixels. layout() in scene.js fills these in.
const view = {
  width: 0,
  height: 0,
  dpr: 1, // canvas pixels for every CSS pixel
  scale: 1, // pixels for every metre
  ground: 0, // y of the ground in the middle of the page
  dip: 0, // how much lower it is at the edges
  words: 0, // y of the bottom of the sentence
  title: [0, 0, 0, 0], // the patch of sky behind the sentence: middle x, top, half its width, height
  sun: [0, 0, 0], // x, y, radius
  house: [0, 0, 1], // x, y, size
  // the vapour, haze or smoke. x is where it starts and ends, and y is the same plus how far it bows
  // upwards and how wide it is. "wait" is how far across the first jet is when this one sets off
  trails: [{ x: [0, 1], y: [0, 0, 0, 0], wait: 0 }],
  flight: null, // the one for a plane, whatever the question is
  spots: [], // where the extra trees go: x, y, size, haze, number, random
  copies: null, // the same, ready to draw
};
