'use strict';

// The real moon and the real shooting stars, both worked out on the page. Nothing here needs a browser
// except tickNight(), so the tests can run the rest without one.

const J2000 = Date.UTC(2000, 0, 1, 12); // what astronomers count from
const inRadians = (degrees) => (degrees * Math.PI) / 180;
const [sinOf, cosOf] = [Math.sin, Math.cos].map((wave) => (degrees) => wave(inRadians(degrees)));

/* ---------- the moon ---------- */

// How far the moon has gone round since it was new, in degrees: 90 is a half moon that's growing, 180 a full
// one. From chapter 48 of "Astronomical Algorithms" by Jean Meeus, with only the biggest wobbles.
function moonAge(time) {
  const centuries = (time - J2000) / DAY / 36525;
  const ahead = 297.8501921 + 445267.1114034 * centuries; // of the sun, if both went at a steady pace
  const sun = 357.5291092 + 35999.0502909 * centuries; // how far each is from its closest point to us
  const moon = 134.9633964 + 477198.8675055 * centuries;
  const age =
    ahead +
    6.289 * sinOf(moon) -
    2.1 * sinOf(sun) +
    1.274 * sinOf(2 * ahead - moon) +
    0.658 * sinOf(2 * ahead) +
    0.214 * sinOf(2 * moon) +
    0.11 * sinOf(ahead);
  return ((age % 360) + 360) % 360;
}

// The moon for the sky in shaders.js: which way the lit side faces, as x and y, and where the edge of it is,
// from -1 when it's full to 1 when it's new. A growing moon is lit on the right in the north and on the left in
// the south. The closer to the equator, the more it lies on its back.
function moonlight(time, lat = HERE[0]) {
  const age = moonAge(time);
  const growing = age < 180 ? 1 : -1;
  return [growing * sinOf(lat), cosOf(lat), cosOf(age)];
}

/* ---------- shooting stars ---------- */

// The showers you can rely on. In order: how far round the sun we are when it's at its best, in degrees. How
// many there are an hour then, if it's dark and they come from straight above. How quickly it builds up and
// dies down, as powers of ten for every degree. Where in the sky they come from: right ascension and
// declination. And how fast they go, in km/s. The numbers are the ones in Stellarium, which has them from the
// International Meteor Organization and from Jenniskens (1994):
// https://github.com/Stellarium/stellarium/blob/master/plugins/MeteorShowers/resources/MeteorShowers.json
const SHOWERS = {
  Quadrantids: [283.15, 80, 1.8, 1.8, 230, 49, 41],
  Lyrids: [32.32, 18, 0.22, 0.22, 271, 34, 49],
  'Eta Aquariids': [45.5, 50, 0.08, 0.08, 338, -1, 66],
  'Delta Aquariids': [127, 25, 0.091, 0.091, 340, -16, 41],
  Perseids: [140, 100, 0.2, 0.2, 48, 58, 59],
  Orionids: [208, 20, 0.12, 0.12, 95, 16, 66],
  Leonids: [235.27, 10, 0.39, 0.39, 152, 22, 71],
  Geminids: [262.2, 150, 0.39, 0.72, 112, 33, 35],
  Ursids: [270.7, 10, 0.61, 0.61, 217, 76, 33],
};
const FEW = 5; // an hour. With fewer than that you'd give up and go in

// How far round the sun we are, counted from where spring started in 2000.
function sunLongitude(time) {
  const centuries = (time - J2000) / DAY / 36525;
  const sun = 357.5291092 + 35999.0502909 * centuries;
  const around =
    280.46646 +
    36000.76983 * centuries +
    1.914602 * sinOf(sun) +
    0.019993 * sinOf(2 * sun) -
    1.397 * centuries;
  return ((around % 360) + 360) % 360;
}

// The best shower at that moment: its name, how many you'd see in an hour, how high in the sky they come from,
// 0 to 1, and how fast they are. Or null if there's nothing worth looking up for.
function showerAt(time, [lat, lon] = HERE) {
  const around = sunLongitude(time);
  const turned = 280.46061837 + (360.98564736629 * (time - J2000)) / DAY + lon; // the sky above you
  let best = null;
  for (const [name, [peak, most, before, after, ascension, declination, speed]] of Object.entries(SHOWERS)) {
    const past = ((around - peak + 540) % 360) - 180;
    const height =
      sinOf(lat) * sinOf(declination) + cosOf(lat) * cosOf(declination) * cosOf(turned - ascension);
    const hourly = most * 10 ** -Math.abs(past * (past < 0 ? before : after)) * height;
    if (hourly >= Math.max(FEW, best?.hourly ?? 0)) best = { name, hourly, height, speed };
  }
  return best;
}

// One of them, somewhere in the sky: where it starts and ends, and how many seconds it takes. They all fly
// away from the same spot, which is as high above the hill as it is in the real sky.
function shootingStar({ height, speed }, { width, ground }, random = Math.random) {
  const from = [width * 0.64, ground * (0.8 - height)];
  const start = [width * lerp(0.03, 0.97, random()), ground * lerp(0.02, 0.5, random())];
  const [x, y] = start.map((v, i) => v - from[i]);
  const far = Math.hypot(x, y) || 1;
  const long = Math.min(0.5 * far, 90) + lerp(30, 110, random());
  const end = [start[0] + (x / far) * long, start[1] + (y / far) * long];
  return { line: [...start, ...end], takes: lerp(0.5, 0.8, random()) * (50 / speed) ** 0.5, gone: 0 };
}

// They fall as often as the real ones, so most nights there aren't any, and at the best of times there's one
// every half a minute.
function tickNight(dt) {
  const { dark, star } = state;
  if (star && (star.gone += dt / star.takes) >= 1) state.star = null;
  if (still || !dark) return;
  night.left -= dt;
  if (night.left <= 0) Object.assign(night, { left: 60, shower: showerAt(Date.now()) });
  if (night.shower && !state.star && Math.random() < (night.shower.hourly * dt) / 3600)
    state.star = shootingStar(night.shower, view);
}
const night = { shower: null, left: 0 }; // what's falling, and how many seconds until it looks again
