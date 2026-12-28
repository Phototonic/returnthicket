'use strict';

// Colours, the landscape and everything drawn with WebGL.

/* ---------- colours ---------- */

// "9fd3c7 f3dfb2" becomes six numbers from 0 to 1
const hex = (list) =>
  list.split(' ').flatMap((c) => [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255));
const blend = (a, b, t) => a.map((v, i) => lerp(v, b[i % b.length], t));
const tint = (colours, by) => colours.map((v, i) => v * by[i % 3]);

// Spring, summer, autumn, winter.
// The sky runs from "top" down to "low". "via" is only used on the way to the next season.
// Leaves run from shade to light. A quarter of them use "others", such as the green in the blossom.
const YEAR = [
  {
    top: '9fd3c7',
    via: 'f3dfb2',
    low: 'fbf4e1',
    sun: 'ffffff',
    far: 'c3e2c8',
    near: '9ccfa6',
    snow: 0,
    bark: '4a2f3a',
    lit: 'a87f7c',
    leaves: '8a3d62 c9638e f093b2 fbc6d3 fff4f2',
    others: '2f7a55 4f9e5c 86bf62 bfdd7c eef5b4',
  },
  {
    top: 'f3a78d',
    via: 'f1cc96',
    low: 'fdecd8',
    sun: 'fffaf0',
    far: 'f3c3a6',
    near: 'e6a188',
    snow: 0,
    bark: '33222a',
    lit: '98645c',
    leaves: '103830 1b5442 387b4e 82b556 e4ec94',
    others: '143f38 246350 4a8f57 9ac45e f0f2a2',
  },
  {
    top: '8fc4c1',
    via: '9cbece',
    low: 'fbf2de',
    sun: 'fffef6',
    far: 'd9debf',
    near: 'e8c189',
    snow: 0,
    bark: '3a2026',
    lit: '9a5e50',
    leaves: '6e1f2c b03828 e2602d f59a43 ffdc88',
    others: '7a3a1e c2672a ec9836 fbc35a ffeba8',
  },
  {
    top: 'a9b7dc',
    via: 'a4c5d2',
    low: 'f8f3f7',
    sun: 'ffffff',
    far: 'd8def0',
    near: 'f7f8fd',
    snow: 1,
    bark: '38313f',
    lit: '857e95',
    leaves: '5a3a34 7a4d3e 95624a b07b58 c79a74',
    others: '5a3a34 7a4d3e 95624a b07b58 c79a74',
  },
].map((season) =>
  Object.fromEntries(Object.entries(season).map(([k, v]) => [k, typeof v == 'string' ? hex(v) : [v]])),
);

const NIGHT = YEAR.map((day, i) => {
  const winter = i == 3;
  const leafTint = [0.44, 0.62, 0.76];
  return {
    top: blend(hex('0c1a2c'), day.top, 0.05),
    via: blend(hex('0c1a2c'), day.via, 0.05),
    low: blend(hex('41587a'), day.low, 0.06),
    sun: hex('f7f1dd'),
    far: blend(hex(winter ? '54688c' : '2c405b'), day.far, 0.05),
    near: blend(hex(winter ? '8294b8' : '22344c'), day.near, 0.05),
    snow: day.snow,
    bark: tint(day.bark, [0.42, 0.5, 0.62]),
    lit: tint(day.lit, [0.55, 0.68, 0.85]),
    leaves: tint(day.leaves, leafTint),
    others: tint(day.others, leafTint),
  };
});

// The colours at any point in the year: 1.5 is halfway from summer to autumn.
function palette(season, night) {
  const year = night ? NIGHT : YEAR;
  const i = Math.floor(season);
  const t = ease((season - i - 0.25) / 0.5);
  const from = year[((i % 4) + 4) % 4];
  const to = year[(((i + 1) % 4) + 4) % 4];
  if (!t) return from;
  const now = {};
  for (const k in from) now[k] = blend(from[k], to[k], t);
  // straight from pink to teal goes through grey, so bend the sky by way of a pale gold
  now.top = from.top.map((v, i) => {
    const w = to.top[i];
    const middle = 2 * from.via[i] - (v + w) / 2;
    return clamp((1 - t) * (1 - t) * v + 2 * t * (1 - t) * middle + t * t * w);
  });
  return now;
}

