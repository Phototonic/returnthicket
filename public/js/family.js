'use strict';

// What happens to the person in your thicket when you look far enough ahead: they get older, a swing turns
// up in the tree, and somebody takes over the watering can. There are no words for any of it.

/* When all that is, in years since the first tree went in: from when until when. */
const GREY = [12, 30];
const WHITE = [32, 48];
const BENT = [28, 46];
const STICK = [29, 32]; // the kind you walk with
const RIDES = [18, 20]; // there's a child on the swing, or next to you if there's no swing
const JUMPS_OFF = [28.5, 30];
const STANDS = [28.5, 30]; // and then next to you anyway
const GROWS_UP = [18, 44];
const HANDS_OVER = [38, 41];
const SWING = [15, 17]; // this one goes by the age of the tree it's in

const HAIRS = [
  [120, 124, 122],
  [238, 234, 224],
];

// From as far away as the trees get you'd hardly see these people, let alone what happens to them. So they
// never get smaller than this, in pixels for every metre. It's a cheat: the trees look less tall than they are.
const LEAST = 28;
const peopleScale = () => Math.max(zoom(), LEAST);

// How far along something is, 0 to 1.
const soFar = ([from, to], years) => ease(clamp((years - from) / (to - from)));

const family = {
  years: 0, // since the first tree went in, or that will have gone by then
  comes: 0, // how far the next one has come to stand next to the person, 0 to 1
  given: 0, // and how far the watering can has changed hands
  lean: 0, // how many metres the person's head is to the left of where it used to be

  // the swing
  tree: null, // what it was last looking for a branch in
  branch: null, // where that starts in the list of branches, or null if there's none to hang it from
  shows: 0, // how far it has faded in
  near: 0, // the same, but only for whether its tree is the one in the middle
  phase: 0, // how far through its to and fro it is
  far: 0, // how far it goes, in radians
  long: 0, // how long the ropes are, in centimetres for the person
  out: 0, // and how many pixels they hang to the right of the middle when nothing moves
};

// When the page runs back from a full-grown tree to today nobody gets any younger, or it would give it away.
function tickFamily() {
  const oldest = Math.max(0, ...thicket.groves.map(({ age }) => age));
  const years = oldest + (thicket.rewind ? 0 : thicket.look);
  // a child with nothing to swing on comes to stand with the person right away
  const comes = Math.max(soFar(STANDS, years), soFar(RIDES, years) * (1 - family.shows));
  Object.assign(family, { years, comes, given: soFar(HANDS_OVER, years) });
}

const turned = (id, ...turn) => $(id).setAttribute('transform', `rotate(${turn.join(' ')})`);
const fadeTo = (id, much) => $(id).setAttribute('opacity', much);

// Gives the person the age they have after so many years. In the other view that's always none.
function growOld(years) {
  const shade = soFar(WHITE, years);
  const grey = HAIRS[0].map((from, i) => Math.round(lerp(from, HAIRS[1][i], shade)));
  $('hair').setAttribute('fill', `rgb(${grey})`);
  fadeTo('hair', soFar(GREY, years));
  const bend = 5 * soFar(BENT, years);
  family.lean = 0.91 * Math.sin(radians(bend));
  turned('bend', -bend, 35, 112);
  const stick = soFar(STICK, years);
  turned('elbow', -14 * stick, 50, 54);
  fadeTo('stick', stick);

  // halfway through both of them have a hand on the can
  const given = soFar(HANDS_OVER, years);
  const reach = Math.sin(Math.PI * given);
  turned('reach', 34 * reach, 20, 54);
  turned('level', -34 * reach, 10, 98);
  fadeTo('level', given < 0.5 ? 1 : 0);
}

const BESIDE = 1.12; // metres between the two

// Puts the next one next to them, on the side of the tree.
function placeHeir(x, scale) {
  const { years, comes, given } = family;
  const heir = $('heir');
  heir.style.display = comes > 0 ? 'block' : 'none';
  if (!comes) return;
  const grown = soFar(GROWS_UP, years);
  const size = (1.72 * scale * lerp(0.56, 1.03, grown)) / 172;
  const at = x - lerp(1.5, BESIDE, comes) * scale;
  heir.style.transform = `translate(${at - 35 * size}px,${groundY(at) - 171 * size + 3}px) scale(${size})`;
  fadeTo('heir-body', comes);
  const head = lerp(1.26, 1, grown); // children have big ones
  $('heir-head').setAttribute('transform', `translate(35 34) scale(${head}) translate(-35 -34)`);
  turned('heir-side', -42 * Math.sin(Math.PI * given), 50, 54);
  // the can comes over from the other side
  const over = given < 0.5 ? 0 : 1 - ease(2 * given - 1);
  $('heir-can').setAttribute('transform', `translate(${46 * over} ${-14 * over})`);
  fadeTo('heir-can', given < 0.5 ? 0 : 1);
}

