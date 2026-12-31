'use strict';

// The sums, and the part that turns a doodle into a tree.
// Nothing here needs a browser, so the tests can run it on its own.

/* ---------- the sums ---------- */

// Trunk width in cm and dry weight above ground in kg, for a broadleaf tree.
// "size" is height times crown width, both in metres. From Jucker et al. 2017,
// https://doi.org/10.1111/gcb.13388. The exp() parts correct for scatter, because
// the equations were fitted on a log scale.
const trunkCm = (size) => 0.557 * size ** 0.809 * Math.exp(0.056 ** 2 / 2);
const woodKg = (size) => 0.016 * size ** 2.013 * Math.exp(0.204 ** 2 / 2);

// Roots add 24%, 47% of dry wood is carbon, and 12 kg of carbon came from 44 kg of CO2.
const CO2_PER_KG = (1.24 * 0.47 * 44) / 12;

// The trunk widens at a steady pace, but weight goes up with age to this power.
// That's why a tree does most of its work late.
const LATE = 2.013 / 0.809;

// How much bigger around the trunk gets in a year, in cm. Narrow crowns grow like trees
// squeezed in a wood, wide ones like trees in the open. This is a shortcut, not a law of nature.
const girthPerYear = (height, crown) => 1.5 + Math.min(1, Math.max(0, (crown / height - 0.3) / 0.4));

function weigh(height, crown) {
  const size = Math.max(height * crown, 0.04);
  const trunk = trunkCm(size);
  return {
    height,
    crown,
    trunk,
    years: (trunk * Math.PI) / girthPerYear(height, crown), // to reach this size
    kg: woodKg(size) * CO2_PER_KG, // of CO2, once it's fully grown
  };
}

// The rest of this part is for real trees, which start out as seedlings. "age" is years since planting.

// How much of its growing life is behind a tree. The charity doesn't say how old its seedlings are, so
// this takes them to be a year old when they go in. A twig that small goes in half grown.
const lived = (tree, age) => Math.min(1, (Math.min(1, tree.years / 2) + Math.max(0, age)) / tree.years);

// The share of planted trees that make it through their first five years, on average across 176 sites in
// tropical Asia, https://pmc.ncbi.nlm.nih.gov/articles/PMC9661948.
const SURVIVORS = 0.56;

// What one planted tree has soaked up since it went in, in kg of CO2. "worked" is how many years' worth of
// work it has done since then (see hours.js). Nobody knows yet which ones will die, so it's an average: a
// tree counts for 56% of a tree from the first day.
const soaked = (tree, worked) => tree.kg * (lived(tree, worked) ** LATE - lived(tree, 0) ** LATE) * SURVIVORS;

// What a few lots of trees will have soaked up, that many years from now. A lot is { tree, trees, worked }.
const soakedUp = (lots, years) =>
  lots.reduce((sum, { tree, trees, worked }) => sum + trees * soaked(tree, worked + years), 0);

// By this many years from now they're all fully grown.
const untilGrown = (lots) => Math.max(0, ...lots.map(({ tree }) => tree.years));

// How many more of a tree it would take to ever soak up that many kg. None if the ones there will manage.
function treesShort(lots, kg, tree) {
  const missing = kg - soakedUp(lots, untilGrown(lots));
  return Math.max(0, Math.ceil(missing / soaked(tree, tree.years)));
}

// Years from now until they've soaked up that many kg. Infinity if they never will.
function yearsToSoak(lots, kg) {
  let early = 0;
  let late = untilGrown(lots);
  if (soakedUp(lots, late) < kg) return Infinity;
  for (let i = 0; i < 40; i++) {
    const middle = (early + late) / 2;
    if (soakedUp(lots, middle) < kg) early = middle;
    else late = middle;
  }
  return late;
}

// How much longer or shorter it could take, as a share of the years. Real trees of the same age are far
// from the same size. Out of 7,796 broadleaf street trees with a known age, two in three were as thick as a
// typical one that's between 31% younger and 43% older, https://doi.org/10.2737/RDS-2016-0005. Two in three
// regrowing forests hold half to two and a half times as much carbon as a typical one of the same age. With
// the trees here that's 30% fewer or 35% more years, https://doi.org/10.5281/zenodo.3983644.
const GIVE_OR_TAKE = 1 / 3;

// The same in years, for lots of trees that have to soak up that many kg: half of what there is between
// all of them being quick ones and all of them being slow.
function leeway(lots, kg) {
  const wait = (pace) => {
    const paced = lots.map((lot) => ({ ...lot, tree: { ...lot.tree, years: lot.tree.years * pace } }));
    // quick ones go in with more of their work behind them, so they can end up a touch short of it all
    return yearsToSoak(paced, Math.min(kg, soakedUp(paced, untilGrown(paced))));
  };
  return (wait(1 + GIVE_OR_TAKE) - wait(1 - GIVE_OR_TAKE)) / 2;
}

const radians = (degrees) => (degrees * Math.PI) / 180;

// Between two cities, in km, the way a plane would like to go.
function distance(from, to) {
  const [lat1, lon1, lat2, lon2] = [from.lat, from.lon, to.lat, to.lon].map(radians);
  const cos = Math.sin(lat1) * Math.sin(lat2) + Math.cos(lat1) * Math.cos(lat2) * Math.cos(lon1 - lon2);
  return 6371 * Math.acos(Math.min(1, cos));
}

// kg of CO2 for one seat, for every km. These are the UK government's rates for 2026, from
// https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026. They come
// in three steps: short hops, medium flights and long ones. They include 8% for detours and circling, and
// about 1% for other exhaust gases, but not contrails. A wide seat counts for as many narrow ones as would
// fit in its place, up to four. On short hops there's hardly a difference, so those only have one rate,
// and a premium economy seat on a medium flight is an economy one.
const HOP = 0.13552;
const SEATS = {
  economy: [0.07435, 0.06926],
  premium: [0.07435, 0.11081],
  business: [0.11152, 0.20083],
  first: [0.11152, 0.27701],
};

