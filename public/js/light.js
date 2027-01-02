'use strict';

// Whether it's day or night, which season it is, and what's there while the rest loads. The page runs this
// before it shows anything, so that nobody gets to see the wrong one first.

const DAY = 24 * 60 * 60 * 1000; // in milliseconds
const TROPIC = 23.4; // no winter any closer to the equator than this

// Where you are, as latitude, longitude and country, going by the time zone your clock is set to. That's close
// enough for a sunset, so the page never has to ask. A zone that isn't a place, such as UTC, counts as somewhere
// on the equator, where every day lasts from six to six and it's always summer.
// The live stream is the same for everybody, so there it's always Greenwich. See stream.js.
const STREAM = new URLSearchParams(location.search).has('stream');
const HERE = ZONES[STREAM ? 'Europe/London' : Intl.DateTimeFormat().resolvedOptions().timeZone] ?? [
  0,
  -new Date().getTimezoneOffset() / 4,
];

// Where the sun is at that moment: how high, in degrees, and what a sundial would say, in days since 1970.
// The equations are from NOAA: https://gml.noaa.gov/grad/solcalc/solareqns.PDF
function sunAt(time) {
  const { PI, asin, cos, sin } = Math;
  const [lat, lon] = HERE.slice(0, 2).map((degrees) => (degrees * PI) / 180);
  const newYear = Date.UTC(new Date(time).getUTCFullYear(), 0);
  const year = (((time - newYear) / DAY - 0.5) / 365) * 2 * PI; // how far round the sun we are

  // how many minutes a sundial is ahead of a clock, and how far north of the equator the sun stands
  const ahead =
    229.18 *
    (0.000075 +
      0.001868 * cos(year) -
      0.032077 * sin(year) -
      0.014615 * cos(2 * year) -
      0.040849 * sin(2 * year));
  const north =
    0.006918 -
    0.399912 * cos(year) +
    0.070257 * sin(year) -
    0.006758 * cos(2 * year) +
    0.000907 * sin(2 * year) -
    0.002697 * cos(3 * year) +
    0.00148 * sin(3 * year);

  const dial = time / DAY + ahead / 1440 + lon / (2 * PI);
  const up = sin(lat) * sin(north) - cos(lat) * cos(north) * cos(2 * PI * dial); // it's highest at dial 0.5
  return { height: (asin(up) * 180) / PI, dial };
}

// From sunset to sunrise. That's when the top of the sun is on the horizon, and its middle 0.833° below it.
function isNight(time = Date.now()) {
  return sunAt(time).height < -0.833;
}

// The season, counted like the scene does: 0 is spring and 3 is winter. South of the equator it's the other way
// round.
function seasonAt(time, lat = HERE[0]) {
  if (Math.abs(lat) < TROPIC) return 1;
  return (Math.floor((new Date(time).getMonth() + 10) / 3) + (lat < 0 ? 2 : 0)) % 4;
}

// The colours in style.css go by this. The scene has its own, see setLight() in app.js.
function colourPage(dark) {
  document.documentElement.classList.toggle('night', dark);
  document.documentElement.classList.toggle('day', !dark);
}

colourPage(isNight());

// Until opening.js takes over there's only a name and a sprout, under the sky of the season. See "the opening"
// in style.css.
{
  const { classList, style } = document.documentElement;
  classList.add('opening', ['spring', 'summer', 'autumn', 'winter'][seasonAt(Date.now())]);
  classList.toggle('visiting', location.hash == '#thicket' || STREAM);
  try {
    // the sprout goes where your tree is. app.js remembers how many pixels that is from the middle
    const { trunk } = JSON.parse(localStorage.getItem('return-thicket-1'));
    style.setProperty('--trunk', `${+trunk || 0}px`);
  } catch {
    // nothing has been drawn here yet
  }
}
