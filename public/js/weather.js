'use strict';

// The weather. On the site it's the real one, more or less: the server finds out what it's like roughly where
// you are. If nobody knows, or there's no server, the page makes something up every now and then.

/* ---------- what it's like ---------- */

// What it can make up. With one of these at the end of the address, such as ?weather=storm, it's just that.
const KINDS = {
  clear: {},
  cloud: { cloud: 1 },
  rain: { cloud: 0.9, rain: 0.7 },
  storm: { cloud: 1, rain: 1, storm: 1, wind: 0.6 },
  snow: { cloud: 0.8, snow: 0.8 },
  fog: { cloud: 0.7, fog: 0.85 },
  wind: { cloud: 0.35, wind: 1 },
  heat: { heat: 1 },
};

// Which of those there are in spring, summer, autumn and winter.
const USUAL = [
  ['rain', 'wind', 'storm'],
  ['heat', 'storm', 'rain', 'wind'],
  ['wind', 'rain', 'fog', 'storm'],
  ['snow', 'wind', 'fog'],
];

// What the codes in a real report stand for: https://open-meteo.com/en/docs
const RAIN = {
  ...{ 51: 0.2, 53: 0.3, 55: 0.4, 56: 0.2, 57: 0.4 }, // drizzle, and the kind that freezes
  ...{ 61: 0.45, 63: 0.7, 65: 1, 66: 0.45, 67: 1 }, // rain, and the same again
  ...{ 80: 0.5, 81: 0.75, 82: 1 }, // showers
  ...{ 95: 0.8, 96: 0.9, 97: 1, 99: 1 }, // thunderstorms
};
const SNOW = { 71: 0.4, 73: 0.7, 75: 1, 77: 0.25, 85: 0.5, 86: 1 };

// Turns a report into how much there is of everything. The wind is in km/h, clouds in % and heat in °C.
function understand({ code, temperature = 20, wind = 0, gusts = 0, cloud = 0 }) {
  const [rain, snow] = [RAIN[code] ?? 0, SNOW[code] ?? 0];
  return {
    cloud: Math.max(cloud < 20 ? 0 : cloud / 100, rain || snow ? 0.75 : 0),
    fog: code == 45 || code == 48 ? 0.85 : 0,
    rain,
    snow,
    storm: code >= 95 ? 1 : 0,
    wind: clamp((Math.max(wind, 0.6 * gusts) - 20) / 42), // from leaves on the move to a gale
    heat: clamp((temperature - 31) / 8),
  };
}

// The word for it, if there's anything to see.
function describe({ storm, snow, rain, fog, wind, heat, cloud }) {
  if (storm) return 'Stormy';
  if (snow) return 'Snowing';
  if (rain) return rain > 0.9 ? 'Pouring' : rain < 0.42 ? 'Drizzling' : 'Raining';
  if (fog) return 'Foggy';
  if (wind > 0.2) return 'Windy';
  if (heat > 0.1) return 'Hot';
  if (cloud) return cloud > 0.8 ? 'Cloudy' : 'A few clouds';
  return '';
}

function setWeather(what) {
  Object.assign(weather.next, { cloud: 0, fog: 0, rain: 0, snow: 0, storm: 0, wind: 0, heat: 0 }, what);
  // the line at the top says who it's from, and when it's made up that's nobody
  const word = weather.from == 'report' && describe(weather.next);
  $('outside').classList.toggle('off', !word);
  if (word) $('outside').firstElementChild.textContent = word;
}

/* ---------- finding out ---------- */

const MINUTE = 60 * 1000;

// The server knows roughly where a request comes from. The time zone goes along for when it doesn't, or when
// that's on the other side of the world.
async function askOutside() {
  weather.due = Date.now() + 5 * MINUTE;
  const isPlace = Object.values(ZONES).includes(HERE);
  let report = {};
  try {
    const near = isPlace ? `?near=${HERE.slice(0, 2)}` : '';
    const answer = await fetch(`${SERVER}weather${near}`, { signal: AbortSignal.timeout?.(15000) });
    if (answer.ok) report = await answer.json();
  } catch {
    // then nobody knows
  }
  if (!Number.isFinite(report.code)) {
    if (weather.from != 'report' && !still) weather.left = Math.min(weather.left, FIRST);
    return;
  }
  Object.assign(weather, { from: 'report', left: Infinity, due: Date.now() + 30 * MINUTE });
  setWeather(understand(report));
}

/* ---------- making it up ---------- */