// kg of CO2 for one seat, one way. With the rates as they are, a 710 km flight would come out cleaner than
// a 640 km one. So this takes each rate to be right for one typical flight, of 500, 1,500 and 6,500 km,
// and draws straight lines in between. Those three lengths are this page's own round numbers.
function flightKg(km, seat = 'economy') {
  const [medium, long] = SEATS[seat];
  if (km >= 6500) return km * long;
  const flights = [
    [0, 0],
    [500, 500 * HOP],
    [1500, 1500 * medium],
    [6500, 6500 * long],
  ];
  const next = flights.findIndex(([far]) => far > km);
  const [[km1, kg1], [km2, kg2]] = flights.slice(next - 1);
  return lerp(kg1, kg2, (km - km1) / (km2 - km1));
}

/* ---------- small helpers ---------- */

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x));
const ease = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};

// Random numbers that come out the same every time for the same seed (mulberry32).
const seeded = (seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Smooth random bumps in 3D, from 0 to 1.
const bumps = (() => {
  const corner = (x, y, z) => {
    let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const fade = (t) => t * t * (3 - 2 * t);
  return (x, y, z) => {
    const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
    const [u, v, w] = [fade(x - i), fade(y - j), fade(z - k)];
    const layer = (k) =>
      lerp(
        lerp(corner(i, j, k), corner(i + 1, j, k), u),
        lerp(corner(i, j + 1, k), corner(i + 1, j + 1, k), u),
        v,
      );
    return lerp(layer(k), layer(k + 1), w);
  };
})();

const strokeLength = (stroke) => {
  let total = 0;
  for (let i = 1; i < stroke.length; i++)
    total += Math.hypot(stroke[i][0] - stroke[i - 1][0], stroke[i][1] - stroke[i - 1][1]);
  return total;
};

const bounds = (points) => {
  let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9];
  for (const [x, y] of points) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  return [x0, y0, x1, y1];
};

// The same stroke with its points an even step apart.
function resample(stroke, step) {
  const out = [stroke[0]];
  let need = step;
  for (let i = 1; i < stroke.length; i++) {
    let a = stroke[i - 1];
    const b = stroke[i];
    let left = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (left >= need && left > 0) {
      const t = need / left;
      a = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
      out.push(a);
      left -= need;
      need = step;
    }
    need -= left;
  }
  if (out.length < 2 || need < step * 0.6) out.push(stroke[stroke.length - 1]);
  return out;
}

/* ---------- a doodle becomes a tree ----------

   A doodle is a list of strokes, and a stroke is a list of [x, y] points in metres, y up.

   1. traceShape paints the strokes onto a small grid: loops get filled, lines stay lines
   2. findCrown works out where the trunk stops and the crown starts
   3. growBranches lets branches compete for the space inside the shape
      (space colonisation, Runions et al. 2007)
   4. growShape sets the thickness of every branch, hangs the leaves and weighs the result

   The same doodle always grows into the same tree. */

function traceShape(strokes) {
  const [x0, y0, x1, y1] = bounds(strokes.flat());
  const size = Math.max(x1 - x0, y1 - y0, 0.35);
  const brush = size * 0.07;
  const cell = size / 90;
  const left = x0 - brush - 2 * cell;
  const bottom = y0 - brush - 2 * cell;
  const cols = Math.ceil((x1 - x0 + 2 * brush) / cell) + 5;
  const rows = Math.ceil((y1 - y0 + 2 * brush) / cell) + 5;
  const mask = new Uint8Array(cols * rows);

  // paint a thick line from a to b
  const dab = (a, b, r) => {
    const vx = b[0] - a[0];
    const vy = b[1] - a[1];
    const vv = vx * vx + vy * vy || 1e-9;
    const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - r - left) / cell));
    const i1 = Math.min(cols - 1, Math.ceil((Math.max(a[0], b[0]) + r - left) / cell));
    const j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - r - bottom) / cell));
    const j1 = Math.min(rows - 1, Math.ceil((Math.max(a[1], b[1]) + r - bottom) / cell));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const px = left + (i + 0.5) * cell;
        const py = bottom + (j + 0.5) * cell;
        const t = clamp(((px - a[0]) * vx + (py - a[1]) * vy) / vv);
        const dx = px - a[0] - t * vx;
        const dy = py - a[1] - t * vy;
        if (dx * dx + dy * dy < r * r) mask[j * cols + i] = 1;
      }
  };

  // fill a closed stroke, one row of cells at a time
  const fill = (stroke) => {
    for (let j = 0; j < rows; j++) {
      const y = bottom + (j + 0.5) * cell;
      const crossings = [];
      for (let k = 0; k < stroke.length; k++) {
        const a = stroke[k];
        const b = stroke[(k + 1) % stroke.length];
        const below = a[1] <= y;
        if (below !== b[1] <= y)
          crossings.push([a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), a[1] < b[1] ? 1 : -1]);
      }
      crossings.sort((p, q) => p[0] - q[0]);
      let winding = 0;
      for (let k = 0; k < crossings.length - 1; k++) {
        winding += crossings[k][1];
        if (!winding) continue;
        const from = Math.max(0, Math.round((crossings[k][0] - left) / cell));
        const to = Math.min(cols - 1, Math.round((crossings[k + 1][0] - left) / cell));
        for (let i = from; i < to; i++) mask[j * cols + i] = 1;
      }
    }
  };

  const lines = [];
  for (const stroke of strokes) {
    const [a, b, c, d] = bounds(stroke);
    const across = Math.hypot(c - a, d - b);
    const length = strokeLength(stroke);
    const end = stroke[stroke.length - 1];
    const gap = Math.hypot(stroke[0][0] - end[0], stroke[0][1] - end[1]);
    let area = 0;
    for (let k = 0; k < stroke.length; k++) {
      const p = stroke[k];
      const q = stroke[(k + 1) % stroke.length];
      area += p[0] * q[1] - q[0] * p[1];
    }
    area = Math.abs(area) / 2;

    const loop = area > 0.05 * across * across && gap < 0.32 * across && length > 1.9 * across;
    const scribble = !loop && length > 3.6 * across;
    if (loop || scribble) fill(stroke);
    else lines.push(stroke);
    const r = loop ? brush * 0.2 : scribble ? brush * 0.7 : brush;
    for (let k = 1; k < stroke.length; k++) dab(stroke[k - 1], stroke[k], r);
  }

  // how deep inside the shape each cell is, counted in cells
  const depth = new Float32Array(cols * rows);
  for (let j = 1; j < rows - 1; j++)
    for (let i = 1; i < cols - 1; i++) {
      const k = j * cols + i;
      if (mask[k])
        depth[k] = Math.min(
          depth[k - 1] + 1,
          depth[k - cols] + 1,
          depth[k - cols - 1] + 1.414,
          depth[k - cols + 1] + 1.414,
        );
    }
  for (let j = rows - 2; j > 0; j--)
    for (let i = cols - 2; i > 0; i--) {
      const k = j * cols + i;
      if (mask[k])
        depth[k] = Math.min(
          depth[k],
          depth[k + 1] + 1,
          depth[k + cols] + 1,
          depth[k + cols + 1] + 1.414,
          depth[k + cols - 1] + 1.414,
        );
    }

  return { y0, size, brush, cell, left, bottom, cols, rows, mask, depth, lines };
}

