'use strict';

// The slowest live stream in the world: one tree, paying off one flight. There's only one of it, so everybody
// who opens live.html sees the same tree in the same light and the same weather. There's no server behind it.
// Everything follows from when it was planted, and the page works that out again every time.
//
// It stands in Greenwich, see light.js. Trees don't do summer time, so it goes by UTC all year.

const PLANTED = Date.UTC(2027, 0, 2, 12); // never change this, or it starts all over again
const STREAM_KG = 770; // London to New York and back in economy, as it was that day
const STREAM_TREE = { strokes: SILHOUETTES[LOOKS.oak.shape], floor: 0 };

const stream = {
  grove: null, // the tree, as if it were in somebody's thicket
  ends: 0, // how many years that takes, counted in the work it does in one
  reply: null, // what you get for poking it: { text, left }, where left is in seconds
  pokes: 0,
  spell: -1, // which three hours the weather was last made up for
};

/* ---------- what it's up to ---------- */

// The clocks in hours.js go by the time on your wall, so this turns it into the time on the tree's.
const onTheTree = (time) => time + new Date(time).getTimezoneOffset() * 60 * 1000;

const streamed = (worked) => {
  const { tree } = stream.grove;
  return tree.kg * (lived(tree, worked) ** LATE - lived(tree, 0) ** LATE);
};

// Everybody gets the same pick, because it goes by the time.
const pickFor = (list, turn) => list[Math.floor(seeded(turn * 7919 + 13)() * list.length)];

// A new kind of weather every three hours, and about half the time there's none.
function changeStreamWeather(now) {
  const spell = Math.floor(now / (3 * HOUR));
  if (spell == stream.spell) return;
  stream.spell = spell;
  const usual = USUAL[seasonAt(now)];
  setWeather(KINDS[pickFor([...usual, ...usual.map(() => 'clear')], spell)]);
}

/* ---------- the commentary ---------- */

// What there is to say at the moment, which has to be true.
const COMMENTARY = {
  first: [
    'Planted today. Try to contain yourself.',
    'And we’re off. Technically.',
    'It’s in the ground. That was the action.',
  ],
  asleep: [
    'It’s winter. The star of the show is asleep.',
    'No leaves. Bold opening.',
    'Nothing has happened. More on that later.',
    'It’s a stick. Give it time.',
    'Next big moment: a leaf. Around April.',
    'We’re in the quiet part. It lasts months.',
    'It’s resting. So is the commentary.',
    'Somebody thought it moved. It was the wind.',
  ],
  spring: [
    'Leaves. Actual leaves.',
    'Everything you’ve heard about spring is true.',
    'It’s busy. You can’t tell, but it is.',
    'This is what passes for a car chase.',
  ],
  summer: [
    'Peak season. Note the complete lack of hurry.',
    'Most of the year’s work happens now.',
    'It’s eating air. That’s the whole trick.',
    'Full speed. This is it. This is the full speed.',
  ],
  autumn: [
    'The leaves are going. Spoilers.',
    'It’s wrapping up for the year.',
    'Losing everything, and quite relaxed about it.',
    'A leaf fell. We’ll be talking about that for weeks.',
  ],
  night: [
    'It’s dark in Greenwich. The tree doesn’t mind.',
    'Trees breathe out at night. So that’s exciting.',
    'Night shift. The number goes backwards.',
    'You’re watching a tree in the dark. Good for you.',
  ],
  rain: ['Rain. The crowd goes wild. There is no crowd.', 'Free water. Best day of its life.'],
  storm: ['A storm. Finally, some production value.', 'Thunder. The tree has no comment.'],
  snow: ['Snow. The special effects budget is gone.', 'It’s snowing on a stick. Live.'],
  wind: ['Windy. This counts as an action scene.', 'It’s waving. Don’t read too much into it.'],
  fog: ['Fog. There wasn’t much to see anyway.', 'You’re not missing anything.'],
  heat: ['Hot. The tree is also the shade.', 'A heatwave. It can’t go anywhere.'],
  any: [
    'The plane took seven hours. Just saying.',
    'No adverts. No plot, either.',
    'You could look away. You won’t miss it.',
    'At least one person is watching. It’s you.',
    'Season one has 39 episodes, a year each.',
    'The gardener gets paid in flowers.',
    'If it gets too much, take a break.',
    'Nobody has ever asked for the director’s cut.',
  ],
  done: ['It’s done. Thanks for watching.'],
};