// In seconds: until the first time something happens, how long that lasts, and the calm after it.
const [FIRST, SPELL, CALM] = [18, 40, 30];

// Whatever it was only comes back once everything else has been.
function makeUp() {
  weather.isOn = !weather.isOn;
  weather.left = weather.isOn ? SPELL : CALM;
  if (!weather.isOn) return setWeather({});
  const usual = USUAL[state.heading % 4];
  let fresh = usual.filter((kind) => !weather.had.includes(kind));
  if (!fresh.length) {
    fresh = usual.filter((kind) => kind != weather.had.at(-1));
    weather.had = [];
  }
  const kind = fresh[Math.floor(Math.random() * fresh.length)];
  weather.had.push(kind);
  setWeather(KINDS[kind]);
}

/* ---------- how it changes ---------- */

function tickWeather(dt) {
  if (Date.now() > weather.due) askOutside();
  if ((weather.left -= dt) < 0) makeUp();

  const { now, next } = weather;
  for (const what in now) {
    let target = next[what];
    // the clouds come first, and they stay until it's over
    const fromAbove = ['rain', 'snow', 'storm'];
    if (what == 'cloud' && fromAbove.some((one) => now[one])) target = Math.max(target, now.cloud);
    if (fromAbove.includes(what)) target = clamp(2.5 * (now.cloud - 0.3), 0, target);
    now[what] = still ? next[what] : now[what] + clamp(target - now[what], -dt / 5, dt / 5);
  }
  if (still) return;

  const { time } = state;
  weather.gust = now.wind * (0.62 + 0.24 * Math.sin(time * 0.7) + 0.14 * Math.sin(time * 1.9 + 1));
  weather.blown += dt * (0.004 + 0.05 * now.wind);

  weather.flash = Math.max(0, weather.flash - dt / 0.8);
  if (now.storm > 0.5 && (weather.thunder -= dt) <= 0) {
    weather.flash = 1;
    weather.bolt = [lerp(0.08, 0.92, Math.random()), lerp(0.25, 0.5, Math.random()), Math.random()];
    weather.thunder = lerp(6, 15, Math.random());
  }
}

{
  const kind = new URLSearchParams(location.search).get('weather') ?? '';
  if (STREAM)
    weather.from = 'address'; // stream.js makes up its own
  else if (Object.hasOwn(KINDS, kind)) {
    weather.from = 'address';
    setWeather(KINDS[kind]);
  } else if (SERVER) weather.due = 0;
  else if (!still) weather.left = FIRST;
}

/* ---------- what that does to the scene ---------- */

// How the wind moves things, for everything that grows. "uWind" is how much it sways, which is never nothing,
// and "uLean" is how far it gets pushed over.
const breeze = () =>
  still ? { uWind: 0, uLean: 0 } : { uWind: 1 + 2 * weather.now.wind, uLean: 0.07 * weather.gust };

// How grey the day is. A few clouds don't count.
const greyness = () => ease((weather.now.cloud - 0.45) / 0.5);

// And how much sun is left to cast a shadow.
const sunshine = () => (1 - 0.8 * greyness()) * (1 - weather.now.fog);

// The same as in shaders.js.
function dull(colours, by) {
  const out = [];
  for (let i = 0; i < colours.length; i += 3) {
    const [r, g, b] = colours.slice(i, i + 3);
    const grey = 0.3 * r + 0.59 * g + 0.11 * b;
    out.push(...blend([r, g, b], [0.95 * grey, grey, 1.05 * grey], by * 0.4).map((v) => v * (1 - by * 0.08)));
  }
  return out;
}

const SKIES = [
  {
    cloud: { top: hex('ccd3d6'), low: hex('f1efea') },
    rain: { top: hex('8ba6ba'), low: hex('d3dee4') },
    heat: { top: hex('f8b461'), low: hex('fff1c2') },
  },
  {
    cloud: { top: hex('141f2e'), low: hex('3b4d64') },
    rain: { top: hex('0b1520'), low: hex('2f4157') },
    heat: { top: hex('231a33'), low: hex('765c70') },
  },
];