// floorAt(x) says how high the ground is under x.
function findCrown(shape, floorAt) {
  const { y0, brush, cell, left, bottom, cols, rows, mask, depth } = shape;
  const starts = [];
  const ends = [];
  let lowest = -1;
  let highest = 0;
  let widest = 0;
  for (let j = 0; j < rows; j++) {
    let a = -1;
    let b = -1;
    for (let i = 0; i < cols; i++)
      if (mask[j * cols + i]) {
        if (a < 0) a = i;
        b = i + 1;
      }
    starts[j] = a;
    ends[j] = b;
    if (a >= 0) {
      if (lowest < 0) lowest = j;
      highest = j;
      widest = Math.max(widest, b - a);
    }
  }
  const width = (j) => (j > highest || starts[j] < 0 ? 0 : ends[j] - starts[j]);
  const middle = (j) => {
    j = Math.max(j, lowest); // a small shape high in the sky has nothing below it
    while (j < highest && starts[j] < 0) j++;
    return left + ((starts[j] + ends[j]) / 2) * cell;
  };

  // the crown starts at the first row that's a good part of the full width, and stays that way
  let row = lowest;
  while (row < highest - 3 && !(width(row) >= 0.42 * widest && width(row + 2) >= 0.42 * widest)) row++;

  const top = bottom + (highest + 1) * cell;
  const baseX = middle(lowest + 1);
  const baseY = floorAt(baseX);
  const height = top - baseY;
  let crownY = bottom + row * cell;
  if (widest * cell < 2.9 * brush) crownY = y0 + 0.3 * (top - y0); // only sticks, no blob
  crownY = clamp(crownY, baseY + 0.1 * height, top - 0.2 * height);

  const cells = [];
  let deepest = 1;
  for (let k = 0; k < mask.length; k++)
    if (mask[k] && bottom + (Math.floor(k / cols) + 0.5) * cell > crownY) {
      cells.push(k);
      deepest = Math.max(deepest, depth[k]);
    }
  const area = cells.length * cell * cell;

  // the trunk goes up the middle of whatever was drawn, smoothed out
  let trunk = [];
  for (let j = lowest + 1; bottom + j * cell < crownY; j += 2) trunk.push([middle(j), bottom + j * cell]);
  trunk.push([middle(Math.round((crownY - bottom) / cell)), crownY]);
  for (let k = 0; k < 4; k++)
    trunk = trunk.map((p, i, all) =>
      i && i < all.length - 1 ? [(all[i - 1][0] + p[0] * 2 + all[i + 1][0]) / 4, p[1]] : p,
    );
  return { middle, top, baseX, baseY, height, crownY, trunk, cells, deepest, area, widest: widest * cell };
}