/* ---------- WebGL ---------- */

const canvas = $('gl');
const gl = canvas.getContext('webgl2', {
  alpha: false,
  antialias: false,
  depth: false,
  powerPreference: 'high-performance',
});
const gfx = {}; // programs, buffers and pictures, filled in by makeGL()
const SMALL = 768; // size of the small picture of the tree

function program([vertex, fragment]) {
  const id = gl.createProgram();
  const sources = [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ];
  for (const [type, source] of sources) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, `#version 300 es\nprecision highp float;\nprecision highp int;\n${source}`);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(id, shader);
  }
  gl.linkProgram(id);
  if (!gl.getProgramParameter(id, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(id));
  const uniforms = {};
  const count = gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const { name } = gl.getActiveUniform(id, i);
    uniforms[name.replace('[0]', '')] = gl.getUniformLocation(id, name);
  }
  return { id, uniforms };
}

// Switches to a program and fills in its uniforms. Any it doesn't have are skipped,
// so several programs can be handed the same set.
function use({ id, uniforms }, values) {
  gl.useProgram(id);
  for (const name in values) {
    const where = uniforms[name];
    const v = values[name];
    if (!where) continue;
    if (typeof v == 'number') gl.uniform1f(where, v);
    else if (v.length == 2) gl.uniform2fv(where, v);
    else if (v.length == 4) gl.uniform4fv(where, v);
    else gl.uniform3fv(where, v); // one colour, or a list of them
  }
}

// Puts rows of numbers on the graphics card, one row for each thing to draw.
// "sizes" says how a row splits up between the shader's inputs.
function rows(data, sizes, square = true) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  if (square) {
    gl.bindBuffer(gl.ARRAY_BUFFER, gfx.square);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const length = sizes.reduce((a, b) => a + b) * 4;
  let offset = 0;
  sizes.forEach((size, i) => {
    gl.enableVertexAttribArray(i + 1);
    gl.vertexAttribPointer(i + 1, size, gl.FLOAT, false, length, offset);
    gl.vertexAttribDivisor(i + 1, 1);
    offset += size * 4;
  });
  gl.bindVertexArray(null);
  return { vao, buffer, count: (data.length * 4) / length };
}

function drop({ vao, buffer }) {
  gl.deleteVertexArray(vao);
  gl.deleteBuffer(buffer);
}

function makeGL() {
  for (const name in SHADERS) gfx[name] = program(SHADERS[name]);

  gfx.square = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, gfx.square);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gfx.oneSquare = gl.createVertexArray();
  gl.bindVertexArray(gfx.oneSquare);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gfx.nothing = gl.createVertexArray(); // for shaders that work out their own points

  gfx.sprites = gl.createTexture();
  gfx.small = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, gfx.small);
  gl.texStorage2D(gl.TEXTURE_2D, 9, gl.RGBA8, SMALL, SMALL);
  smoothTexture();
  gfx.smallFrame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, gfx.smallFrame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, gfx.small, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const random = seeded(4);
  const blades = [];
  for (let i = 0; i < 900; i++) {
    const w = random();
    blades.push(random(), 5 + 15 * random() ** 2.4, (random() - 0.5) * 0.9, 0.5 + 0.45 * random());
  }
  gfx.blades = rows(Float32Array.from(blades), [4], false);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
}

