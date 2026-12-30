'use strict';

// Day or night. The page loads this before everything else, so that nobody gets to see the wrong one first.

// It's dark from eight in the evening until six in the morning, by your own clock. Dark mode doesn't matter.
function isNight(time = Date.now()) {
  const hour = new Date(time).getHours();
  return hour >= 20 || hour < 6;
}

// The colours in style.css go by this. The scene has its own, see setLight() in app.js.
function colourPage(dark) {
  document.documentElement.classList.toggle('night', dark);
  document.documentElement.classList.toggle('day', !dark);
}

colourPage(isNight());