function growBranches(shape, body, random) {
  const { size, cell, left, bottom, cols, rows, mask, depth, lines } = shape;
  const { middle, top, baseX, baseY, height, crownY, trunk, cells, deepest } = body;

  // every node is a point on a branch that knows which node it grew from
  const most = 15000;
  const X = new Float32Array(most);
  const Y = new Float32Array(most);
  const Z = new Float32Array(most);
  const parent = new Int32Array(most);
  const along = new Float32Array(most); // distance from the ground, following the branches
  const step = size * 0.0118;
  let n = 0;
  const add = (from, x, y, z) => {
    if (n >= most) return n - 1;
    X[n] = x;
    Y[n] = y;
    Z[n] = z;
    parent[n] = from;
    along[n] = from < 0 ? 0 : along[from] + Math.hypot(x - X[from], y - Y[from], z - Z[from]);
    return n++;
  };

  // grow along a line with a slight wobble, moving "towards" metres nearer the viewer on the way
  const follow = (from, points, towards) => {
    const path = resample(points, step);
    const z0 = Z[from];
    const w = random() * 9;
    const wobble = step * 0.55;
    for (let i = 1; i < path.length; i++)
      from = add(
        from,
        path[i][0] + (bumps(i * 0.23, w, 1) - 0.5) * wobble * 2,
        path[i][1] + (bumps(i * 0.23, w, 7) - 0.5) * wobble,
        z0 + towards * (i / path.length) + (bumps(i * 0.2, w, 3) - 0.5) * wobble * 2,
      );
    return from;
  };

  add(-1, baseX, baseY, 0);
  const tip = follow(0, [[baseX, baseY], ...trunk.filter((p) => p[1] > baseY + step)], 0);

  // limbs are the drawn lines, or at least the parts of them that are up in the crown
  const limbs = [];
  for (const stroke of lines) {
    let run = [];
    for (const p of stroke) {
      if (p[1] > crownY - 0.01 * height) run.push(p);
      else {
        if (run.length > 3) limbs.push(run);
        run = [];
      }
    }
    if (run.length > 3) limbs.push(run);
  }

  if (!limbs.length) {
    // none were drawn, so the trunk carries on up into the crown
    const inside = (x, y) => {
      const i = Math.floor((x - left) / cell);
      const j = Math.floor((y - bottom) / cell);
      return i >= 0 && j >= 0 && i < cols && j < rows && depth[j * cols + i] > 0;
    };
    let p = [X[tip], Y[tip]];
    const path = [p];
    const end = crownY + 0.45 * (top - crownY);
    while (p[1] < end) {
      p = [lerp(p[0], middle(Math.round((p[1] - bottom) / cell)), 0.12), p[1] + step * 2];
      if (!inside(p[0], p[1])) break;
      path.push(p);
    }
    if (path.length > 2) follow(tip, path, 0);
  }

  // Join up whichever limb is nearest to the tree so far, one after the other. They all remember the best
  // place they've seen, so they only have to look at what has grown since.
  const loose = limbs.map((limb) => ({ limb, cost: 1e9, spot: 0, from: 0 }));
  let seen = 0;
  const lookAgain = (one) => {
    let { limb, cost, spot, from } = one;
    for (let j = 0; j < limb.length; j += 2) {
      const [x, y] = limb[j];
      for (let i = seen; i < n; i += 2) {
        const dx = X[i] - x;
        const dy = Y[i] - y;
        if (dx > cost || -dx > cost || dy > cost || -dy > cost) continue; // most of them are nowhere near
        const next = Math.hypot(dx, dy) + Math.max(0, dy) * 0.8;
        if (next < cost || (next == cost && j < spot)) [cost, spot, from] = [next, j, i];
      }
    }
    Object.assign(one, { cost, spot, from });
  };
  while (loose.length) {
    loose.forEach(lookAgain);
    seen = n + (n % 2);
    const next = loose.reduce((a, b) => (b.cost < a.cost ? b : a));
    loose.splice(loose.indexOf(next), 1);
    const { limb, spot, from } = next;
    const joint = follow(from, [[X[from], Y[from]], limb[spot]], 0);
    const towards = (random() - 0.5) * 0.5 * strokeLength(limb);
    if (spot < limb.length - 2) follow(joint, limb.slice(spot), towards);
    if (spot > 2) follow(joint, limb.slice(0, spot + 1).reverse(), -towards);
  }

  // scatter points through the crown for the branches to reach for
  const count = Math.round(clamp((cells.length / 8100) * 5400, 240, 3000));
  const px = new Float32Array(count);
  const py = new Float32Array(count);
  const pz = new Float32Array(count);
  const bulge = (k) =>
    Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, depth[k] / deepest)) ** 2)) * deepest * cell * 0.92;
  for (let a = 0; a < count; a++) {
    const k = cells[Math.floor(random() * cells.length)];
    px[a] = left + ((k % cols) + random()) * cell;
    py[a] = bottom + (Math.floor(k / cols) + random()) * cell;
    pz[a] = (random() < 0.5 ? -1 : 1) * random() ** 0.55 * bulge(k);
  }

  // sort them into buckets, so a new node only has to look at the points around it
  const reach = size * 0.13; // a branch notices points this close
  const touch = size * 0.0212; // and has got there at this distance
  const back = -deepest * cell - reach;
  const nx = Math.ceil((cols * cell) / reach) + 1;
  const ny = Math.ceil((rows * cell) / reach) + 1;
  const nz = Math.ceil((-2 * back) / reach) + 1;
  const buckets = Array.from({ length: nx * ny * nz }, () => []);
  const bucket = (x, y, z) => [
    clamp(Math.floor((x - left) / reach), 0, nx - 1),
    clamp(Math.floor((y - bottom) / reach), 0, ny - 1),
    clamp(Math.floor((z - back) / reach), 0, nz - 1),
  ];
  for (let a = 0; a < count; a++) {
    const [i, j, k] = bucket(px[a], py[a], pz[a]);
    buckets[(k * ny + j) * nx + i].push(a);
  }

  const nearest = new Int32Array(count).fill(-1); // which node each point is pulling on
  const gap = new Float32Array(count).fill(1e9); // and how far off it is, squared
  const waiting = new Uint8Array(count).fill(1);
  let remaining = count;
  const look = (i) => {
    const [a, b, c] = bucket(X[i], Y[i], Z[i]);
    for (let k = Math.max(0, c - 1); k <= Math.min(nz - 1, c + 1); k++)
      for (let j = Math.max(0, b - 1); j <= Math.min(ny - 1, b + 1); j++)
        for (let h = Math.max(0, a - 1); h <= Math.min(nx - 1, a + 1); h++)
          for (const q of buckets[(k * ny + j) * nx + h]) {
            if (!waiting[q]) continue;
            const dx = px[q] - X[i];
            const dy = py[q] - Y[i];
            const dz = pz[q] - Z[i];
            const d = dx * dx + dy * dy + dz * dz;
            if (d < touch * touch) {
              waiting[q] = 0;
              remaining--;
            } else if (d < reach * reach && d < gap[q]) {
              gap[q] = d;
              nearest[q] = i;
            }
          }
  };
  for (let i = 0; i < n; i++) look(i);

  // each round, every node that's being pulled on grows one step that way
  const pull = new Float32Array(most * 3);
  const pulls = new Uint16Array(most);
  const children = new Uint8Array(most);
  let jumps = 0;
  for (let round = 0; round < 460 && remaining > 0 && n < most - 200; round++) {
    const growing = [];
    for (let q = 0; q < count; q++) {
      const i = nearest[q];
      if (!waiting[q] || i < 0) continue;
      if (children[i] > 3) {
        waiting[q] = 0;
        remaining--;
        continue;
      }
      const d = Math.sqrt(gap[q]);
      if (!pulls[i]++) growing.push(i);
      pull[i * 3] += (px[q] - X[i]) / d;
      pull[i * 3 + 1] += (py[q] - Y[i]) / d;
      pull[i * 3 + 2] += (pz[q] - Z[i]) / d;
    }

    if (!growing.length) {
      // everything left is out of reach, so send one branch straight across to the closest point
      if (jumps++ > 14) break;
      let best = [1e9];
      for (let q = 0; q < count; q++)
        if (waiting[q])
          for (let i = 0; i < n; i += 3) {
            const d = Math.hypot(px[q] - X[i], py[q] - Y[i]) + Math.max(0, Y[i] - py[q]) * 0.6;
            if (d < best[0]) best = [d, q, i];
          }
      if (best[0] > 1e8) break;
      const [, q, from] = best;
      const start = n;
      const line = [
        [X[from], Y[from]],
        [px[q], py[q]],
      ];
      follow(from, line, pz[q] - Z[from]);
      waiting[q] = 0;
      remaining--;
      for (let i = start; i < n; i++) look(i);
      continue;
    }

    for (const i of growing) {
      let x = pull[i * 3];
      let y = pull[i * 3 + 1];
      let z = pull[i * 3 + 2];
      let length = Math.hypot(x, y, z) || 1;
      pull[i * 3] = pull[i * 3 + 1] = pull[i * 3 + 2] = 0;
      pulls[i] = 0;
      x /= length;
      y /= length;
      z /= length;
      const p = parent[i];
      if (p >= 0) {
        // branches like to carry on the way they were going, side shoots less so
        const dx = X[i] - X[p];
        const dy = Y[i] - Y[p];
        const dz = Z[i] - Z[p];
        const d = Math.hypot(dx, dy, dz) || 1;
        const habit = children[i] ? 0.05 : 0.45;
        x += (dx / d) * habit;
        y += (dy / d) * habit;
        z += (dz / d) * habit;
      }
      x += (random() - 0.5) * 0.5;
      y += (random() - 0.5) * 0.5 + 0.07; // and slightly up
      z += (random() - 0.5) * 0.5;
      length = Math.hypot(x, y, z) || 1;
      children[i]++;
      look(add(i, X[i] + (x / length) * step, Y[i] + (y / length) * step, Z[i] + (z / length) * step));
    }
  }

  return { X, Y, Z, parent, along, n, touch };
}