/* ---------- the swing ---------- */

// A branch to hang it from: far enough from the trunk, thick enough, there in time, and the lower the better.
// Only on the right, because the sign is on the left. Some drawings don't have one, and nor do palms.
function findBranch(tree) {
  if (clothes.palm) return null;
  const { branches } = tree;
  const grown = looksLike(tree, SWING[0]) ** 0.32; // these two match drawTree
  const size = looksLike(tree, 30) ** 0.3;
  let best = null;
  for (let i = 0; i < branches.length; i += 11) {
    if (branches[i + 9] > grown) continue;
    const [x, y, z, , thick] = branches.subarray(i + 3, i + 8).map((v) => v * size);
    if (x < 1.1 || x > 3.6 || y < 2.5 || y > 9 || thick < 0.02) continue;
    const score = Math.min(thick, 0.1) * 8 - Math.abs(x - 1.7) - 0.5 * Math.abs(y - 3.4) - 0.3 * Math.abs(z);
    if (!best || score > best.score) best = { score, i };
  }
  return best && best.i;
}

// Where the end of that branch is on the page, wind and all. shaders.js moves the tree in the same way.
function branchEnd({ tree, growth }, foot) {
  const size = growth ** 0.3;
  const [x, y, z] = tree.branches.subarray(family.branch + 3, family.branch + 6).map((v) => v * size);
  const { uWind, uLean: wind } = breeze();
  const uLean = wind + jolt();
  const { time } = state;
  const gusts = Math.sin(time * 0.9 + y * 0.12) * 0.01 + Math.sin(time * 2.1 + x * 0.5 + y * 0.31) * 0.0032;
  const sway = (y / tree.height) ** 1.6 * tree.height * (uLean + uWind * gusts);
  const turn = treeTurn();
  const across = x * Math.cos(turn) + z * Math.sin(turn) + sway;
  return [foot + across * zoom(), groundY(foot) - y * zoom(), x];
}

function placeSwing(dt, arrived) {
  const grove = chosenGrove();
  if (family.tree != grove?.tree) {
    Object.assign(family, { tree: grove?.tree, branch: grove ? findBranch(grove.tree) : null, near: 0 });
  }
  family.near = still ? 1 : clamp(family.near + (arrived || thicket.at == thicket.chosen ? dt * 4 : -dt * 8));
  const age = grove && !thicket.rewind ? grove.age + thicket.look : 0;
  family.shows = family.branch == null ? 0 : soFar(SWING, age) * family.near;
  const swing = $('swing');
  swing.style.display = family.shows > 0 ? 'block' : 'none';
  if (!family.shows) return;

  const scale = peopleScale();
  const [x, y, out] = branchEnd(grove, trunkOf(grove));
  const size = scale / 100; // it's drawn in centimetres
  const long = (groundY(x) - y) / size - 42;
  const { years } = family;
  const rides = soFar(RIDES, years) * (1 - soFar(JUMPS_OFF, years));
  // as far as it can go without hitting the trunk or the person, and every to and fro takes as long as on a real one
  const metres = (long * size) / zoom();
  family.out = trunkOf(grove) + out * zoom() - view.width / 2;
  const room = Math.min(((out - 0.4) * zoom()) / size - 45, (state.personX - x) / size - 60); // the legs stick out
  const far = rides > 0.5 ? clamp(room / long, 0.06, 0.34) : 0.035;
  family.far = still ? 0 : towards(family.far, far, 0.8, dt);
  family.phase += dt * Math.sqrt(9.8 / Math.max(metres, 1));
  const kick = rides > 0.5 && !still ? 22 * Math.cos(family.phase) : 0;

  swing.style.transform = `translate(${x}px,${y}px) scale(${size})`;
  fadeTo('swinging', family.shows);
  turned('swinging', ((family.far * Math.sin(family.phase) * 180) / Math.PI).toFixed(2));
  $('ropes').setAttribute('d', `M-10 0V${long}M10 0V${long}`);
  $('ropes').setAttribute('stroke', state.dark ? '#cbb79a' : '#8a6a4a');
  $('ropes').setAttribute('stroke-width', Math.max(3, 1 / size));
  $('plank').setAttribute('transform', `translate(0 ${long})`);
  fadeTo('rider', rides);
  turned('rider-back', -8 - kick * 0.3);
  turned('rider-legs', 20 + kick);
  family.long = long;
}

/* ---------- on the wallpaper ---------- */

// Whoever there is besides the person, ready to go on a sheet.
function familyStickers() {
  const stickers = [];
  const add = (id, box) => {
    const svg = $(id);
    stickers.push(sticker(svg.cloneNode(true), box, new DOMMatrix(svg.style.transform)));
  };
  if (family.shows) add('swing', [-150, -10, 300, family.long + 60]);
  if (family.comes) add('heir', [-35, -10, 140, 190]);
  return stickers;
}