function smoothTexture() {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

function loadTree(tree) {
  tree.gl = {
    back: rows(tree.back, [3, 4, 4]),
    branches: rows(tree.branches, [3, 3, 4, 1]),
    front: rows(tree.front, [3, 4, 4]),
    spots: rows(tree.spots, [4], false),
  };
  return tree;
}

const dropTree = (tree) => tree && Object.values(tree.gl).forEach(drop);

const drawRows = ({ vao, count }) => {
  gl.bindVertexArray(vao);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
};
const drawSquare = () => {
  gl.bindVertexArray(gfx.oneSquare);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
};

/* ---------- the planes, the car and the house ---------- */

const [PLANE, CAR, HOUSE, JET] = [0, 1, 2, 3];
const SPRITES = [
  { width: 76, height: 24, zoom: 3.2 },
  { width: 78, height: 32, zoom: 3.2 },
  { width: 60, height: 60, zoom: 4 },
  { width: 76, height: 24, zoom: 3.2 },
];
const flies = (which) => which == PLANE || which == JET;

// They're drawn once, side by side on one sheet, and again if the page goes dark.
function drawSprites() {
  const sheet = document.createElement('canvas');
  sheet.width = 256 * SPRITES.length;
  sheet.height = 256;
  const pen = sheet.getContext('2d');
  const fill = (path, colour) => {
    pen.fillStyle = colour;
    pen.fill(new Path2D(path));
  };
  const goTo = (which) => {
    const { width, height, zoom } = SPRITES[which];
    pen.setTransform(zoom, 0, 0, zoom, which * 256 + (256 - width * zoom) / 2, (256 - height * zoom) / 2);
  };
  const body = state.dark ? '#0a1524' : '#2b2f3a';
  const windows = state.dark ? '#ffcf8a' : '#fdf3e4';
  const paint = state.dark ? '#e8eefb' : '#fff';

  goTo(PLANE);
  fill(
    'M74 14c0-3-6-5-13-5H46L30 0h-5l8 9H15L7 2H3l3 10c0 3 4 4 9 4h18l-10 8h6l19-8h13c7 0 13 1 13-2z',
    paint,
  );

  // a private one, with its engines at the back and a tail like a T
  goTo(JET);
  fill(
    'M75 15.4c-1-2.6-7-4.9-14-4.9H22L14 1.6h3.6L16 0H1l2.4 1.6h3.4L11 12c2 3 6 4.6 12 4.6h14L25 23l-1 1h5l17-7.4h17c7 0 12.4-.2 12-1.2z',
    paint,
  );
  fill('M15 6.6h11.4c1.6 0 2.6.9 2.6 2.1s-1 2.1-2.6 2.1H16z', paint);

  goTo(CAR);
  fill(
    'M4 25c-2 0-3-1-3-3v-6c0-3 1.6-5 5-5.6l7-1.2 8-6.6C23 1 25 .5 28 .5h13c3.5 0 6 .8 8.4 2.8l7.6 6.4 13 2.3c4.6.9 7 3 7 6.6V22c0 2-1 3-3 3z',
    body,
  );
  fill('M17.5 9.2l6.4-5.2c1-.8 2-1.1 3.5-1.1H33v6.3zM36 2.9h5c2.5 0 4 .5 5.6 1.9l5 4.4H36z', windows);
  fill('M19 18.5a6.5 6.5 0 1 0 .01 0zM59 18.5a6.5 6.5 0 1 0 .01 0z', body);
  fill('M19 22.5a2.5 2.5 0 1 0 .01 0zM59 22.5a2.5 2.5 0 1 0 .01 0z', windows);

  goTo(HOUSE);
  fill('M40 3h8v16h-8zM30 6 2 30l2.6 3L8 30.2V60h44V30.2L55.4 33 58 30z', body);
  fill('M16 35h9v11h-9zM35 35h9v11h-9z', windows);

  gl.bindTexture(gl.TEXTURE_2D, gfx.sprites);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
  gl.generateMipmap(gl.TEXTURE_2D);
  smoothTexture();
}

// "back" is for planes that fly from right to left, which would be upside down otherwise.
function stamp(which, x, y, size, angle, back) {
  const { width, height, zoom } = SPRITES[which];
  const side = (256 * size) / (width * zoom);
  if (!flies(which)) y += (side * (1 - (height * zoom) / 256)) / 2; // stand it on the ground
  gl.bindTexture(gl.TEXTURE_2D, gfx.sprites);
  use(gfx.stamp, {
    uRes: [view.width, view.height],
    uAt: [x, y, side, back ? -side : side],
    uPart: [which / SPRITES.length, 1 / SPRITES.length, 1, flies(which) ? 1 : 0],
    uAngle: angle,
  });
  drawSquare();
}

/* ---------- where everything goes ---------- */

// These three match LAND in shaders.js.
const groundY = (x) => {
  const k = (x / view.width) * 2 - 1;
  return view.ground + view.dip * k * k;
};
const farY = (x) => {
  const k = x / view.width;
  return view.ground * (0.795 - 0.062 * Math.sin(k * 3.3 + 0.9) - 0.01 * Math.sin(k * 8 + 2));
};
const nearY = (x) => {
  const k = x / view.width;
  return view.ground * (0.885 - 0.05 * Math.sin(k * 2.9 + 3.9));
};

const trailAt = ({ x, y }, t) => {
  const [start, end, bow] = y;
  return [lerp(x[0], x[1], t), lerp(start, end, t) - bow * 4 * t * (1 - t)];
};

// A sky full of private jets: how low each one starts and ends, from 0 to 1, and whether it goes back.
const JET_PATHS = [
  [0.95, 0.1],
  [0.3, 0.72, true],
  [0.42, 0.02],
  [0.98, 0.28, true],
  [0.12, 0.6],
  [0.7, 0, true],
  [0.66, 0.46],
  [0.04, 0.9, true],
];
const GAP = 0.33; // between one and the next, as a share of the way across

// How many trees to draw. The first 500 are one for one. After that small ones thicken the forest, and
// a million of them is a hint.
const MOST = 500;
const FILLERS = 600;
const shown = (count) =>
  Math.min(count, MOST + FILLERS * (Math.log(Math.max(count, MOST) / MOST) / Math.log(2000)));

function layout() {
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (width * height * dpr ** 2 > 3.6e6) dpr = Math.sqrt(3.6e6 / (width * height)); // go easy on big screens
  Object.assign(view, { width, height, dpr });
  for (const c of [canvas, ink]) {
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
  }

  const sentence = $('head').getBoundingClientRect();
  const words = sentence.bottom - stage.getBoundingClientRect().top;
  const dip = clamp(width * 0.022, 8, 30);
  const ground = Math.max(120, height - panel.offsetHeight - dip - 4);
  // there's room for about 22 m, or for a 16 m tree under the words if that's tighter
  const scale = Math.min(ground / 22, Math.max(ground * 0.5, ground - words - 12) / 16.3);
  const title = [width / 2, 0, Math.min(width, sentence.width + 60) / 2, words + 10];
  Object.assign(view, { words, dip, ground, scale, title });

  const narrow = width < 700;
  const r = clamp(Math.min(width * 0.036, ground * 0.085), 20, 46);
  view.sun = narrow
    ? [width * 0.13, words + r + 18, r]
    : [width * 0.21, Math.max(ground * 0.4, words + r * 0.8), r];
  const sun = $('sun').style;
  sun.width = sun.height = `${r * 2}px`;
  sun.transform = `translate(${view.sun[0] - r}px,${view.sun[1] - r}px)`;
  $('dot').style.transform = `translate(${width / 2}px,${ground - 1}px)`;

  const thick = clamp(width * 0.02, 12, 24);
  const houseX = width * (narrow ? 0.13 : 0.105);
  const houseSize = clamp(scale * 2.3, 40, 66);
  const houseY = nearY(houseX) + houseSize * 0.1;
  view.house = [houseX, houseY, houseSize];
  const across = [-40, width + 40];
  const low = ground * 0.7;
  const high = Math.max(ground * 0.24, words * 0.86);
  const road = [
    nearY(0) - 5,
    nearY(width) - 5,
    (nearY(0) + nearY(width)) / 2 - nearY(width / 2),
    thick * 2.4,
  ];
  const smoke = [houseY - houseSize * 0.98, Math.max(ground * 0.22, words * 0.9), ground * 0.1, thick * 1.7];
  view.trails = {
    fly: [{ x: across, y: [low, high, ground * 0.07, thick], wait: 0 }],
    drive: [{ x: across, y: road, wait: 0 }],
    live: [{ x: [houseX + houseSize * 0.235, width + 60], y: smoke, wait: 0 }],
    jets: JET_PATHS.map(([start, end, back], i) => ({
      x: back ? [across[1], across[0]] : across,
      y: [lerp(high, low, start), lerp(high, low, end), ground * 0.05, thick * 0.8],
      wait: i * GAP,
      back,
    })),
  }[state.what];

  // the extra trees: a few close by first, then the hills fill up
  const close = [
    [0.2, 0.44],
    [0.83, 0.4],
    [0.36, 0.3],
    [0.66, 0.28],
    [0.07, 0.5],
    [0.95, 0.48],
    [0.5, 0.24],
  ];
  const random = seeded(21);
  const spots = [];
  for (let i = 0; i < MOST - 1 + FILLERS; i++) {
    const across = (0.5 + (i + 1) * 0.7548776662) % 1; // spreads them out evenly without looking planned
    const onNearHill = random() < 0.52;
    let x, y, size, haze;
    if (i < close.length || onNearHill) {
      size = i < close.length ? close[i][1] : lerp(0.17, i < MOST ? 0.42 : 0.23, random() ** 1.7);
      x = (i < close.length ? close[i][0] : lerp(-0.04, 1.04, across)) * width;
      const t = clamp((size - 0.17) / 0.36);
      y = lerp(nearY(x) + 3, groundY(x) + 2, t);
      haze = lerp(0.56, 0.2, t);
    } else {
      size = lerp(0.075, 0.125, random());
      x = lerp(-0.03, 1.03, across) * width;
      y = farY(x) + 3 + random() * ground * 0.045;
      haze = 0.7;
    }
    spots.push([x, y, size, haze, i, random()]);
  }
  const group = (test) =>
    rows(
      Float32Array.from(
        spots
          .filter(test)
          .sort((a, b) => a[2] - b[2])
          .flat(),
      ),
      [4, 2],
    );
  if (view.copies) Object.values(view.copies).forEach(drop);
  view.copies = { far: group((s) => s[2] < 0.13), near: group((s) => s[2] >= 0.13) };
}

/* ---------- drawing it all ---------- */

// on: { size, at: [x, y, scale], dpr, small }, which is either the page or the small picture
function drawTree(tree, growth, colours, on, { wind = still ? 0 : 1, turn = 0, blow = 0 } = {}) {
  const shared = {
    uRes: on.size,
    uDpr: on.dpr,
    uPlace: [...on.at, tree.height],
    uGrown: Math.max(growth, 1e-5) ** 0.32,
    uSize: Math.max(growth, 1e-4) ** 0.3,
    uTime: state.time,
    uWind: wind,
    uTurn: turn,
    uBlow: blow,
  };
  const season = ((state.season % 4) + 4) % 4;
  const [spring, summer, autumn] = state.dark ? NIGHT : YEAR;
  const nearAutumn = 1 - Math.abs(season - 2) * 1.6;
  const nearSpring = 1 - Math.min(season, 4 - season) * 1.6;
  const leaves = {
    ...shared,
    uSeason: season,
    uSpring: spring.leaves,
    uSummer: summer.leaves,
    uAutumn: autumn.leaves,
    uSpringOther: spring.others,
    uSummerOther: summer.others,
    uAutumnOther: autumn.others,
    uSmallest: on.small ? 1.7 : 1.5,
    uFall: !still && Math.max(nearAutumn, nearSpring) > 0.2 ? 1 : 0, // the odd leaf or petal drifts down
  };
  use(gfx.leaf, leaves);
  drawRows(tree.gl.back);
  use(gfx.wood, {
    ...shared,
    uThinnest: on.small ? 0.45 : 0.36,
    uSnow: colours.snow[0],
    uFade: 1 - ease(blow * 1.6 - 0.1),
    uBark: colours.bark,
    uLit: colours.lit,
    uWhite: state.dark ? [0.78, 0.84, 0.95] : [1, 1, 1],
  });
  drawRows(tree.gl.branches);
  use(gfx.leaf, leaves);
  drawRows(tree.gl.front);
}

// Keeps a small picture of the tree up to date, for its shadow and all the extra trees.
// While the tree is growing that's at most ten times a second.
function smallPicture(tree, colours) {
  const margin = 0.04 * tree.height + 0.3;
  const box = [tree.left - margin, tree.right + margin, -0.02 * tree.height, tree.top + margin];
  const width = box[1] - box[0];
  const height = box[3] - box[2];
  const scale = Math.min(SMALL / width, SMALL / height);
  const wanted = [tree.id, state.growth.toFixed(3), state.season.toFixed(2), state.dark].join();
  if (wanted != state.small && (state.growth >= 1 || state.time - state.smallAt > 0.1)) {
    state.small = wanted;
    state.smallAt = state.time;
    gl.bindFramebuffer(gl.FRAMEBUFFER, gfx.smallFrame);
    gl.viewport(0, 0, SMALL, SMALL);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const at = [-box[0] * scale, SMALL + box[2] * scale, scale];
    drawTree(tree, state.growth, colours, { size: [SMALL, SMALL], at, dpr: 1, small: true }, { wind: 0 });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, gfx.small);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  return { box, used: [(width * scale) / SMALL, (height * scale) / SMALL] };
}

function render() {
  const { width, height, dpr, ground, scale, copies } = view;
  const { tree, old, what, dark, head } = state;
  const colours = palette(state.season, dark);
  const size = [width, height];
  const shared = {
    uRes: size,
    uGround: ground,
    uDip: view.dip,
    uDpr: dpr,
    uTime: state.time,
    uWind: still ? 0 : 1,
  };
  const small = tree && smallPicture(tree, colours);
  const placeOf = (t) => [width / 2 + t.x * scale, ground - t.y * scale, scale];
  gl.viewport(0, 0, canvas.width, canvas.height);

  const sky = {
    ...shared,
    uNight: dark ? 1 : 0,
    uSun: view.sun,
    uTop: colours.top,
    uLow: colours.low,
    uSunColour: colours.sun,
    uFar: colours.far,
    uTitle: view.title,
  };
  use(gfx.sky, { ...sky, uAmount: 9 });
  drawSquare();

  // the plane or the jets, and whatever trails there are
  const { trails } = view;
  const inTheSky = what == 'fly' || what == 'jets';
  const moving = (at) => at > 0 && at < 1.12;
  const vapour = dark ? [0.8, 0.86, 0.95] : [1, 1, 1];
  const smoke = dark ? [0.6, 0.6, 0.68] : blend([0.4, 0.3, 0.34], colours.top, 0.22);
  // they're soaked up one after the other
  const paidOf = (i) => clamp(state.paid * trails.length - i);
  const trailOf = (i) => ({
    uTrail: trails[i].y,
    uTrailX: trails[i].x,
    uPaid: paidOf(i),
    uColour: inTheSky ? vapour : smoke,
  });
  trails.forEach((trail, i) => {
    const at = Math.min(1.3, head - trail.wait);
    if (inTheSky && moving(at)) {
      const [x, y] = trailAt(trail, at);
      const [nextX, nextY] = trailAt(trail, at + 0.01);
      stamp(what == 'fly' ? PLANE : JET, x, y, 38, Math.atan2(nextY - y, nextX - x), trail.back);
    }
    if (at <= 0 || paidOf(i) > 0.999) return;
    use(gfx.trail, {
      ...shared,
      ...trailOf(i),
      uHead: at,
      uAmount: { fly: 1, drive: 0.5, live: 0.62, jets: 0.9 }[what],
      uSmoke: what == 'live' ? 1 : 0,
      uHaze: what == 'drive' ? 1 : 0,
    });
    gl.bindVertexArray(gfx.nothing);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 194);
  });

  // the hills, with the extra trees on them
  const shade = tint(colours.near, [0.55, 0.52, 0.62]);
  const plant = (group, haze) => {
    if (!tree || state.extra < 0.01) return;
    const halfWidth = (small.box[1] - small.box[0]) * 0.5 * scale;
    use(gfx.copyShadow, { ...shared, uShow: state.extra, uWide: halfWidth, uDark: shade });
    drawRows(group);
    gl.bindTexture(gl.TEXTURE_2D, gfx.small);
    const picture = { uBox: small.box, uUsed: small.used, uScale: scale };
    use(gfx.copy, { ...shared, ...picture, uShow: state.extra, uHaze: haze });
    drawRows(group);
  };
  plant(copies.far, colours.far);
  use(gfx.hill, { ...shared, uNear: colours.near, uLow: colours.low });
  drawSquare();
  if (what == 'live') stamp(HOUSE, ...view.house, 0);
  if (what == 'drive' && moving(head)) {
    const x = trailAt(trails[0], head)[0] + 14;
    const long = clamp(scale * 1.9, 34, 54);
    stamp(CAR, x, nearY(x) + long * 0.05, long, Math.atan2(nearY(x + 4) - nearY(x - 4), 8));
  }
  if (tree) {
    const x = width / 2 + tree.x * scale;
    gl.bindTexture(gl.TEXTURE_2D, gfx.small);
    const at = [x, groundY(x) + 3, scale, 0.13];
    use(gfx.shadow, { ...shared, uBox: small.box, uUsed: small.used, uAt: at, uDark: shade, uAmount: 0.34 });
    drawSquare();
  }
  plant(copies.near, colours.near);

  // the tree itself, and the last one if it's still blowing away
  if (old) drawTree(old, state.oldGrowth, colours, { size, at: placeOf(old), dpr }, { blow: state.blow });
  if (tree) {
    const turn = still ? 0 : 0.1 * Math.sin(state.time * 0.23) + state.turn;
    drawTree(tree, state.growth, colours, { size, at: placeOf(tree), dpr }, { turn });
    if (state.flow > 0.01) {
      const place = { uPlace: [...placeOf(tree), tree.height], uSize: Math.max(state.growth, 1e-4) ** 0.3 };
      const nextUp = Math.min(trails.length - 1, Math.floor(state.paid * trails.length));
      use(gfx.speck, {
        ...shared,
        ...trailOf(nextUp),
        ...place,
        uFlow: state.flow,
        uColour: inTheSky ? [1, 1, 1] : smoke,
      });
      gl.bindVertexArray(tree.gl.spots.vao);
      gl.drawArraysInstanced(gl.POINTS, 0, 1, tree.gl.spots.count);
    }
  }
  if (state.mist > 0.01) {
    use(gfx.sky, { ...sky, uAmount: state.mist * 0.86 });
    drawSquare();
  }

  // the ground, the grass and the weather
  const soil = hex(dark ? '0c1a18' : '17302b');
  use(gfx.front, { ...shared, uColour: soil });
  drawSquare();
  const snow = colours.snow[0];
  use(gfx.grass, { ...shared, uColour: soil, uTall: lerp(1, 0.5, snow) });
  gl.bindVertexArray(gfx.blades.vao);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 5, Math.min(900, Math.round(width * 0.62)));
  if (snow > 0.02 && !still) {
    use(gfx.flake, { ...shared, uSnow: snow });
    gl.bindVertexArray(gfx.nothing);
    gl.drawArrays(gl.POINTS, 0, Math.round(clamp(width / 7, 60, 190)));
  }
}