// A palm has a bare trunk, and everything else at the end of that. It still fills whatever was drawn. See
// "palm" in natives.js for what's different about each of them.
function growPalm(shape, body, tree, random, { fronds, thick, droop, fan, nuts = 0 }) {
  const { size, cell, left, bottom, cols, rows, mask } = shape;
  const { baseX, baseY, height, crownY, trunk, cells, deepest } = body;
  const branches = [];
  const leaves = [];

  // it all starts in the middle of the crown, and this is how far that is from the edge at every 5 degrees
  const mean = (from) => cells.reduce((sum, k) => sum + from(k), 0) / cells.length + 0.5;
  const heart = [left + mean((k) => k % cols) * cell, bottom + mean((k) => Math.floor(k / cols)) * cell];
  const reaches = Array.from({ length: 72 }, (_, i) => {
    const [x, y] = [Math.cos((i * Math.PI) / 36), Math.sin((i * Math.PI) / 36)];
    let far = 0;
    for (let r = 0; r < size * 1.5; r += cell / 2) {
      const col = Math.floor((heart[0] + x * r - left) / cell);
      const row = Math.floor((heart[1] + y * r - bottom) / cell);
      if (heart[1] + y * r < crownY || col < 0 || col >= cols || row >= rows) break;
      if (mask[row * cols + col]) far = r;
    }
    return Math.max(far, size * 0.1);
  });
  const reachAt = (angle) => {
    const i = (((angle * 36) / Math.PI) % 72) + 72;
    return lerp(reaches[Math.floor(i) % 72], reaches[Math.ceil(i) % 72], i % 1);
  };

  let stem = resample([[baseX, baseY], ...trunk.filter((p) => p[1] > baseY + cell), heart], size * 0.02);
  for (let k = 0; k < 60; k++)
    stem = stem.map((p, i, all) =>
      i && i < all.length - 1 ? [(all[i - 1][0] + p[0] * 2 + all[i + 1][0]) / 4, p[1]] : p,
    );
  const long = strokeLength(stem);
  const furthest = long + Math.max(...reaches) * 1.1;
  const born = (along) => (along / furthest) * 0.9;
  const width = (tree.trunk / 200) * 1.5 * thick;
  const radius = (along) => {
    const up = (along / long) * (long / height);
    return width * (1 - 0.18 * (along / long)) * (1 + 0.5 * Math.exp(-up / 0.03) + 0.2 * Math.exp(-up / 0.1));
  };
  const branch = (from, to, r0, r1, start, end, green = 0) =>
    branches.push([
      ...[from[0] - baseX, from[1] - baseY, from[2] ?? 0, to[0] - baseX, to[1] - baseY, to[2] ?? 0],
      ...[r0, r1, start, end, ((branches.length * 0.618) % 1) + green], // above 1 it isn't bark
    ]);
  for (let i = 1, along = 0; i < stem.length; i++) {
    const next = along + Math.hypot(stem[i][0] - stem[i - 1][0], stem[i][1] - stem[i - 1][1]);
    branch(stem[i - 1], stem[i], radius(along), radius(next), born(along), born(next));
    along = next;
  }

  const light = [-0.46, 0.74, 0.49];
  const hang = ([x, y, z], angle, half, birth, fall, lit, own = random() * 0.98 + 0.02) =>
    leaves.push([
      ...[x - baseX, y - baseY, z, birth, fall, half, random(), angle],
      ...[clamp(lit) * (z < 0 ? 0.8 : 1), own, random() * 6.283],
    ]);

  // One frond, from "start" to where it ends. Without a midrib it's one that a young palm had for a while.
  const frond = (start, end, along, fall, midrib) => {
    const [dx, dy, dz] = end.map((v, i) => v - start[i]);
    const far = Math.hypot(dx, dy, dz) || 1;
    const down = Math.max(0, -dy / far);
    const bend = [
      start[0] + dx * (0.5 + 0.4 * down),
      start[1] + Math.max(0, dy) * 0.62 + far * (0.12 + 0.75 * droop * (1 - Math.max(0, dy / far) * 0.7)),
      start[2] + dz * (0.5 + 0.4 * down),
    ];
    const at = (t) => start.map((v, i) => (1 - t) ** 2 * v + 2 * t * (1 - t) * bend[i] + t * t * end[i]);
    const face = [dx / far, dy / far + 0.35, dz / far];
    const lit = (face[0] * light[0] + face[1] * light[1] + face[2] * light[2]) * 0.42 + 0.46;
    const ends = fan ? 0.72 : 1;
    const pieces = 14;
    let from = start;
    for (let i = 1; i <= pieces; i++) {
      const to = at((i / pieces) * ends);
      const thin = (k) => size * lerp(fan ? 0.004 : 0.006, 0.0015, k / pieces);
      const time = (k) => born(along + (k / pieces) * far);
      if (midrib) branch(from, to, thin(i - 1), thin(i), time(i - 1), time(i), 1);
      from = to;
    }
    if (fan) {
      const before = at(ends - 0.12);
      const angle = Math.atan2(from[1] - before[1] - droop * far * 0.03, from[0] - before[0]);
      const half = clamp(far * 0.3, size * 0.045, size * 0.085) * (0.85 + 0.3 * random());
      const middle = [
        from[0] + Math.cos(angle) * half * 0.6,
        from[1] + Math.sin(angle) * half * 0.6,
        from[2],
      ];
      hang(middle, angle, half, born(along + far * 0.7), fall, lit + (random() - 0.5) * 0.3);
      return;
    }
    // leaflets down both sides, longest in the middle, and all of them hang a little
    const count = Math.round(clamp(far / (size * 0.0095), 9, 46) * (midrib ? 1 : 0.5));
    for (let i = 0; i < count; i++)
      for (const side of [-1, 1]) {
        const t = lerp(0.1, 1, (i + random() * 0.7) / count);
        const [here, next] = [at(t), at(t + 0.02)];
        const slope = Math.atan2(next[1] - here[1], next[0] - here[0]) + side * lerp(1.1, 0.35, t);
        const angle = Math.atan2(Math.sin(slope) - droop * 1.1, Math.cos(slope));
        const half = size * 0.036 * Math.sin(Math.PI * (0.16 + 0.78 * t)) ** 0.7 * (0.85 + 0.3 * random());
        const middle = [here[0] + Math.cos(angle) * half, here[1] + Math.sin(angle) * half, here[2]];
        const facing = (Math.cos(angle) * light[0] + Math.sin(angle) * light[1]) * 0.16;
        hang(middle, angle, half, born(along + t * far) + 0.01, fall, lit + facing + (random() - 0.5) * 0.12);
      }
  };

  // Half of them go to the edge, all the way round, and the rest point towards you or away from you.
  const deep = deepest * cell * 1.1;
  const whole = [heart[0], heart[1], 0];
  for (let i = 0; i < fronds; i++) {
    const side = i % 2;
    const angle = 1.571 + ((i + 0.5 * random()) / fronds) * 6.283;
    const far = reachAt(angle) * (side ? (fan ? 0.3 : 0.55) + 0.3 * random() : 0.97);
    const z = deep * (side ? (random() < 0.5 ? -1 : 1) * (0.5 + 0.5 * random()) : (random() - 0.5) * 0.5);
    frond(whole, [heart[0] + Math.cos(angle) * far, heart[1] + Math.sin(angle) * far, z], long, 9, true);
  }

  // a young one is just as leafy, only lower down
  const stages = 7;
  for (let k = 0; k < stages; k++) {
    const along = long * (0.04 + (0.96 * k) / stages);
    // these stay until the next ones are as big. After the last ones come the real fronds
    const until = k < stages - 1 ? long * (0.04 + (0.96 * (k + 1)) / stages) : long + size * 0.3;
    const [x, y] = stem[Math.min(stem.length - 1, Math.round((along / long) * (stem.length - 1)))];
    for (let i = 0; i < 10; i++) {
      const angle = -0.5 + (i / 9) * 4.14;
      const far = size * lerp(0.2, 0.3, k / stages) * (0.8 + 0.3 * random());
      const end = [x + Math.cos(angle) * far, y + Math.sin(angle) * far * 0.8, (random() - 0.5) * far];
      frond([x, y, 0], end, along - far * 0.8, born(until) + 0.02, false);
    }
  }

  for (let i = 0; i < nuts; i++) {
    const angle = 3.4 + (i / (nuts - 1)) * 2.6;
    const far = width + size * 0.02 * (1 + random());
    const place = [heart[0] + Math.cos(angle) * far, heart[1] + Math.sin(angle) * far, size * 0.03];
    hang(place, 0, size * 0.017, born(long) + 0.1, 9, 0.35 + 0.5 * random(), 0);
  }
  return { branches: branches.sort((a, b) => a[2] - b[2]), leaves, touch: size * 0.0212 };
}