// A new line every ten minutes.
function commentary(now) {
  const day = Math.floor((now - PLANTED) / DAY);
  const turn = Math.floor(now / (10 * MINUTE));
  if (stream.grove.worked >= stream.ends) return COMMENTARY.done[0];
  if (day < 1) return pickFor(COMMENTARY.first, turn);
  const { next } = weather;
  const sky = ['storm', 'snow', 'rain', 'fog', 'wind', 'heat'].find((kind) => next[kind] > 0.5);
  const isAsleep = wakesIn(onTheTree(now), thicket.months) != null;
  const season = ['spring', 'summer', 'autumn', 'asleep'][seasonAt(now)];
  const about = [
    COMMENTARY[isAsleep ? 'asleep' : season],
    COMMENTARY[state.dark ? 'night' : sky] ?? COMMENTARY.any,
    COMMENTARY.any,
  ];
  return pickFor(pickFor(about, turn), turn + 1);
}

// It's live, so there's nothing you can do to it.
const POKES = [
  'It’s live. You can’t skip ahead.',
  'There’s no double speed, either.',
  'Please don’t tap the glass.',
  'You’ll have to wait like everybody else.',
  'It can’t hear you.',
  'Still live.',
];
function poke() {
  if (!stream.grove) return;
  const text = POKES[stream.pokes++ % POKES.length];
  stream.reply = { text, left: 3.6 };
  $('live').textContent = text;
  tellStream();
}

/* ---------- putting it into words ---------- */

function tellStream() {
  const now = Math.max(PLANTED, Date.now());
  const { grove, ends, reply } = stream;
  const day = Math.floor((now - PLANTED) / DAY) + 1;
  const all = Math.round((ends * YEAR_LONG) / DAY / 100) * 100;
  const end = Math.floor(workDone(onTheTree(PLANTED), thicket.months) + ends);
  const isDone = grove.worked >= ends;
  write('when', 'One oak, paying off one flight to New York');
  write('amount', `Day ${digits(day)} of about ${digits(all)}, live from Greenwich`);
  const kg = streamed(Math.min(grove.worked, ends));
  const perSecond = (streamed(grove.worked + 1 / YEAR_LONG) - streamed(grove.worked)) * 1000;
  write('big', kg < 1e-9 ? 'Nothing yet' : isDone ? 'Paid off' : ticking(kg, perSecond));
  $('big').style.setProperty('--fit', Math.min(1, 17 / $('big').textContent.length));
  writeSub(`of ${STREAM_KG} kg soaked up. Ends in ${end}.\n${reply?.text ?? commentary(now)}`);
  $('seek').style.setProperty('--share', `${Math.min(1, grove.worked / ends) * 100}%`);
}

/* ---------- time passes ---------- */

function tickStream(dt) {
  const { grove, reply } = stream;
  const now = Date.now();
  // this makes rightNow() the time on the tree's clock, for everything in thicket.js that asks
  thicket.ahead = onTheTree(now) - now;
  ageTrees();
  changeStreamWeather(now);
  if (state.heading % 4 != seasonAt(now)) goToSeason(seasonAt(now));
  const full = looksLike(grove.tree, grove.age);
  if (full != grove.full) Object.assign(grove, { full, growth: full }, measureTree(grove.tree, full));
  spaceOut();
  thicket.metres = clamp(grove.tall * 1.22, CLOSEST, FURTHEST);
  thicket.settled = true;
  placeThicket(dt, true);
  if (reply && (reply.left -= dt) <= 0) stream.reply = null;
  tellStream();
}

// Instead of the drawing, when the page opens with "?stream".
function tuneIn() {
  const [from, to] = ['LHR', 'JFK'].map((code) => AIRPORTS.get(code));
  Object.assign(state, { from, to });
  const grove = {
    id: 'stream',
    trees: 1,
    name: '',
    waterings: 0,
    watered: '9999',
    risen: 1,
    blooms: 0,
    x: 0,
  };
  stream.grove = { ...grove, tree: treeFrom(STREAM_TREE), planted: onTheTree(PLANTED) };
  const { tree } = stream.grove;
  const share = STREAM_KG / tree.kg + lived(tree, 0) ** LATE;
  stream.ends = share ** (1 / LATE) * tree.years - Math.min(1, tree.years / 2);
  Object.assign(thicket, {
    open: true,
    filled: true,
    groves: [stream.grove],
    // everywhere else a real tree only counts for a part, because many of them die. This one doesn't
    tab: [{ id: 'stream', kind: 'fly', kg: STREAM_KG * SURVIVORS, added: PLANTED }],
  });
  document.body.classList.add('thicket', 'streaming');
  try {
    if (SERVER) history.replaceState(null, '', '/live'); // that's the one to share
  } catch {
    // not every page is allowed to do that
  }
  document.title = 'The slowest live stream in the world | Return Thicket';
  canvas.setAttribute(
    'aria-label',
    'A landscape with one small oak on a hill, and a person waiting next to it',
  );
  tickStream(0);
  measure();
  readOut();
}

$('seek').onclick = poke;
