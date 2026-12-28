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
  copies: null, // where the extra trees go
};
