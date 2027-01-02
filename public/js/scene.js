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
  },
].map((season) =>
  Object.fromEntries(Object.entries(season).map(([k, v]) => [k, typeof v == 'string' ? hex(v) : [v]])),
);

const NIGHT = YEAR.map((day, i) => {
  const winter = i == 3;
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
  };
});

// What all the trees look like, ready for the graphics card. The looks themselves are in natives.js.
const clothes = {};

const lookOf = (name) => {
  const { like, ...own } = LOOKS[name];
  return like ? { ...lookOf(like), ...own } : own;
};

function clothe(name) {
  const names = ['spring', 'summer', 'autumn', 'winter'];
  const look = lookOf(name);
  const { leaf, others = 0.26, petals = {}, marks = ['000000', 1, 1, 0, 0], tend = [0, 0] } = look;
  const [kind, size, share, width] = leaf;
  const leaves = names.flatMap((name) => (look[name] ?? look.always ?? look.autumn).flatMap(hex));
  const isPetal = (bit) => names.map((name) => ((petals[name] ?? 0) & bit ? 1 : 0));
  const [mark, ...often] = marks;
  Object.assign(clothes, {
    look: name,
    palm: look.palm,
    drawing: SILHOUETTES[look.shape],
    uKind: LEAF[kind],
    uLeaf: [size, share, width, others],
    uTend: tend,
    uEvergreen: look.evergreen ? 1 : 0,
    uLoose: look.tight ? 0 : 1,
    uBloom: isPetal(1),
    uBloomOther: isPetal(2),
    uStout: look.stout ?? [0, 0],
    uSlow: look.palm ? 0.45 : 1.9, // a palm is as thick as it gets before it goes up
    uMarks: often,
    day: { leaves, mark: hex(mark), bark: look.bark && hex(look.bark), twig: look.twig && hex(look.twig) },
  });
  const { day } = clothes;
  clothes.night = {
    leaves: tint(leaves, look.moon ?? [0.44, 0.62, 0.76]),
    mark: tint(day.mark, [0.42, 0.5, 0.62]),
    bark: day.bark && [
      ...tint(day.bark.slice(0, 3), [0.42, 0.5, 0.62]),
      ...tint(day.bark.slice(3), [0.55, 0.68, 0.85]),
    ],
    twig: day.twig && tint(day.twig, [0.48, 0.6, 0.74]),
  };
}
clothe(NATIVE.look);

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
const MOST_FLOWERS = 60; // under one tree

// Starts to put a program together. Browsers can do several at a time, as long as nobody asks how it's going.
function program([vertex, fragment]) {
  const id = gl.createProgram();
  const sources = [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ];
  const shaders = sources.map(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, `#version 300 es\nprecision highp float;\nprecision highp int;\n${source}`);
    gl.compileShader(shader);
    gl.attachShader(id, shader);
    return shader;
  });
  gl.linkProgram(id);
  return { id, shaders };
}

// Waits until it's done.
function finish({ id, shaders }) {
  if (!gl.getProgramParameter(id, gl.LINK_STATUS))
    throw Error([gl.getProgramInfoLog(id), ...shaders.map((one) => gl.getShaderInfoLog(one))].join('\n'));
  const uniforms = {};
  const count = gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const { name, type } = gl.getActiveUniform(id, i);
    uniforms[name.replace('[0]', '')] = { where: gl.getUniformLocation(id, name), type };
  }
  return { id, uniforms };
}

// Switches to a program and fills in its uniforms. Any it doesn't have are skipped,
// so several programs can be handed the same set.
function use({ id, uniforms }, values) {
  gl.useProgram(id);
  for (const name in values) {
    if (!uniforms[name]) continue;
    const { where, type } = uniforms[name];
    const v = values[name];
    if (type == gl.FLOAT) gl.uniform1f(where, v);
    else if (type == gl.FLOAT_VEC2) gl.uniform2fv(where, v);
    else if (type == gl.FLOAT_VEC3) gl.uniform3fv(where, v);
    else gl.uniform4fv(where, v);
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
  for (const name in SHADERS) gfx[name] = finish(gfx[name]);

  gfx.square = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, gfx.square);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gfx.oneSquare = gl.createVertexArray();
  gl.bindVertexArray(gfx.oneSquare);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gfx.nothing = gl.createVertexArray(); // for shaders that work out their own points

  gfx.sprites = gl.createTexture();
  gfx.small = makeSheet(SMALL, 10);

  const random = seeded(4);
  const blades = [];
  for (let i = 0; i < 900; i++) {
    const w = random();
    blades.push(random(), 5 + 15 * random() ** 2.4, (random() - 0.5) * 0.9, 0.5 + 0.45 * random());
  }
  gfx.blades = rows(Float32Array.from(blades), [4], false);
  // flowers come up on both sides in turn, further and further from the trunk
  const flowers = [];
  for (let i = 0; i < MOST_FLOWERS; i++) {
    const far = 0.16 + 0.085 * i ** 0.85 * (0.8 + 0.4 * random());
    flowers.push(i % 2 ? far : -far, 0.13 + 0.12 * random(), i, random());
  }
  gfx.flowers = rows(Float32Array.from(flowers), [4]);
  gfx.bed = flowers; // for whoever wants to land on one

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
}