function growShape(strokes, floorAt, palm) {
  // a point every 12 cm, or fewer if it's a scribble of more than 5 km. That would take forever
  const long = strokes.reduce((sum, s) => sum + strokeLength(s), 0);
  const step = Math.max(0.12, long / 42000);
  let drawn = strokes.filter((s) => strokeLength(s) > 0).map((s) => resample(s, step));
  if (!drawn.length) return null;
  // some people draw the ground too: ignore long flat strokes at the bottom
  const tallest = Math.max(...drawn.map((s) => bounds(s)[3]));
  const solid = drawn.filter((s) => {
    const [x0, y0, x1, y1] = bounds(s);
    return !(y1 < tallest * 0.12 && x1 - x0 > (y1 - y0) * 3);
  });
  if (solid.length) drawn = solid;

  const [x0, , , y1] = bounds(drawn.flat());
  const random = seeded(Math.round(x0 * 97 + y1 * 31 + drawn.length * 7) + 5);
  const shape = traceShape(drawn);
  const { size, cell, left, bottom, cols, rows, depth } = shape;
  const body = findCrown(shape, floorAt);
  const { top, baseX, baseY, height, crownY, deepest, area, widest } = body;
  if (height < 2.5 * cell) return null; // it's under the ground, or as good as
  const crownHeight = top - crownY;
  const crown = Math.min((4 * area) / (Math.PI * crownHeight), widest); // width of an oval with the same area
  const tree = weigh(height, crown);
  if (palm) {
    const { branches, leaves, touch } = growPalm(shape, body, tree, random, palm);
    return wrapUp({ ...tree, x: baseX, y: baseY }, Float32Array.from(branches.flat()), leaves, touch, random);
  }
  const { X, Y, Z, parent, along, n, touch } = growBranches(shape, body, random);

  // a branch is as thick as everything it carries (Leonardo's rule)
  const load = new Float32Array(n);
  for (let i = n - 1; i > 0; i--) {
    if (!load[i]) load[i] = 1;
    load[parent[i]] += load[i] + 0.03;
  }
  const trunkRadius = (tree.trunk / 200) * 1.5; // drawn half as thick again, or it looks spindly
  const radius = (i) => {
    const up = (Y[i] - baseY) / height;
    const flare = 1 + 0.9 * Math.exp(-up / 0.018) + 0.25 * Math.exp(-up / 0.08); // at the roots
    return trunkRadius * (load[i] / load[0]) ** 0.44 * flare;
  };

  // everything appears in order of its distance from the ground
  let furthest = 0;
  for (let i = 0; i < n; i++) furthest = Math.max(furthest, along[i]);
  const born = (i) => (along[i] / furthest) * 0.9;

  // 11 numbers per bit of branch: from xyz, to xyz, two radii, two birth times, one random
  const order = Array.from({ length: n - 1 }, (_, i) => i + 1).sort((a, b) => Z[a] - Z[b]);
  const branches = new Float32Array((n - 1) * 11);
  order.forEach((i, k) => {
    const p = parent[i];
    const r1 = radius(i);
    const r0 = Math.min(radius(p), r1 * 1.35);
    const from = [X[p] - baseX, Y[p] - baseY, Z[p]];
    const to = [X[i] - baseX, Y[i] - baseY, Z[i]];
    branches.set([...from, ...to, r0, r1, born(p), born(i), (i * 0.618) % 1], k * 11);
  });

  // 11 numbers per leaf: xyz, birth and fall times, size, random, angle, light, random, phase
  const leaves = [];
  const leafSize = Math.max(size * 0.0118, 0.085);
  const lump = size * 0.15;
  const light = [-0.46, 0.74, 0.49];
  const hang = (i, birth, fall, scale) => {
    const a = random() * 6.283;
    const e = Math.acos(2 * random() - 1);
    const r = touch * 1.05 * random() ** 0.5;
    const x = X[i] + Math.sin(e) * Math.cos(a) * r;
    const y = Y[i] + Math.sin(e) * Math.sin(a) * r;
    const z = Z[i] + Math.cos(e) * r;

    // which way does this part of the crown face? look at how the depth changes around it
    const col = clamp(Math.floor((x - left) / cell), 1, cols - 2);
    const row = clamp(Math.floor((y - bottom) / cell), 1, rows - 2);
    const k = row * cols + col;
    let slopeX = 0;
    let slopeY = 0;
    for (const s of [1, 3])
      if (col > s && col < cols - s - 1 && row > s && row < rows - s - 1) {
        slopeX -= depth[k + s] - depth[k - s];
        slopeY -= depth[k + s * cols] - depth[k - s * cols];
      }
    const slope = Math.hypot(slopeX, slopeY) || 1;
    const edge = 1 - Math.min(1, depth[k] / deepest);
    let u = (slopeX / slope) * edge;
    let v = (slopeY / slope) * edge;
    let w = clamp(z / (deepest * cell * 0.92), -1, 1) * 1.05;

    // big soft lumps, so the crown has clumps of light and shade
    u += (bumps(x / lump, y / lump, z / lump + 9) - 0.5) * 1.9;
    v += (bumps(x / lump + 31, y / lump, z / lump) - 0.5) * 1.9 + 0.1;
    w += (bumps(x / lump, y / lump + 57, z / lump) - 0.5) * 1.2;
    const l = Math.hypot(u, v, w) || 1;
    let lit = ((u * light[0] + v * light[1] + w * light[2]) / l) * 0.5 + 0.5;
    lit = lit ** 1.25 * (z < 0 ? 0.72 : 1) * (0.72 + 0.28 * clamp((y - crownY) / (crownHeight * 0.7)));

    const leaf = [x - baseX, y - baseY, z, birth, fall, leafSize * (0.65 + 0.7 * random()) * scale, random()];
    const angle = Math.atan2(y - Y[parent[i]], x - X[parent[i]]) + (random() - 0.5) * 2.2;
    leaves.push([...leaf, angle, clamp(lit), random(), random() * 6.283]);
  };

  const twigs = [];
  for (let i = 1; i < n; i++) if (load[i] <= 4.5 && Y[i] > crownY - 0.02 * height) twigs.push(i);
  const perTwig = clamp(10500 / twigs.length, 0.8, 3.4);
  for (const i of twigs) {
    let count = Math.floor(perTwig) + (random() < perTwig % 1 ? 1 : 0);
    while (count--) hang(i, born(i) + 0.012 + random() * 0.06, 9, 1); // 9 is long after the end, so these stay
  }
  // a young tree has leaves lower down too, and drops them as the branch thickens
  for (let i = 1; i < n; i++) {
    const inCrown = Y[i] > crownY;
    if (load[i] <= 4.5 || !(inCrown ? random() < 0.3 : along[i] > 0.12 * furthest)) continue;
    const b = born(i);
    for (let c = 0; c < (inCrown ? 1 : 3); c++)
      hang(i, b + 0.005 + random() * 0.02, b + 0.07 + random() * 0.09, 0.9);
  }

  return wrapUp({ ...tree, x: baseX, y: baseY }, branches, leaves, touch, random);
}