// The colours of the season under this sky.
function underThisSky(colours, { heat }) {
  const { rain, storm } = weather.now;
  const skies = SKIES[state.dark ? 1 : 0];
  const grey = greyness();
  const dark = 1 - 0.05 * storm;
  const sky = (which) => {
    const cloudy = blend(colours[which], skies.cloud[which], 0.45 * grey);
    const wet = blend(cloudy, skies.rain[which], 0.85 * ease(Math.min(1.4 * rain, grey)));
    return blend(wet, skies.heat[which], 0.7 * heat).map((v) => v * dark);
  };
  const [top, low] = [sky('top'), sky('low')];
  const hill = (which) => {
    const greyed = blend(dull(colours[which], grey), top, 0.22 * grey + 0.16 * Math.min(rain, grey));
    return blend(greyed, blend(top, low, 0.4), 0.4 * heat).map((v) => v * dark);
  };
  return {
    ...colours,
    top,
    low,
    far: hill('far'),
    near: hill('near'),
    sun: blend(colours.sun, low, 0.5 * grey),
  };
}

// What the season on the screen makes of it. The real weather belongs to the real season. In any other one,
// whatever is coming down is rain, or snow in winter, and then there's always some. "winter" is how much of
// that there is, from 0 to 1.
function inThisSeason(winter) {
  const { rain, snow, heat } = weather.now;
  if (weather.from == 'address') return { rain, snow, heat };
  const apart = Math.abs(((state.season - seasonAt(Date.now()) + 6) % 4) - 2);
  const other = weather.from == 'report' ? clamp(apart * 2.5 - 0.5) : 1;
  const wet = Math.max(rain, snow);
  return {
    rain: lerp(rain, wet * (1 - winter), other),
    snow: lerp(snow, Math.max(wet, 0.45) * winter, other),
    heat: heat * (1 - winter),
  };
}

// What there is to say about it, for everybody in your thicket, or nothing. The snow that always falls in winter
// isn't news.
function smallTalk() {
  const { now, seen } = weather;
  const isWet = Math.max(now.rain, now.snow) > 0.15;
  if (isWet && seen.snow > seen.rain) return 'snow';
  if (now.storm > 0.5) return 'storm';
  if (isWet) return 'rain';
  if (seen.heat > 0.3) return 'heat';
  return now.wind > 0.5 ? 'wind' : '';
}

/* ---------- drawing it ---------- */

function drawClouds({ shared, colours }) {
  const { cloud } = weather.now;
  if (cloud < 0.01) return;
  const grey = greyness();
  const white = state.dark ? hex('6d84a6') : [1, 1, 1];
  const light = blend(blend(colours.low, white, 0.62), colours.top, 0.42 * grey);
  const shade = blend(colours.low, colours.top, 0.2 + 0.5 * grey);
  use(gfx.cloud, { ...shared, uLight: light, uShade: shade, uThick: state.dark ? 0.62 : 0.86 });
  gl.bindVertexArray(gfx.nothing);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.ceil(cloud * 9));
}

function drawBolt({ shared }) {
  const { flash, bolt } = weather;
  if (flash < 0.35) return;
  const [x, branch, seed] = bolt;
  const left = ease((flash - 0.35) / 0.4);
  use(gfx.bolt, { ...shared, uWords: view.words, uBolt: [x * view.width, branch, seed, left] });
  gl.bindVertexArray(gfx.nothing);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 62, 4);
}

function drawFog({ shared, colours }, share) {
  const { fog } = weather.now;
  if (fog < 0.01) return;
  const colour = state.dark
    ? blend(colours.low, [0.6, 0.68, 0.8], 0.25)
    : blend(colours.low, [1, 1, 1], 0.45);
  use(gfx.fog, { ...shared, uColour: colour, uFog: fog * share });
  drawSquare();
}

const MOST_DROPS = 420;
const MOST_FLAKES = 420;

function drawFalling({ shared, outside: { rain, snow } }) {
  $('you').classList.toggle('wet', rain > 0.15); // which is when the umbrella goes up
  if (still) return;
  // a phone doesn't need as many
  const wide = clamp(view.width / 1300, 0.36, 1);
  gl.bindVertexArray(gfx.nothing);
  if (rain > 0.01) {
    const most = Math.round(MOST_DROPS * wide);
    use(gfx.drop, {
      ...shared,
      uRain: rain,
      uMost: most,
      uSlant: 0.06 + 0.5 * weather.gust,
      uWords: view.words,
      uColour: state.dark ? [0.72, 0.82, 0.94] : [0.97, 0.99, 1],
    });
    gl.drawArrays(gl.TRIANGLES, 0, 12 * Math.ceil(most * rain));
  }
  if (snow > 0.01) {
    const most = Math.round(MOST_FLAKES * wide);
    use(gfx.flake, { ...shared, uSnow: snow, uMost: most });
    gl.drawArrays(gl.POINTS, 0, Math.ceil(most * snow));
  }
}
