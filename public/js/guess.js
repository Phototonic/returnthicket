'use strict';

// Guessing the year before you get to see it. There's a slider for it while you draw, and whoever leaves it
// alone never hears about it again.

const hunch = {
  year: 0, // what you said, or 0 if you didn't
};

const LATEST = 80; // years from now. Few trees are slower than that, and no guess should take that long
const guess = $('guess');

// All the way to the left is no guess at all.
function takeGuess() {
  const ahead = +guess.value;
  hunch.year = ahead ? Math.floor(today()) + ahead : 0;
  fillGuess();
}

function fillGuess() {
  guess.max = LATEST;
  guess.style.setProperty('--share', `${(guess.value / LATEST) * 100}%`);
  const { year } = hunch;
  write('guessed', year ? `I’d say ${year}` : 'Guess the year, if you like');
  guess.setAttribute('aria-valuetext', year ? `${year}` : 'No guess');
}

// A new drawing or another trip is a new question.
function forgetGuess() {
  guess.value = 0;
  takeGuess();
}

// What to say to somebody who was that many years too late, or too early if it's below 0. "leeway" is how
// far out the page could be itself.
function verdictOn(late, leeway) {
  const off = Math.abs(late);
  if (!off) return 'Spot on. Suspicious.';
  if (off == 1) return 'One year out. Annoying.';
  if (off <= leeway) return 'Close enough to count.';
  if (late < -1000) return `Only ${digits(off)} years out.`;
  if (late < -25) return 'Bless.';
  if (late < 0) return 'Trees don’t do rush jobs.';
  return late > 25 ? 'Have a little faith.' : 'It’s not that slow.';
}

// The line about it, for one tree that gets there in so many years, or never does.
function guessLine(years) {
  const { year } = hunch;
  if (!year) return '';
  if (years == Infinity) return `You said ${year}. It says never.`;
  const late = year - Math.floor(today() + years);
  return `You said ${year}. ${verdictOn(late, years * GIVE_OR_TAKE)}`;
}

guess.oninput = takeGuess;