function smoothTexture() {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

// An empty, see-through picture to draw small trees on. "sizes" is how many versions of it are kept, each
// half the size of the last. With several trees on it that's only a few, or they'd run together.
function makeSheet(side, sizes) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, sizes, gl.RGBA8, side, side);
  smoothTexture();
  const frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { texture, frame, side };
}

function dropSheet({ texture, frame }) {
  gl.deleteTexture(texture);
  gl.deleteFramebuffer(frame);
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

// A frame is for when there are no words around the scene: how big that is, in pixels, how much room to leave
// at the top, and how high the soil is at the bottom. See telly.js and the wallpaper in share.js.
function layout(frame = telly.frame()) {
  const { width, height } = frame ?? { width: stage.clientWidth, height: stage.clientHeight };
  let dpr = frame?.dpr ?? Math.min(window.devicePixelRatio || 1, 2);
  const most = frame?.dpr ? 1.6e7 : 3.6e6; // go easy on big screens, unless it's only for one picture
  if (width * height * dpr ** 2 > most) dpr = Math.sqrt(most / (width * height));
  Object.assign(view, { width, height, dpr });
  for (const c of [canvas, ink]) {
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
  }

  const sentence = $('head').getBoundingClientRect();
  const words = frame?.top ?? sentence.bottom - stage.getBoundingClientRect().top;
  const dip = clamp(width * 0.022, 8, 30);
  const ground = Math.max(120, height - (frame?.soil ?? panel.offsetHeight) - dip - 4);
  // there's room for about 22 m, or for a 16 m tree under the words if that's tighter
  const scale = Math.min(ground / 22, Math.max(ground * 0.5, ground - words - 12) / 16.3);
  const title = [width / 2, 0, ...(frame ? [1, 1] : [Math.min(width, sentence.width + 60) / 2, words + 10])];
  Object.assign(view, { words, dip, ground, scale, title });

  const narrow = width < 700;
  const r = clamp(Math.min(width * 0.036, ground * 0.085), 20, 46);
  view.sun = narrow
    ? [width * 0.13, words + r + 18, r]
    : [width * 0.21, Math.max(ground * 0.4, words + r * 0.8), r];
  const sun = $('sun').style;
  sun.width = sun.height = `${r * 2}px`;
  sun.transform = `translate(${view.sun[0] - r}px,${view.sun[1] - r}px)`;
  stage.style.setProperty('--sun', `${view.sun[1]}px`);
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
  const rising = [houseY - houseSize * 0.98, Math.max(ground * 0.22, words * 0.9), ground * 0.1, thick * 1.7];
  view.flight = { x: across, y: [low, high, ground * 0.07, thick], wait: 0 };
  view.trails = {
    fly: [view.flight],
    drive: [{ x: across, y: road, wait: 0 }],
    live: [{ x: [houseX + houseSize * 0.235, width + 60], y: rising, wait: 0 }],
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
  if (view.copies) Object.values(view.copies).forEach(drop);
  Object.assign(view, { spots, copies: arrange(spots) });
}

// Gets extra trees ready to draw: the ones on the far hill, and the ones on the near hill. The smallest
// go first, because those are the furthest away. pictureOf says which picture each one uses.
function arrange(spots, pictureOf = () => 0) {
  const group = (test) => {
    const chosen = spots.filter(test).sort((a, b) => a[2] - b[2]);
    return rows(Float32Array.from(chosen.flatMap((spot) => [...spot, pictureOf(spot[4])])), [4, 3]);
  };
  return { far: group((s) => s[2] < 0.13), near: group((s) => s[2] >= 0.13) };
}

/* ---------- drawing a tree ---------- */

// on: { size, at: [x, y, scale], dpr, small }, which is either the page or a small picture
function drawTree(tree, growth, colours, on, { turn = 0, blow = 0, lean = 0 } = {}) {
  // the small ones hold still, and get their weather when they're put on the hills
  const shared = {
    ...(on.small ? { uWind: 0, uLean: 0, uDull: 0 } : { ...breeze(), uDull: greyness() }),
    uRes: on.size,
    uDpr: on.dpr,
    uPlace: [...on.at, tree.height],
    uTrunk: (tree.trunk / 200) * 1.5, // like in tree.js
    uGrown: Math.max(growth, 1e-5) ** 0.32,
    uSize: Math.max(growth, 1e-4) ** 0.3,
    uTime: state.time,
    uTurn: turn,
    uBlow: blow,
  };
  shared.uLean += lean;
  const season = ((state.season % 4) + 4) % 4;
  const nearAutumn = 1 - Math.abs(season - 2) * 1.6;
  const nearSpring = 1 - Math.min(season, 4 - season) * 1.6;
  const wear = clothes[state.dark ? 'night' : 'day'];
  Object.assign(shared, clothes, {
    uSnow: colours.snow[0],
    uWhite: state.dark ? [0.78, 0.84, 0.95] : [1, 1, 1],
  });
  // whatever the bark is like, it takes on a little of the season
  const bark = wear.bark
    ? blend(wear.bark, [...colours.bark, ...colours.lit], 0.2)
    : [...colours.bark, ...colours.lit];
  const leaves = {
    ...shared,
    uSeason: season,
    uColours: wear.leaves,
    uSmallest: on.small ? 1.7 : 1.5,
    // the odd leaf or petal drifts down, and an evergreen loses a few of them all year round
    uFall:
      still || !clothes.uLoose ? 0 : clothes.uEvergreen ? 0.3 : +(Math.max(nearAutumn, nearSpring) > 0.2),
  };
  use(gfx.leaf, leaves);
  drawRows(tree.gl.back);
  use(gfx.wood, {
    ...shared,
    uThinnest: on.small ? 0.45 : 0.36,
    uFade: 1 - ease(blow * 1.6 - 0.1),
    uBark: bark.slice(0, 3),
    uLit: bark.slice(3),
    uTwig: wear.twig ?? bark.slice(0, 3),
    uMark: wear.mark,
  });
  drawRows(tree.gl.branches);
  use(gfx.leaf, leaves);
  drawRows(tree.gl.front);
}

// The edges of a tree at any size, in metres from its foot: left, right, bottom, top. "spare" is how much
// room that leaves around it, for the leaves.
function boxAround(tree, growth) {
  const grown = growth ** 0.32; // these two match drawTree
  const size = growth ** 0.3;
  let { left, right, top } = tree;
  if (growth < 1) {
    left = right = top = 0;
    const { branches } = tree;
    for (let i = 0; i < branches.length; i += 11) {
      const [start, end] = [branches[i + 8], branches[i + 9]];
      if (start >= grown) continue;
      const t = Math.min(1, (grown - start) / Math.max(end - start, 1e-4));
      const x = lerp(branches[i], branches[i + 3], t);
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.max(top, lerp(branches[i + 1], branches[i + 4], t));
    }
  }
  [left, right, top] = [left, right, top].map((edge) => edge * size);
  const [big] = clothes.uLeaf;
  const spare = 0.04 * tree.height * size + 0.3 * Math.max(1, big);
  if (clothes.palm) {
    // its leaves reach far beyond anything that counts as a branch
    for (const leaves of [tree.back, tree.front])
      for (let i = 0; i < leaves.length; i += 11) {
        if (leaves[i + 3] > grown || leaves[i + 4] + 0.05 < grown) continue;
        const far = leaves[i + 5] * big * lerp(0.8, 1, size) * 1.2 - spare;
        left = Math.min(left, leaves[i] * size - far);
        right = Math.max(right, leaves[i] * size + far);
        top = Math.max(top, leaves[i + 1] * size + far);
      }
  }
  const box = [left - spare, right + spare, -0.02 * tree.height * size, top + spare];
  return { box, spare };
}

// Draws a small picture of a tree into a square on a sheet. The square is x, y and size, in pixels from
// the bottom left. "part" is how much of the sheet the tree takes up, as shares: left, bottom, right, top.
function drawSmall({ frame, side }, [x, y, room], tree, growth, colours) {
  const { box } = boxAround(tree, growth);
  const width = box[1] - box[0];
  const height = box[3] - box[2];
  const scale = room / Math.max(width, height);
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.viewport(x, y, room, room);
  gl.enable(gl.SCISSOR_TEST);
  gl.scissor(x, y, room, room);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  const at = [-box[0] * scale, room + box[2] * scale, scale];
  drawTree(tree, growth, colours, { size: [room, room], at, dpr: 1, small: true });
  gl.disable(gl.SCISSOR_TEST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const part = [x, y, x + width * scale, y + height * scale].map((v) => v / side);
  return { box, part };
}

function finishSheet({ texture }) {
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.generateMipmap(gl.TEXTURE_2D);
}

// Keeps a small picture of the tree up to date, for its shadow and all the extra trees.
// While the tree is growing that's at most ten times a second.
function smallPicture(tree, colours) {
  const wanted = [tree.id, state.growth.toFixed(3), state.season.toFixed(2), state.dark].join();
  if (wanted != state.small && (state.growth >= 1 || state.time - state.smallAt > 0.1)) {
    state.small = wanted;
    state.smallAt = state.time;
    gfx.small.picture = drawSmall(gfx.small, [0, 0, SMALL], tree, state.growth, colours);
    finishSheet(gfx.small);
  }
  return gfx.small.picture;
}

/* ---------- the parts that both pages share ---------- */

// Everything about this moment that more than one part needs.
function moment() {
  const { width, height, dpr, ground, dip, sun, title } = view;
  const season = palette(state.season, state.dark);
  const outside = inThisSeason(season.snow[0]);
  weather.seen = outside;
  const colours = underThisSky(season, outside);
  const shared = {
    ...breeze(),
    uRes: [width, height],
    uGround: ground,
    uDip: dip,
    uDpr: dpr,
    uTime: state.time,
    uCloud: weather.now.cloud,
    uHeat: outside.heat,
    uDull: greyness(),
    uBlown: weather.blown,
    uFlash: weather.flash,
  };
  const sky = {
    ...shared,
    uNight: state.dark ? 1 : 0,
    uMoon: moonlight(Date.now()),
    uStar: state.star?.line ?? [0, 0, 0, 0],
    uStarGone: state.star?.gone ?? 0,
    uSun: sun,
    uTop: colours.top,
    uLow: colours.low,
    uSunColour: colours.sun,
    uFar: colours.far,
    uTitle: title,
  };
  return { colours, shared, sky, outside, shade: tint(colours.near, [0.55, 0.52, 0.62]) };
}

function drawSky(now) {
  gl.viewport(0, 0, canvas.width, canvas.height);
  use(gfx.sky, { ...now.sky, uAmount: 9 });
  drawSquare();
  drawClouds(now);
  drawBolt(now);
}

function drawHill({ shared, colours }) {
  use(gfx.hill, { ...shared, uNear: colours.near, uLow: colours.low });
  drawSquare();
}

// Extra trees. "show" is how many of them, and the last one can be part of the way up.
function drawCopies(group, { sheet, pictures, scale, show }, haze, { shared, shade }) {
  if (show < 0.01 || !group.count) return;
  const copies = {
    ...shared,
    uBox: pictures.flatMap(({ box }) => box),
    uPart: pictures.flatMap(({ part }) => part),
    uScale: scale,
    uShow: show,
  };
  use(gfx.copyShadow, { ...copies, uDark: shade, uAmount: 0.42 * sunshine() });
  drawRows(group);
  gl.bindTexture(gl.TEXTURE_2D, sheet.texture);
  use(gfx.copy, { ...copies, uHaze: haze });
  drawRows(group);
}

// The long shadow of a tree with its foot at x.
function drawShadow(sheet, { box, part }, x, scale, { shared, shade }) {
  gl.bindTexture(gl.TEXTURE_2D, sheet.texture);
  const at = [x, groundY(x) + 3, scale, 0.13];
  const amount = 0.34 * sunshine();
  use(gfx.shadow, { ...shared, uBox: box, uPart: part, uAt: at, uDark: shade, uAmount: amount });
  drawSquare();
}

// What a plane, a car or a chimney leaves behind. "along" is how far the front of it has come, 0 to 1,
// and "paid" how much of it has gone again.
const vapour = () => ({ colour: state.dark ? [0.8, 0.86, 0.95] : [1, 1, 1], amount: 1 });
const smoke = ({ colours }) => (state.dark ? [0.6, 0.6, 0.68] : blend([0.4, 0.3, 0.34], colours.top, 0.22));

const lineOf = ({ x, y }, paid) => ({ uTrail: y, uTrailX: x, uPaid: paid });

function drawTrail(trail, along, paid, { colour, amount, isSmoke, isHaze }, { shared }) {
  if (along <= 0 || paid > 0.999) return;
  use(gfx.trail, {
    ...shared,
    ...lineOf(trail, paid),
    uColour: colour,
    uHead: Math.min(1.3, along),
    uAmount: amount,
    uSmoke: isSmoke ? 1 : 0,
    uHaze: isHaze ? 1 : 0,
  });
  gl.bindVertexArray(gfx.nothing);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 194);
}

const isMoving = (along) => along > 0 && along < 1.12;

function drawPlane(which, trail, along) {
  if (!isMoving(along)) return;
  const [x, y] = trailAt(trail, along);
  const [nextX, nextY] = trailAt(trail, along + 0.01);
  stamp(which, x, y, 38, Math.atan2(nextY - y, nextX - x), trail.back);
}

// Specks of CO2 drifting from a line in the air to a tree, or back if "flow" is below 0. "spots" are some
// of its leaves.
function drawSpecks(spots, trail, place, growth, flow, colour, { shared }) {
  use(gfx.speck, {
    ...shared,
    ...trail,
    uPlace: place,
    uSize: Math.max(growth, 1e-4) ** 0.3,
    uFlow: flow,
    uColour: colour,
  });
  gl.bindVertexArray(spots.vao);
  gl.drawArraysInstanced(gl.POINTS, 0, 1, spots.count);
}

// Soft sky behind the words, for when a tree reaches them.
function drawMist({ sky }) {
  if (state.mist < 0.01) return;
  use(gfx.sky, { ...sky, uAmount: state.mist * 0.86 });
  drawSquare();
}

const soil = () => hex(state.dark ? '0c1a18' : '17302b');

function drawGround({ shared, colours }, shift = 0) {
  use(gfx.front, { ...shared, uColour: soil() });
  drawSquare();
  use(gfx.grass, { ...shared, uColour: soil(), uTall: lerp(1, 0.5, colours.snow[0]), uShift: shift });
  gl.bindVertexArray(gfx.blades.vao);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 5, Math.min(900, Math.round(view.width * 0.62)));
}

/* ---------- drawing it all ---------- */

function render() {
  if (thicket.open) renderThicket();
  else renderAnswer();
}

function renderAnswer() {
  const { width, height, dpr, ground, scale, copies } = view;
  const { tree, old, what, head } = state;
  const now = moment();
  const { colours } = now;
  const size = [width, height];
  const placeOf = (t) => [width / 2 + t.x * scale, ground - t.y * scale, scale];
  const picture = tree && smallPicture(tree, colours);
  drawSky(now);

  // the plane or the jets, and whatever trails there are
  const { trails } = view;
  const look = {
    fly: vapour(),
    jets: { ...vapour(), amount: 0.9 },
    drive: { colour: smoke(now), amount: 0.5, isHaze: true },
    live: { colour: smoke(now), amount: 0.62, isSmoke: true },
  }[what];
  // they're soaked up one after the other
  const paidOf = (i) => clamp(state.paid * trails.length - i);
  trails.forEach((trail, i) => {
    const along = head - trail.wait;
    if (what == 'fly') drawPlane(PLANE, trail, along);
    if (what == 'jets') drawPlane(JET, trail, along);
    drawTrail(trail, along, paidOf(i), look, now);
  });

  // the hills, with the extra trees on them
  const extras = { sheet: gfx.small, pictures: [picture], scale, show: tree ? state.extra : 0 };
  drawCopies(copies.far, extras, colours.far, now);
  drawHill(now);
  drawFog(now, 0.9);
  if (what == 'live') stamp(HOUSE, ...view.house, 0);
  if (what == 'drive' && isMoving(head)) {
    const x = trailAt(trails[0], head)[0] + 14;
    const long = clamp(scale * 1.9, 34, 54);
    stamp(CAR, x, nearY(x) + long * 0.05, long, Math.atan2(nearY(x + 4) - nearY(x - 4), 8));
  }
  if (tree) drawShadow(gfx.small, picture, width / 2 + tree.x * scale, scale, now);
  drawCopies(copies.near, extras, colours.near, now);

  // the tree itself, and the last one if it's still blowing away
  if (old) drawTree(old, state.oldGrowth, colours, { size, at: placeOf(old), dpr }, { blow: state.blow });
  if (tree) {
    const turn = still ? 0 : 0.1 * Math.sin(state.time * 0.23) + state.turn;
    drawTree(tree, state.growth, colours, { size, at: placeOf(tree), dpr }, { turn });
    if (state.flow > 0.01) {
      const nextUp = Math.min(trails.length - 1, Math.floor(state.paid * trails.length));
      const place = [...placeOf(tree), tree.height];
      const colour = what == 'fly' || what == 'jets' ? [1, 1, 1] : smoke(now);
      const line = lineOf(trails[nextUp], paidOf(nextUp));
      drawSpecks(tree.gl.spots, line, place, state.growth, state.flow, colour, now);
    }
  }

  drawFog(now, 0.4);
  drawMist(now);
  drawGround(now);
  drawFalling(now);
}
