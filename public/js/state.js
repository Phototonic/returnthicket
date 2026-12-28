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
  dark: false,
  season: 1, // 0 spring, 1 summer, 2 autumn, 3 winter, 4 spring again and so on
  settled: 1, // the season it stays in when nothing is growing
  heading: 1, // the season it's on its way to
  turn: 0, // a slight turn of the tree, following the mouse
  turnTo: 0,
  mist: 0, // soft sky behind the words, for when the tree reaches them
  personX: 0, // where the person last stood
  tag: null, // the tag on the tree: where it's tied, and how it's swinging
  small: '', // what the small picture of the tree was last drawn from
  smallAt: 0, // and when
};

// The other view: the trees you've really planted, as they are now. thicket.js looks after it.
const thicket = {
  open: false,
  email: '', // who's logged in
  ahead: 0, // how far the server's clock is ahead of this one, in milliseconds

  // One for every time trees were added, oldest first. Each has what store.js keeps: id, drawing, trees,
  // planted, name, waterings, watered. On top of that come its tree, and how big that is right now.
  groves: [],
  tab: [], // what they have to pay off: id, kind, kg, added
  removed: [], // everything taken out in the last 30 days, trees or flights
  payday: Infinity, // when the tab is paid off, as a year, or Infinity if it never is
  trip: { from: null, to: null }, // the next flight for the tab
  chosen: 0, // the grove in the middle
  at: 0, // the same, but on its way there, so 1.5 is halfway from the second to the third
  held: null, // the finger or mouse that's pulling the trees along

  // time
  look: 0, // how many years ahead it's showing
  goal: 0, // and how many the slider is asking for
  rewind: null, // running back from a full-grown tree to today: how far through, and from how many years
  blow: 1, // while the tree from the other view blows away, 0 to 1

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
  flown: null, // seconds since the last flight on the tab took off
  pour: 0, // seconds of watering left
  note: null, // something to say for a moment: { text, left }, where left is in seconds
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