// Gets it all ready for the graphics card.
function wrapUp(tree, branches, leaves, touch, random) {
  let [minX, maxX, maxY] = [1e9, -1e9, -1e9];
  for (let i = 0; i < branches.length; i += 11) {
    minX = Math.min(minX, branches[i + 3]);
    maxX = Math.max(maxX, branches[i + 3]);
    maxY = Math.max(maxY, branches[i + 4]);
  }

  // leaves behind the branches are drawn first, the rest after them
  leaves.sort((a, b) => a[2] - b[2]);
  const middle = leaves.findIndex((l) => l[2] >= 0);
  const cut = middle < 0 ? 0 : middle;

  // some spots for the soaked-up CO2 to drift to
  const spots = [];
  for (let i = 0; i < 160; i++) {
    const [x, y, z] = leaves[Math.floor(random() * leaves.length)];
    spots.push(x, y, z, random());
  }

  return {
    ...tree,
    left: minX - touch * 2,
    right: maxX + touch * 2,
    top: maxY + touch * 2,
    branches,
    back: Float32Array.from(leaves.slice(0, cut).flat()),
    front: Float32Array.from(leaves.slice(cut).flat()),
    spots: Float32Array.from(spots),
  };
}

/* ---------- doodles for people who can't be bothered ---------- */

const points = (text) => text.split(' ').map((point) => point.split(',').map(Number));

const cloud = (cx, cy, rx, ry, lumps, from, to) =>
  Array.from({ length: 121 }, (_, i) => {
    const t = lerp(from, to, i / 120);
    const k = 1 + 0.13 * Math.abs(Math.sin((t * lumps) / 2));
    return [cx + rx * k * Math.cos(t), cy + ry * k * Math.sin(t)];
  });

const heart = Array.from({ length: 91 }, (_, i) => {
  const t = (i / 90) * 2 * Math.PI;
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return [0.36 * 16 * Math.sin(t) ** 3, 10 + 0.36 * y];
});

const catHead = Array.from({ length: 121 }, (_, i) => {
  const t = -1.57 + (i / 120) * 6.283;
  const ear = (at) => Math.max(0, 1 - Math.abs(Math.atan2(Math.sin(t - at), Math.cos(t - at))) / 0.33);
  const k = 1 + 0.5 * Math.max(ear(0.92), ear(2.22));
  return [4.9 * k * Math.cos(t), 9.3 + 4.4 * k * Math.sin(t)];
});

const DOODLES = [
  // a cloud on a stick, in one line
  [
    [
      ...points('-0.6,0 -0.35,2.4 -0.5,5'),
      ...cloud(0, 10.6, 5.2, 4.5, 9, -1.72, -7.7),
      ...points('0.5,5 0.35,2.4 0.7,0'),
    ],
  ],
  // a heart
  [points('-0.2,0 0.15,2.2 0,4.4'), heart],
  // a Christmas tree
  [
    points(
      '-0.45,0 -0.4,2 -4.8,1.9 -2.1,5.8 -3.7,5.7 -1.5,9.8 -2.5,9.7 0,16 ' +
        '2.5,9.7 1.5,9.8 3.7,5.7 2.1,5.8 4.8,1.9 0.4,2 0.45,0',
    ),
  ],
  // an acacia, wide and flat
  [
    points('-1,0 -0.5,3.2 0.5,5.6 0.2,8.4'),
    points('0.3,5.4 2.4,7.2 3.6,8.8'),
    cloud(0.6, 10.4, 7, 1.9, 11, 0, 6.283),
  ],
  // a cat
  [points('0.2,0 -0.1,2.2 0,4.6'), catHead],
  // just a trunk and some branches
  [
    points('0,0 -0.4,3 0.4,6.4 -0.2,10 0.3,14.4'),
    points('-0.2,4.4 -2.8,6 -5.4,5.9'),
    points('0.4,6.2 3.2,7.9 5.8,7.7'),
    points('0.1,8.4 -2.4,10.6 -4.5,10.5'),
    points('0,10.3 2.1,12 3.9,12.3'),
  ],
];
