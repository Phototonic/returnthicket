'use strict';

// Everybody who can drop in on your thicket. The visits are made up. How they get about isn't, and each
// one has a link to where that comes from. visitors.js decides who comes and where they sit.

const inWords = (n) =>
  ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ??
  n.toLocaleString('en-GB');
const capital = (text) => text[0].toUpperCase() + text.slice(1);

// likes:  what brings them, from LIKES below
// sits:   on the person's head, on the sign, on the ground, up in the sky, or by the flowers
// moves:  how they get there: fly, walk, hop, waddle, crawl, sidle or float
// says:   the first thing they say, and what they say if you tap them again
// nudge:  what they say instead of the second one while there aren't enough trees for them
// weather: what they make of rain, snow, heat and wind, and of a storm if that's not just more rain
// how, far, source: for the list. far is what it says where an airline would put the miles
// wide:   how wide the drawing is in centimetres, next to a person of 172. The small ones are bigger
//         than in real life, or nobody would see them
// art:    how it looks when it's sitting there. data-part marks what can move, and takeApart() in moves.js
//         says how that works
//
// The rest is how it moves, and moves.js does that. Angles are in degrees, clockwise with its head on the
// left, and distances are steps in the drawing.
//
// acts:   what it gets up to while it's here, from ACTS. What's in there twice happens more often
// reach:  how far its body, neck and head turn until its beak is on the ground
// nape:   how far its head goes, across and down, to get at its back
// gait:   how it walks
//         speed   how far it gets in a second
//         stride, duty   how far it goes while a foot is on the ground, and which part of a step that is
//         lift    how high a foot comes up after that
//         floor   how far down the ground is, if it has knees
//         head    how far its head moves when it stands up
// flight: takes   how many seconds it needs to get here from 700 pixels away
//         beats   how often it flaps in a second
//         flaps, glides   how many seconds it does that for, and then doesn't
//         up, down, glide   how high and how low its wings go, and where they are when it glides
//         lag     how late the tips are, as a part of a beat
//         level, neck, head   how far its body, neck and head turn in the air, so that it lies flat
//         trail   how far its legs turn to point backwards. Without it they're tucked in
//         lean    how far it leans over to get somewhere, if it does that
//         bob     how far its body goes up and down with every beat
//         heads   it's drawn from above, so it turns to where it's going
// wings:  shoulders   where they're attached, the far one first
//         long    how long one of them is
//         sheets  what it's made of: the colour from above and from below, a shape, and for some the colour
//                 and the width of a line. In the shape a wing lies flat: across is how far back something
//                 is, and down is how far along
//         spread  how much you see of how far back something is and of how high it goes, for the ones that
//                 you don't see from the side
//         blur    they're too fast to see
//         reach   and those stay between these two angles
const VISITORS = [
  {
    kind: 'pigeon',
    name: 'Pigeon',
    likes: 'seeds',
    sits: 'head',
    moves: 'fly',
    says: ['Could have flown.\nTook the Tube.', 'Nice tree.\nI prefer the hair.'],
    nudge: ({ tall }) => tall < 2.5 && 'I’d sit in the tree.\nHave you seen the tree?',
    weather: {
      rain: 'Lovely weather\nfor the Tube.',
      snow: 'Your head’s the only bit\nthat isn’t white.',
      heat: 'Is it me,\nor is your hair warm?',
    },
    how: 'Took the Tube',
    far: '5 stops',
    source: 'https://www.sciencedaily.com/releases/2013/01/130108122724.htm',
    wide: 40,
    box: '0 0 118 96',
    art: `<g data-part="legs 61 80"><path d="M56 80l-2 12h-8M66 80l-1 12h-8" stroke="#ff6a45" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>
      <g data-part="body 61 80"><path data-part="tail 88 66" d="M84 51l13.8 7.5C104.5 63.5 110.5 69 116 75l-19 1-13-4z" fill="#8fa0ab"/>
      <path d="M24 52C24 38 32 24 47 24c2 11 14 14 28 21 8.5 4 16 8.5 22.8 13.5L97 76C86 84 72 87 58 86 36 85 24 70 24 52z" fill="#8fa0ab"/>
      <g data-part="neck 44 52"><path d="M22 26c0 9 2 16 2 26 12 6 28 2 37-10-7-4-12-8-14-18z" fill="#8fa0ab"/>
      <path d="M23 34c5 6 17 6 24-7 2 8 8 12 14 15-8 9-26 14-37 8 0-6-1-11-1-16z" fill="#3c7d6b"/>
      <path d="M24 44c8 6 24 4 33-3l4 2c-8 9-26 14-37 8z" fill="#8a5f86"/>
      <g data-part="head 35 26"><path d="M22 25C22 11 44 9 47 24v3C40 40 28 40 23 34c-.7-3-1-6-1-9z" fill="#8fa0ab"/>
      <path d="M23 22 12 27l12 3z" fill="#45525c"/><path d="M24 21l-6 3 6 2z" fill="#fff8ec"/>
      <g data-part="eye 33 21"><circle cx="33" cy="21" r="4" fill="#ff8a3d"/><circle cx="33" cy="21" r="2" fill="#17201e"/></g></g></g>
      <g data-part="wing 54 56"><path d="M50 52c18-7 38 6 56 22-18 8-40 10-52 3-10-6-12-20-4-25z" fill="#b4c1c8"/>
      <path d="M78 58c-2 8-5 14-10 21l7 1c5-6 9-13 10-18zM92 66c-2 5-4 9-8 13l7-1c4-3 6-6 7-8z" fill="#45525c"/></g></g>`,
    flight: { takes: 3.2, beats: 5.2, up: 78, down: 48, level: -18, neck: 9, head: 9 },
    reach: { body: -26, neck: -44, head: -14 },
    nape: [4, 8],
    acts: ['peck', 'look', 'preen', 'about', 'ruffle', 'flutter', 'tilt'],
    wings: {
      shoulders: [
        [53, 49],
        [58, 54],
      ],
      long: 80,
      sheets: [
        [
          '#b4c1c8',
          '#dfe6e8',
          'M-10 0C-16 12 -20 26 -12 40C-4 54 8 70 21 80C27 66 31 52 30 38C35 26 36 12 33 0C24 -12 -2 -12 -10 0Z',
        ],
        [
          '#45525c',
          '#c3ced4',
          'M4 0L11 0C11 10 9 22 5 34L-2 31C2 20 4 10 4 0ZM20 0L27 0C28 10 27 24 23 38L16 36C20 22 21 10 20 0Z',
        ],
        ['#7f909b', '#a9b7bf', 'M21 80C27 66 31 52 30 38L13 45C14 58 16 70 21 80Z'],
      ],
    },
  },
  {
    kind: 'jay',
    name: 'Jay',
    likes: 'seeds',
    sits: 'sign',
    moves: 'fly',
    says: ['I can bury 5,000 acorns a year.\nThe ones I leave are called oaks.'],
    nudge: ({ trees }) => `And you’ve planted ${inWords(trees)}?\nWell. It’s a start.`,
    weather: {
      wind: 'That’s three acorns down.\nSaves me picking them.',
      snow: 'I left some acorns\nsomewhere under this.',
    },
    how: 'Plants more than you',
    far: '5,000 acorns',
    source:
      'https://community.rspb.org.uk/nature-on-your-doorstep/b/gardeningforwildlife/posts/here-are-the-master-oak-tree-planters-in-action',
    wide: 46,
    box: '0 0 132 100',
    art: `<g data-part="legs 62 80"><path d="M56 80l-2 14h-8M67 80l-1 14h-8" stroke="#a8785a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>
      <g data-part="body 62 80"><path data-part="tail 86 66" d="M84 56l44 22-7 11-42-13z" fill="#2b2430"/>
      <path d="M76 48l26 16-14 10z" fill="#fff8ec"/>
      <path d="M24 48C22 34 34 22 48 22c6 9 18 13 30 22 12 8 18 14 22 24-12 14-32 18-48 14C34 77 26 62 24 48z" fill="#cf957c"/>
      <path d="M24 47c6 11 18 15 28 15 4 10 12 14 24 14-8 6-16 8-24 6C34 77 26 62 24 47z" fill="#e8bfa4"/>
      <g data-part="wing 56 52"><path d="M48 45c15-5 34 3 50 23-14 6-28 7-40 1-10-5-15-18-10-24z" fill="#3a2a33"/>
      <path d="M48 45c8-3 17-2 25 2l-8 13c-8-1-14-4-17-9-1-2-1-5 0-6z" fill="#5aa9d9"/>
      <path d="M54 45l-4 9M60 45l-5 12M66 47l-6 12" stroke="#1d3f58" stroke-width="2" fill="none"/>
      <path d="M75 52c8 4 14 9 19 15l-15 1z" fill="#fff8ec"/></g>
      <g data-part="head 38 38"><path d="M17 28C16 11 40 8 48 22c4 9 0 18-8 22-6 3-12 4-16 4 0-7-6-10-7-20z" fill="#cf957c"/>
      <path d="M18 33c3 4 4 9 7 13 4 0 9-1 12-4-3-5-11-9-19-9z" fill="#fff1dc"/>
      <path d="M20 32c7 0 13 3 14 11-7 1-12-3-14-11z" fill="#2b2430"/>
      <path d="M28 16.5l-2 5M34 14.5l-1 6M40 16.5l-1 5" stroke="#7d4b35" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M18 24 4 28l14 5z" fill="#45394a"/>
      <g data-part="eye 30 25"><circle cx="30" cy="25" r="3.8" fill="#d6ecef"/><circle cx="29.5" cy="25" r="2" fill="#17201e"/></g></g></g>`,
    flight: {
      takes: 3.4,
      beats: 5,
      flaps: 0.62,
      glides: 0.42,
      glide: 0,
      up: 72,
      down: 50,
      level: -22,
      head: 18,
    },
    reach: { body: -44, head: -34 },
    nape: [6, 6],
    acts: ['look', 'peck', 'tilt', 'about', 'look', 'ruffle', 'flutter', 'preen'],
    wings: {
      shoulders: [
        [53, 46],
        [58, 50],
      ],
      long: 74,
      sheets: [
        [
          '#3a2a33',
          '#9c8a92',
          'M-8 0C-15 12 -20 26 -14 40C-8 56 4 68 16 74C28 68 34 54 34 40C38 26 38 12 33 0C24 -11 0 -11 -8 0Z',
        ],
        ['#cf957c', '#d9b3a0', 'M-8 0C-13 8 -17 16 -18 24C-4 26 14 20 33 0C24 -11 0 -11 -8 0Z'],
        ['#5aa9d9', '#a9b9c4', 'M-18 24C-18 32 -16 38 -12 45L0 40C-1 33 -1 28 1 23C-6 25 -12 25 -18 24Z'],
        ['#1d3f58', '#94a6b2', 'M-17 29L0 27L0 30L-16 32ZM-15 36L0 34L0 37L-14 39Z'],
        ['#fff8ec', '#e9dfe0', 'M16 14L30 6C33 14 34 24 33 34L20 32C20 26 18 20 16 14Z'],
      ],
    },
  },
  {
    kind: 'goose',
    name: 'Bar-headed goose',
    likes: 'seeds',
    sits: 'ground',
    moves: 'fly',
    says: ['Came over the Himalayas.\nFlapping, not seated.', 'Seven kilometres up\nand no drinks trolley.'],
    weather: {
      rain: 'Runs right off my back.\nYours doesn’t do that?',
      heat: 'It was nice and cool\nover the Himalayas.',
    },
    how: 'Over the Himalayas',
    far: '7,290 m up',
    source: 'https://news-archive.exeter.ac.uk/2015/january/title_430059_en.html',
    wide: 74,
    box: '0 0 150 122',
    art: `<g data-part="legs 85 90"><path d="M78 92l-2 26H66M92 90v28H82" stroke="#f08a3c" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>
      <g data-part="body 85 90"><path data-part="tail 116 70" d="M112 60c14-2 26-2 36-1-6 12-18 20-34 24z" fill="#3a2a33"/>
      <path d="M36 62c10-15 36-20 58-14 18 5 32 12 42 18-10 16-28 28-54 29-28 1-52-12-46-33z" fill="#c9cfcd"/>
      <g data-part="wing 64 60"><path d="M60 52c24-8 50 2 68 18-14 14-36 20-54 13-14-5-20-22-14-31z" fill="#a9b2b2"/>
      <path d="M74 60l9 3M70 69l9 3M88 62l9 3M84 73l10 3M102 67l9 3" stroke="#fff8ec" stroke-width="2.6" stroke-linecap="round"/></g>
      <g data-part="neck 48 60"><path d="M31 30c-1 14-2 24 5 36 6 6 18 4 26-4-8-6-12-12-12-20 0-6 2-12 2-18z" fill="#7f898a"/>
      <path d="M31 34c0 12 0 22 5 31l5-2c-4-10-4-20-3-30z" fill="#fff8ec"/>
      <g data-part="head 41 26"><path d="M26 24C24 8 50 4 54 20c1 7-1 12-4 16-8 2-16 1-22-3-1-3-2-6-2-9z" fill="#fff8ec"/>
      <path d="M42 10c6 1 10 5 11.5 10l-.5 4-8-3c1-4 0-8-3-11zM40 27c5 2 9 2 13 0l-3 9c-4 1-9 0-12-2z" fill="#2b2430"/>
      <g data-part="jaw 26 26"><path d="M27 23.5 7 26c4 4 12 5 20 4z" fill="#f2a03d"/><path d="M7 26l6-.8v3.8c-3 0-5-1-6-3z" fill="#3a2a33"/></g>
      <path d="M27 19 7 26l20 1z" fill="#f2a03d"/><path d="M7 26l6-2v2.4z" fill="#3a2a33"/>
      <g data-part="eye 36 19"><circle cx="36" cy="19" r="2.5" fill="#17201e"/></g></g></g></g>`,
    flight: { takes: 4.4, beats: 3, up: 60, down: 42, level: -5, neck: -58, head: 56 },
    reach: { body: -9, neck: -112, head: 62 },
    nape: [0, 0],
    acts: ['feed', 'feed', 'look', 'ruffle', 'flutter', 'tilt'],
    wings: {
      shoulders: [
        [66, 51],
        [72, 56],
      ],
      long: 104,
      sheets: [
        [
          '#a9b2b2',
          '#d9dedb',
          'M-14 0C-20 16 -28 34 -18 54C-8 74 8 92 24 104C32 88 38 70 36 52C43 36 44 16 40 0C28 -13 -4 -13 -14 0Z',
        ],
        [
          '#3a2a33',
          '#7f7a80',
          'M24 104C32 88 38 70 36 52C39 46 41 38 42 30L30 34C28 46 22 56 10 64C12 78 16 92 24 104Z',
        ],
        ['#fff8ec', '#eef0ee', 'M2 12L16 14L16 17L2 15ZM-2 26L14 29L14 32L-2 29ZM-6 40L10 44L10 47L-6 43Z'],
      ],
    },
  },
  {
    kind: 'waxwing',
    name: 'Waxwing',
    likes: 'fruit',
    sits: 'sign',
    moves: 'fly',
    says: [
      'Came from Russia for the berries.\nThey’re better by the supermarket.',
      'There are forty of us outside.\nFinally, somewhere to sit.',
    ],
    nudge: ({ trees }) =>
      trees < 40 &&
      `There are forty of us outside.\nYou’ve got ${inWords(trees)} ${trees == 1 ? 'tree' : 'trees'}.`,
    weather: {
      snow: 'Finally.\nFrozen berries.',
      rain: 'Forty of us and one tree.\nBudge up.',
    },
    how: 'Here for the berries',
    far: '1 car park',
    source: 'https://www.rspb.org.uk/birds-and-wildlife/waxwing',
    wide: 40,
    box: '0 0 124 96',
    art: `<g data-part="legs 61 79"><path d="M55 79l-2 12h-8M66 79l-1 12h-8" stroke="#3a2a33" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>
      <g data-part="body 61 79"><g data-part="tail 88 68"><path d="M86 62l32 13-7 11-32-11z" fill="#3a3440"/><path d="M108 71l12 5-7 12-11-4z" fill="#f7c948"/></g>
      <path d="M25 48C22 36 34 28 55 30c7 9 18 13 28 22 7 6 12 11 16 18-14 12-34 14-50 10C33 76 26 62 25 48z" fill="#d3a184"/>
      <path d="M25 47c8 16 22 24 38 27 8 1 14 1 20 0-10 8-22 9-34 6C33 76 26 62 25 47z" fill="#ecd0b2"/>
      <g data-part="wing 54 50"><path d="M48 44c17-2 32 8 50 25-14 6-32 6-42-1-10-7-14-18-8-24z" fill="#7f7480"/>
      <path d="M62 53l7 8" stroke="#fff8ec" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M71 56l7 6" stroke="#e8321f" stroke-width="4" stroke-linecap="round"/>
      <path d="M80 61l9 6" stroke="#f7c948" stroke-width="3.6" stroke-linecap="round"/></g>
      <g data-part="head 38 40"><path data-part="crest 46 22" d="M38 11.3C40 11.3 42 11.4 44 12c10 3 18 4 26 1-3 9-9 14-15 17l-17-4z" fill="#d3a184"/>
      <path d="M18 32C17 16 32 9 44 12c8 3 13 10 11 18-1 9-8 16-16 18-6 1-11 0-14 0-1-6-6-9-7-16z" fill="#d3a184"/>
      <path d="M14 32c7-8 20-13 33-8-7 3-10 9-18 10-6 1-11 0-15-2z" fill="#2b2430"/>
      <path d="M19 36c5 1 9 1 13-1 1 6-2 11-6 12-4-2-6-6-7-11z" fill="#2b2430"/>
      <path d="M18 28 7 32l11 4z" fill="#45394a"/>
      <g data-part="eye 31 27"><circle cx="31" cy="27" r="2.8" fill="#fff8ec"/><circle cx="30.6" cy="27" r="1.5" fill="#17201e"/></g></g></g>`,
    flight: { takes: 3, beats: 7, flaps: 0.5, glides: 0.3, glide: 0, up: 70, down: 48, level: -26, head: 22 },
    reach: { body: -42, head: -36 },
    nape: [6, 6],
    acts: ['crest', 'look', 'peck', 'about', 'ruffle', 'tilt', 'preen'],
    wings: {
      shoulders: [
        [53, 46],
        [58, 50],
      ],
      long: 66,
      sheets: [
        [
          '#7f7480',
          '#cfc3bd',
          'M-9 0C-15 11 -18 22 -11 34C-4 48 6 58 19 66C26 54 30 44 28 32C33 22 34 10 30 0C22 -10 -2 -10 -9 0Z',
        ],
        ['#3a3440', '#9a8f94', 'M19 66C26 54 30 44 28 32L12 38C12 48 14 58 19 66Z'],
        ['#fff8ec', '#e6dcd5', 'M-2 24L12 22L12 26L-3 28Z'],
        ['#e8321f', '#d8a59c', 'M20 14L29 13L30 17L20 18Z'],
        ['#f7c948', '#e3d3a0', 'M22 58L25 48L28 44L29 48L25 56L21 63Z'],
      ],
    },
  },
  {
    kind: 'crow',
    name: 'Crow',
    likes: 'fruit',
    sits: 'sign',
    moves: 'fly',
    says: [
      'Your flights are measured as I fly.\nI’ve never flown straight in my life.',
      'Now that’s a thicket.\nI’ll tell the others.',
    ],
    nudge: ({ trees }) => {
      if (trees == 1) return 'One tree isn’t a thicket.\nIt’s a stick with ambition.';
      if (trees < 10) return `${capital(inWords(trees))} trees isn’t a thicket.\nIt’s a queue.`;
      return trees < 25 && 'I’d call that a hedge.\nA good one, mind.';
    },
    weather: {
      wind: 'In this wind,\nnobody flies as the crow flies.',
      rain: 'It’s raining.\nI’m told that’s my fault.',
    },
    how: 'Never once straight',
    far: 'the long way',
    source: 'https://www.sciencefocus.com/nature/do-crows-actually-fly-in-a-straight-line/',
    wide: 52,
    box: '0 0 140 104',
    art: `<g data-part="legs 70 84"><path d="M62 84l-3 15H49M76 84l-1 15H65" stroke="#1c1520" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>
      <g data-part="body 70 84"><path data-part="tail 98 68" d="M84 47c18 11 36 22 54 36-16 3-30 1-44-3-6-8-10-20-10-33z" fill="#2b2430"/>
      <path d="M27 46C24 32 36 22 54 23c3 9 14 14 30 24 7 4.5 14 8.7 20.8 13.1L102 82c-3-.5-5.5-1.2-8-2-14 8-34 10-48 2C30 74 27 58 27 46z" fill="#2b2430"/>
      <g data-part="wing 62 52"><path d="M55 45c20-3 45 13 74 37-20 2-46 0-60-8-14-8-20-23-14-29z" fill="#463c50"/>
      <path d="M74 58l20 10M70 67l18 8" stroke="#6b5f78" stroke-width="2.6" stroke-linecap="round"/></g>
      <g data-part="head 42 38"><path d="M23 28C22 11 48 7 54 23c3 10-2 20-12 24-5 2-11 2-15-1 0-8-4-10-4-18z" fill="#2b2430"/>
      <path data-part="jaw 26 31" d="M1.5 33c8-2.5 16-4 25.5-4.5V34c-9 2-17 1-25.5-1z" fill="#5a4e60"/>
      <path d="M26 19C16 19 7 24 1 33l1 .2c9-3.2 16-4.2 25-4.7z" fill="#5a4e60"/><path d="M2 33c9-3 16-4 24-5" stroke="#1c1520" stroke-width="1.8" fill="none"/>
      <g data-part="eye 38 24"><circle cx="38" cy="24" r="4" fill="#fff8ec"/><circle cx="37" cy="25" r="2.1" fill="#17201e"/></g>
      <path d="M33 21.5h10" stroke="#2b2430" stroke-width="3.4"/></g></g>`,
    flight: {
      takes: 4,
      beats: 3.2,
      flaps: 1.9,
      glides: 0.5,
      glide: -2,
      up: 62,
      down: 46,
      level: -24,
      head: 20,
    },
    reach: { body: -40, head: -30 },
    nape: [6, 8],
    acts: ['caw', 'look', 'tilt', 'about', 'preen', 'flutter', 'peck'],
    wings: {
      shoulders: [
        [60, 47],
        [66, 52],
      ],
      long: 92,
      sheets: [
        [
          '#463c50',
          '#6b5f78',
          'M-10 0C-18 14 -26 32 -18 50C-12 66 -2 80 8 92L13 78L20 90L23 74L31 82L31 65L38 70C38 60 36 54 34 48C41 34 42 14 38 0C28 -12 -2 -12 -10 0Z',
        ],
        [
          '#2b2430',
          '#463c50',
          'M8 92L13 78L20 90L23 74L31 82L31 65L38 70C38 60 36 54 34 48C39 38 41 26 41 14L30 18C28 32 16 44 -10 64C-4 74 2 84 8 92Z',
        ],
        ['#6b5f78', '#847792', 'M-2 14L18 12L18 15L-2 17ZM-6 28L14 25L14 28L-6 31Z'],
      ],
    },
  },
  {
    kind: 'godwit',
    name: 'Bar-tailed godwit',
    likes: 'water',
    sits: 'ground',
    moves: 'fly',
    says: [
      'Alaska to Tasmania. Eleven days, no stops.\nHow was your legroom?',
      'It was my first big trip.\nI may have missed New Zealand.',
    ],
    weather: {
      wind: 'We wait for a good tailwind.\nYou wait for a gate.',
    },
    how: 'Alaska, no stops',
    far: '13,560 km',
    source:
      'https://usgs.gov/centers/alaska-science-center/news/juvenile-bar-tailed-godwit-b6-sets-world-record',
    wide: 62,
    box: '0 0 134 140',
    art: `<g data-part="legs 84 86"><path d="M78 86l-3 24 3 26M90 84l2 25-2 27" stroke="#3f3036" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path data-part="toes 78 136" d="M78 136h-9" stroke="#3f3036" stroke-width="3" stroke-linecap="round"/><path data-part="toes 90 136" d="M90 136h-9" stroke="#3f3036" stroke-width="3" stroke-linecap="round"/></g>
      <g data-part="body 84 86"><path d="M52 59C48 48 54 36 66 35c2 11 9 14 21 15 17 1 31 7 44 12-12 12-29 26-49 26-18 0-30-13-30-29z" fill="#c4543a"/>
      <g data-part="wing 78 62"><path d="M72 58c16-8 38-2 59 4-14 13-32 19-46 15-13-4-19-13-13-19z" fill="#7d4b35"/>
      <path d="M92 60c13-1 26 0 39 2-9 8-19 13-29 15z" fill="#5f3626"/>
      <path d="M80 62l6 2M78 69l6 2M91 66l7 2M90 73l7 1" stroke="#f0c9a4" stroke-width="2.4" stroke-linecap="round" fill="none"/></g>
      <g data-part="neck 62 58"><path d="M44 46c4 4 8 6 8 13 0 2 0 4 .5 6 10 0 20-6 22.5-17-5-2.5-8-6-9-13z" fill="#c4543a"/>
      <g data-part="head 54 38"><path data-part="jaw 43 38" d="M44 37.5C28 35.5 14 31.5 1 24c13 9 26 14 43 17z" fill="#3f3036"/>
      <path d="M44 36C28 34 14 31 1 24c13 8.5 27 12.5 43 14.5z" fill="#3f3036"/>
      <path d="M46 35c-9 0-18-1-26-4 8 5 17 8 26 10z" fill="#e58f73"/>
      <path d="M42 38c0-14 20-17 24-3 1 8-3 14.5-11 15-7 .4-13-4-13-12z" fill="#c4543a"/>
      <g data-part="eye 51 35"><circle cx="51" cy="35" r="2.3" fill="#17201e"/></g></g></g></g>`,
    flight: { takes: 3.8, beats: 5, up: 60, down: 46, level: -8, neck: 2, head: 2, trail: -84 },
    reach: { body: -30, neck: -44, head: -8 },
    nape: [4, 8],
    acts: ['feed', 'raise', 'feed', 'look', 'ruffle'],
    wings: {
      shoulders: [
        [74, 53],
        [80, 58],
      ],
      long: 92,
      sheets: [
        [
          '#7d4b35',
          '#ecd3bd',
          'M-8 0C-14 14 -20 30 -14 44C-8 60 8 78 26 92C28 76 28 60 24 46C31 32 33 14 29 0C20 -10 -2 -10 -8 0Z',
        ],
        ['#5f3626', '#cfae96', 'M26 92C28 76 28 60 24 46L4 56C8 70 16 82 26 92Z'],
        ['#f0c9a4', '#e0bfa6', 'M2 12L14 13L14 16L2 15ZM-1 24L12 26L12 29L-1 27ZM-3 36L10 38L10 41L-3 39Z'],
      ],
    },
  },
  {
    kind: 'tern',
    name: 'Arctic tern',
    likes: 'water',
    sits: 'sky',
    moves: 'fly',
    says: [
      'Antarctica and back, every year.\nNobody’s offered me points.',
      'I get two summers a year.\nYou get hand luggage.',
    ],
    weather: {
      snow: 'I go to Antarctica for this.\nYou get it at home.',
    },
    how: 'Antarctica and back',
    far: '96,000 km',
    source: 'https://www.ncl.ac.uk/press/articles/archive/2016/06/arctic-terns/',
    wide: 88,
    box: '0 0 170 120',
    art: `<g data-part="body 66 64"><path data-part="wing 58 60" d="M58 60C54 38 60 16 74 2c4 22 6 40 2 60z" fill="#b9c3c4"/>
      <path data-part="tail 94 65" d="M94 62c22-6 42-10 68-6-18 4-34 9-48 15 16 1 30 4 44 11-24 2-46-2-62-8z" fill="#fff8ec"/>
      <path d="M28 62c4-10 20-13 30-8 14 5 30 4 44 9-12 11-32 17-50 15-12-1-22-7-24-16z" fill="#fff8ec"/>
      <path d="M40 72c14 6 40 4 62-9-10 13-32 19-50 17-9-1-12-4-12-8z" fill="#e6d8c3"/>
      <g data-part="head 50 64"><path d="M27 62c3-12 21-16 33-7-8 5-20 7-33 7z" fill="#17302b"/><path d="M28 61 6 67l23 1c-1-2-2-4-1-7z" fill="#ff6a45"/></g>
      <g data-part="wing 62 62"><path d="M56 62c6-24 30-46 74-58-22 20-36 42-46 62z" fill="#dfe3df"/>
      <path d="M56 62c6-24 30-46 74-58C98 22 78 42 68 64z" fill="#fff8ec"/></g>
      <path data-part="legs 82 74" d="M78 77l8 7M84 75l8 6" stroke="#ff6a45" stroke-width="2.4" stroke-linecap="round" fill="none"/></g>`,
    flight: { takes: 3.4, beats: 2.7, flaps: 1.9, glides: 0.9, glide: 2, up: 62, down: 40 },
    wings: {
      shoulders: [
        [58, 59],
        [63, 62],
      ],
      long: 106,
      sheets: [
        [
          '#dfe3df',
          '#fff8ec',
          'M-9 0C-15 14 -22 28 -16 42C-4 64 16 88 42 106C38 86 30 64 19 47C21 30 21 14 17 0C8 -9 -3 -9 -9 0Z',
        ],
        ['#8f9ca0', '#a9b5b8', 'M42 106C38 86 30 64 19 47L16 50C24 66 32 86 42 106Z'],
      ],
    },
  },
  {
    kind: 'stork',
    name: 'White stork',
    likes: 'water',
    sits: 'ground',
    moves: 'fly',
    says: ['I don’t do babies.\nI do Cape Town.', 'My nest can weigh a tonne.\nThis lot might just hold it.'],
    nudge: ({ trees, tall }) =>
      (trees < 10 || tall < 4) && 'My nest can weigh a tonne.\nI’d plant a few more, if I were you.',
    weather: {
      rain: 'And this is why\nI winter in Cape Town.',
    },
    how: 'Winters in Cape Town',
    far: '13,000 km',
    source: 'https://www.croatiaweek.com/croatian-love-story-klepetan-returns-to-malena-again/',
    wide: 62,
    box: '0 0 122 188',
    art: `<g data-part="legs 68 108"><path d="M64 108v75" stroke="#ff6a45" stroke-width="4.4" stroke-linecap="round"/><path data-part="toes 64 183" d="M64 183H53" stroke="#ff6a45" stroke-width="4.4" stroke-linecap="round"/>
      <g data-part="thigh 77 106"><path d="M77 106l14 24" stroke="#ff6a45" stroke-width="4.4" stroke-linecap="round"/><path data-part="shin 91 130" d="M91 130l-19 11" stroke="#ff6a45" stroke-width="4.4" stroke-linecap="round"/></g></g>
      <g data-part="body 68 108"><path d="M40 66c10-9 28-8 42 3 14 10 26 18 36 32-14 12-36 18-54 13-18-5-30-20-29-34 0-6 2-11 5-14z" fill="#fff8ec"/>
      <path d="M38 84c6 14 22 24 44 26-6 5-12 6-18 4-16-4-27-17-26-30z" fill="#e6d8c3"/>
      <g data-part="wing 60 78"><path d="M64 86c18-6 38 2 56 17-14 14-36 18-50 12-12-5-14-23-6-29z" fill="#2b2430"/>
      <path d="M54 72c16-7 36 1 52 19-18 4-36 5-48-3-7-5-8-12-4-16z" fill="#f7ecd9"/></g>
      <g data-part="neck 58 70"><path d="M30 24 56 21c3 10-1 18 0 28 1 9 8 13 16 16l-26 14c-8-8-10-20-9-32 0-7-7-13-7-23z" fill="#fff8ec"/>
      <g data-part="head 43 23"><path d="M30 24c1-14 22-16 26-3 1.8 8-4 15-13 15.5-7 .5-13-4.5-13-12.5z" fill="#fff8ec"/>
      <path data-part="jaw 33 22" d="M31 18 2 52l5 1 30-22z" fill="#ff6a45"/><path d="M31 18 2 52l33-28z" fill="#ff8a62"/>
      <g data-part="eye 41 20"><path d="M34 21c4-4 10-4 13-1-4 4-9 4-13 1z" fill="#3a2a33"/><circle cx="41" cy="20" r="1.5" fill="#fff8ec"/></g></g></g></g>`,
    flight: {
      takes: 5.6,
      beats: 1.9,
      flaps: 2.2,
      glides: 1.1,
      glide: -3,
      up: 50,
      down: 38,
      level: -14,
      neck: -62,
      head: 100,
      trail: -76,
    },
    reach: { body: -26, neck: -72, head: 12 },
    nape: [0, 0],
    acts: ['clatter', 'feed', 'ruffle', 'clatter', 'tilt'],
    wings: {
      shoulders: [
        [59, 74],
        [66, 80],
      ],
      long: 132,
      sheets: [
        [
          '#2b2430',
          '#3a3040',
          'M-14 0C-22 18 -32 40 -22 62C-14 86 -2 110 12 132L18 112L28 128L31 104L42 116L42 92L52 100C52 82 50 72 46 62C54 42 54 18 48 0C34 -14 -4 -14 -14 0Z',
        ],
        [
          '#fff8ec',
          '#fff8ec',
          'M-14 0C-22 18 -32 40 -22 62C-19 72 -15 82 -10 92C2 84 14 66 20 46C26 28 34 14 48 0C34 -14 -4 -14 -14 0Z',
        ],
      ],
    },
  },
  {
    kind: 'turtle',
    name: 'Leatherback turtle',
    likes: 'water',
    sits: 'ground',
    moves: 'crawl',
    says: [
      'Swam 20,000 km.\nThe hill was the hard part.',
      'It took me 647 days.\nTell me about your delay again.',
    ],
    weather: {
      rain: 'At last.\nSomebody’s put the sea on.',
      heat: 'Nice beach.\nWhere have you put the sea?',
    },
    how: 'Indonesia to Oregon',
    far: '20,558 km',
    source: 'https://www.guinnessworldrecords.com/world-records/34159-longest-reptile-migration',
    wide: 78,
    box: '0 0 172 82',
    art: `<path data-part="back 136 64" d="M130 60c8 7 18 13 31 15-1-9-8-17-17-22z" fill="#2b4249"/>
      <g data-part="body 100 74"><g data-part="head 44 54"><path d="M46 50C38 34 14 30 6 43c-4 9 3 17 16 17 10 0 20-2 28-4z" fill="#4d7078"/>
      <path d="M24 43h1M34 42h1M36 51h1" stroke="#cfe3e3" stroke-width="3" stroke-linecap="round"/>
      <path d="M6 51c5 2 10 1 14-2" stroke="#1f3238" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      <g data-part="eye 16 42"><circle cx="16" cy="42" r="3" fill="#17201e"/><circle cx="15" cy="41" r="1" fill="#fff8ec"/></g></g>
      <path d="M34 60C38 26 74 10 106 17c27 6 46 23 63 45-20 9-46 13-74 13-26 0-50-6-61-15z" fill="#35525a"/>
      <path d="M44 55c36-12 76-8 118 7M52 41c28-14 64-10 102 14M68 27c22-6 46-1 70 15" stroke="#6b8f97" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <path d="M84 33h1M108 32h1M92 48h1M120 48h1M74 58h1M104 60h1M136 58h1" stroke="#cfe3e3" stroke-width="3.4" stroke-linecap="round"/></g>
      <path data-part="front 66 60" d="M62 58c-18 4-32 11-42 23 21 3 42-2 58-16z" fill="#2b4249"/>`,
    acts: ['gasp', 'heave'],
  },
  {
    kind: 'crab',
    name: 'Red crab',
    likes: 'water',
    sits: 'ground',
    moves: 'sidle',
    says: [
      'Walked to the beach with a few\nmillion others. They closed the road.',
      'We’ve got our own bridge.\nWhat have you got, a lounge?',
    ],
    weather: {
      rain: 'That’s the signal.\nEverybody to the beach!',
      snow: 'What’s this? I know rain,\nand I know no rain.',
      heat: 'I should be at home,\nwith leaves stuffed in the door.',
    },
    how: 'Sideways, to the sea',
    far: '680 m a day',
    source: 'https://www.journals.uchicago.edu/doi/10.2307/1543512',
    wide: 52,
    box: '0 0 140 86',
    art: `<g stroke-linecap="round" stroke-linejoin="round" fill="none"><g data-part="body 70 80">
      <g data-part="leg1 46 48"><path d="M46 48L21 42" stroke="#a92a1c" stroke-width="7.5"/><path d="M21 42L3 78" stroke="#c4382a" stroke-width="4.6"/></g>
      <g data-part="leg2 49 54"><path d="M49 54L26 52" stroke="#a92a1c" stroke-width="7.5"/><path d="M26 52L12 82" stroke="#c4382a" stroke-width="4.6"/></g>
      <g data-part="leg3 54 59"><path d="M54 59L33 60" stroke="#a92a1c" stroke-width="7.5"/><path d="M33 60L25 84" stroke="#c4382a" stroke-width="4.6"/></g>
      <g data-part="leg4 60 62"><path d="M60 62L45 65" stroke="#a92a1c" stroke-width="7.5"/><path d="M45 65L41 84" stroke="#c4382a" stroke-width="4.6"/></g>
      <g data-part="leg5 94 48"><path d="M94 48L119 42" stroke="#a92a1c" stroke-width="7.5"/><path d="M119 42L137 78" stroke="#c4382a" stroke-width="4.6"/></g>
      <g data-part="leg6 91 54"><path d="M91 54L114 52" stroke="#a92a1c" stroke-width="7.5"/><path d="M114 52L128 82" stroke="#c4382a" stroke-width="4.6"/></g>
      <g data-part="leg7 86 59"><path d="M86 59L107 60" stroke="#a92a1c" stroke-width="7.5"/><path d="M107 60L115 84" stroke="#c4382a" stroke-width="4.6"/></g>
      <g data-part="leg8 80 62"><path d="M80 62L95 65" stroke="#a92a1c" stroke-width="7.5"/><path d="M95 65L99 84" stroke="#c4382a" stroke-width="4.6"/></g>
      <g data-part="stalk1 60 30"><path d="M60 31L58 18" stroke="#c4382a" stroke-width="4"/><g data-part="eye 58 15"><circle cx="58" cy="15" r="5" fill="#17201e"/><circle cx="56.5" cy="13.5" r="1.5" fill="#fff8ec"/></g></g><g data-part="stalk2 80 30"><path d="M80 31L82 18" stroke="#c4382a" stroke-width="4"/><g data-part="eye 82 15"><circle cx="82" cy="15" r="5" fill="#17201e"/><circle cx="80.5" cy="13.5" r="1.5" fill="#fff8ec"/></g></g>
      <path d="M70 25C95 25 108 34 106 46 103 59 88 66 70 66S37 59 34 46C32 34 45 25 70 25z" fill="#e0342a"/>
      <path d="M70 66C52 66 37 59 34 46c12 8 24 11 36 11s24-3 36-11c-3 13-18 20-36 20z" fill="#b92b1f"/>
      <path d="M52 33c5-3 10-4 15-4" stroke="#ff8a6b" stroke-width="3.4"/>
      <path d="M61 41c1 3 1 5-1 7M79 41c-1 3-1 5 1 7M62 45h16" stroke="#b92b1f" stroke-width="2.6"/>
      <path d="M63 59c4 2 10 2 14 0" stroke="#5f1710" stroke-width="2.6"/>
      <g data-part="claw1 46 44"><path d="M46 44 C36 46 24 44 20 34" stroke="#c4382a" stroke-width="8"/>
      <g data-part="pinch1 19 24"><path d="M14 26 C8 18 8 8 14 2 C17 8 19 16 22 24 Z" fill="#e0452f"/><path d="M14 2 C15 5 16 8 17 11" stroke="#fff3e2" stroke-width="2.4"/></g>
      <path d="M12 30 C10 22 18 20 22 20 C22 12 24 6 30 3 C36 12 34 28 28 35 C22 40 14 38 12 30 Z" fill="#e0452f"/><path d="M30 3 C28 5 27 7 26 10" stroke="#fff3e2" stroke-width="2.4"/></g>
      <g data-part="claw2 94 44"><path d="M94 44 C104 46 116 44 120 34" stroke="#c4382a" stroke-width="8"/>
      <g data-part="pinch2 121 24"><path d="M126 26 C132 18 132 8 126 2 C123 8 121 16 118 24 Z" fill="#e0452f"/><path d="M126 2 C125 5 124 8 123 11" stroke="#fff3e2" stroke-width="2.4"/></g>
      <path d="M128 30 C130 22 122 20 118 20 C118 12 116 6 110 3 C104 12 106 28 112 35 C118 40 126 38 128 30 Z" fill="#e0452f"/><path d="M110 3 C112 5 113 7 114 10" stroke="#fff3e2" stroke-width="2.4"/></g></g></g>`,
    acts: ['snip', 'snip', 'beckon', 'nibble', 'duck'],
  },
  {
    kind: 'snail',
    name: 'Snail',
    likes: 'nothing',
    sits: 'sign',
    moves: 'crawl',
    says: ['Set off on Tuesday.\nDon’t ask which one.', 'A metre an hour.\nAnd I was flooring it.'],
    weather: {
      rain: 'Perfect conditions.\nI could be at the gate by Friday.',
      heat: 'I’m sealing myself in.\nKnock when it rains.',
    },
    how: 'Left on Tuesday',
    far: '25 m a day',
    source: 'https://news-archive.exeter.ac.uk/2013/august/title_315519_en.html',
    wide: 30,
    box: '0 0 112 78',
    art: `<g data-part="horn 16 40"><path d="M16 38 8 14" stroke="#c99a72" stroke-width="3" stroke-linecap="round"/><circle cx="8" cy="13" r="3.4" fill="#17201e"/></g>
      <g data-part="horn 23 39"><path d="M23 37l3-24" stroke="#c99a72" stroke-width="3" stroke-linecap="round"/><circle cx="26" cy="12" r="3.4" fill="#17201e"/></g>
      <g data-part="body 70 75"><path d="M10 46c-1-11 16-15 20-4 4 14 16 18 32 18 22 0 36 6 48 15H22C12 75 11 60 10 46z" fill="#e3c19c"/>
      <path d="M22 75c-4 0-7-3-9-8 30 4 62-2 97 8z" fill="#cda57d"/></g>
      <g data-part="shell 66 64"><circle cx="64" cy="38" r="27" fill="#f2b33d"/>
      <path d="M64 11a27 27 0 0 1 0 54c14-10 15-42 0-54z" fill="#d99a28"/>
      <path d="M64 56c-26 0-23-34 2-32 18 2 17 26 0 25-12-1-11-16 0-16 7 0 7 9 1 9" stroke="#9c5f1a" stroke-width="3.6" stroke-linecap="round" fill="none"/></g>`,
    acts: ['hide'],
  },
  {
    kind: 'spider',
    name: 'Spider',
    likes: 'nothing',
    sits: 'sky',
    moves: 'float',
    says: ['Came by balloon.\nMade it myself.', 'We landed on Darwin’s ship once.\nNobody had a ticket.'],
    nudge: ({ trees }) => trees == 1 && 'I’d spin you a web.\nIt needs a second tree.',
    weather: {
      wind: 'Perfect wind.\nWe’re boarding now.',
      rain: 'All balloons are grounded.\nNobody’s offered me a voucher.',
    },
    how: 'By home-made balloon',
    far: '1,600 km',
    source: 'https://en.wikipedia.org/wiki/Ballooning_(spider)',
    wide: 30,
    box: '0 0 90 148',
    art: `<path data-part="silk 45 118" d="M45 118C40 80 20 50 26 2M45 118c0-36 6-70 2-114M45 118c5-34 24-60 20-108" stroke="#fff8ec" stroke-width="1.7" fill="none"/>
      <g data-part="body 45 118"><path data-part="left 45 126" d="M45 124c-10-8-18-6-24-14M45 126c-12-2-20 2-28-4M45 130c-10 2-14 8-24 8" stroke="#3a2a33" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <path data-part="right 45 126" d="M45 124c10-8 18-6 24-14M45 126c12-2 20 2 28-4M45 130c10 2 14 8 24 8" stroke="#3a2a33" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <circle cx="45" cy="120" r="6" fill="#3a2a33"/><g data-part="tail 45 124"><ellipse cx="45" cy="133" rx="9" ry="11" fill="#5d4452"/>
      <path d="M45 125v10M41 130h8" stroke="#fff8ec" stroke-width="2.4" stroke-linecap="round"/></g></g>`,
    acts: [],
  },
  {
    kind: 'ibis',
    name: 'White ibis',
    likes: 'nothing',
    sits: 'ground',
    moves: 'fly',
    says: ['I was told there’d be bins.', 'My wetlands dried up.\nSo I went into catering.'],
    weather: {
      rain: 'Puddles.\nIt’s like the old days.',
      heat: 'The bins are coming along\nnicely in this.',
    },
    how: 'Here for the bins',
    far: '30 km',
    source: 'https://australianmuseum.net.au/blogpost/Carb-loading-Ibis-are-long-term-stayers',
    wide: 62,
    box: '0 0 140 132',
    art: `<g data-part="legs 82 86"><path d="M74 84l-3 43M89 84l1 43" stroke="#3a2a33" stroke-width="4.2" stroke-linecap="round"/>
      <path data-part="toes 71 127" d="M71 127H60" stroke="#3a2a33" stroke-width="4.2" stroke-linecap="round"/><path data-part="toes 90 127" d="M90 127H79" stroke="#3a2a33" stroke-width="4.2" stroke-linecap="round"/></g>
      <g data-part="body 82 86"><g data-part="tail 102 70"><path d="M96 60c14 2 30 12 42 25-16 5-32 3-44-4z" fill="#2b2430"/><path d="M106 66l11 14M116 70l11 12" stroke="#5b5066" stroke-width="2.4" stroke-linecap="round"/></g>
      <path d="M44 56c13-15 37-15 55-5 12 7 18 13 22 20-14 14-28 20-42 21-22 2-40-8-42-22 0-6 3-10 7-14z" fill="#fff8ec"/>
      <path d="M38 72c10 12 32 18 58 14-20 12-56 8-58-14z" fill="#e6d8c3"/>
      <g data-part="neck 50 60"><path d="M34 22 58 23c2 9-5 14-4 22 0 6 5 9 9 12l-20 13c-7-7-8-16-7-24 1-8-5-12-2-24z" fill="#2b2430"/>
      <path d="M46 48c1 8 4 13 9 18M52 45c1 7 4 11 9 15" stroke="#6b5f78" stroke-width="2" stroke-linecap="round" fill="none"/>
      <g data-part="head 46 24"><path d="M34 22c3-11 21-12 24 1 1.4 6-1.5 12-10 13-8 .5-14.5-6-14-14z" fill="#2b2430"/>
      <path data-part="jaw 37 26" d="M37 23C20 23 7 38 1 60 12 40 24 31 37 31z" fill="#453a4b"/><path d="M37 17C18 15 5 32 1 60 10 40 22 28 37 27z" fill="#453a4b"/>
      <g data-part="eye 45 22"><circle cx="45" cy="22" r="3.2" fill="#fff8ec"/><circle cx="44.5" cy="22" r="1.7" fill="#17201e"/></g></g></g></g>`,
    flight: {
      takes: 4.4,
      beats: 3.1,
      flaps: 1.4,
      glides: 0.8,
      glide: -4,
      up: 60,
      down: 44,
      level: -12,
      neck: -52,
      head: 62,
      trail: -80,
    },
    reach: { body: -24, neck: -46, head: -4 },
    nape: [0, 0],
    acts: ['feed', 'feed', 'look', 'ruffle', 'flutter'],
    wings: {
      shoulders: [
        [66, 53],
        [72, 58],
      ],
      long: 104,
      sheets: [
        [
          '#fff8ec',
          '#f1e6d6',
          'M-12 0C-18 16 -26 34 -18 52C-10 72 4 90 18 104C28 90 34 72 34 54C42 38 44 16 40 0C28 -13 -4 -13 -12 0Z',
        ],
        ['#2b2430', '#3a3040', 'M18 104C24 96 28 88 30 78L12 82C13 90 15 98 18 104Z'],
        [
          '#e6d8c3',
          '#e0d3c0',
          'M34 54C42 38 44 16 40 0L32 -4C34 14 32 34 24 52C20 62 16 72 12 82L30 78C33 70 34 62 34 54Z',
        ],
      ],
    },
  },
  {
    kind: 'monarch',
    name: 'Monarch',
    likes: 'flowers',
    sits: 'flowers',
    moves: 'fly',
    says: [
      'Canada to Mexico on flower juice.\nI weigh half a gram.',
      'Four thousand kilometres,\nand I’m basically a napkin.',
    ],
    weather: {
      rain: 'I don’t do rain.\nI’m basically a napkin.',
      wind: 'Could you hold on to me?\nHalf a gram, remember.',
    },
    how: 'Canada to Mexico',
    far: '4,000 km',
    source: 'https://entnemdept.ufl.edu/walker/ufbir/chapters/chapter_35.shtml',
    wide: 32,
    box: '0 0 110 88',
    art: `<g data-part="body 55 48"><g data-part="wing 54 43"><path d="M55 40C40 6 16 0 4 8c0 22 16 38 48 40z" fill="#ff8a3d" stroke="#2b1f26" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M52 48C28 48 18 62 26 82c18 2 28-14 28-32z" fill="#ff6a45" stroke="#2b1f26" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M52 44C40 30 26 20 10 14M52 46C38 40 24 36 14 32M50 52c-8 6-14 14-18 26" stroke="#2b1f26" stroke-width="2.4" stroke-linecap="round" fill="none"/></g>
      <g data-part="wing 56 43"><path d="M55 40C70 6 94 0 106 8c0 22-16 38-48 40z" fill="#ff8a3d" stroke="#2b1f26" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M58 48c24 0 34 14 26 34-18 2-28-14-28-32z" fill="#ff6a45" stroke="#2b1f26" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M58 44c12-14 26-24 42-30M58 46c14-6 28-10 38-14M60 52c8 6 14 14 18 26" stroke="#2b1f26" stroke-width="2.4" stroke-linecap="round" fill="none"/></g>
      <path d="M55 34v34" stroke="#2b1f26" stroke-width="6" stroke-linecap="round"/><path data-part="feelers 55 33" d="M54 32c-2-8-6-12-10-14M56 32c2-8 6-12 10-14" stroke="#2b1f26" stroke-width="2" stroke-linecap="round" fill="none"/></g>`,
    flight: {
      takes: 4.2,
      beats: 4.4,
      flaps: 0.8,
      glides: 0.7,
      glide: 24,
      up: 74,
      down: 10,
      lean: 34,
      bob: 6,
    },
    wings: {
      spread: [1, 0.35],
      shoulders: [
        [54, 43],
        [56, 43],
      ],
      long: 50,
      sheets: [
        ['#ff8a3d', '#ff8a3d', 'M-3 -1C-37 14 -43 38 -35 50C-13 50 3 34 5 2Z', '#2b1f26', 2.6],
        ['#ff6a45', '#ff6a45', 'M5 2C5 26 19 36 39 28C41 10 25 0 7 0Z', '#2b1f26', 2.6],
        [
          'none',
          'none',
          'M1 2C-13 14 -23 28 -29 44M3 2C-3 16 -7 30 -11 40M9 4C15 12 23 18 35 22',
          '#2b1f26',
          2.4,
        ],
      ],
    },
  },
  {
    kind: 'hummingbird',
    name: 'Hummingbird',
    likes: 'flowers',
    sits: 'flowers',
    moves: 'fly',
    says: [
      'Eight hundred kilometres over the sea.\nOn sugar water.',
      'Three grams.\nWhat did your suitcase weigh?',
    ],
    weather: {
      rain: 'I just shake it off.\nIn mid-air. You should try it.',
    },
    how: 'Over the sea, no stops',
    far: '800 km',
    source: 'https://home.nps.gov/articles/netn-species-spotlight-ruby-throated-hummingbird.htm',
    wide: 32,
    box: '0 0 112 102',
    art: `<g data-part="body 58 56"><path data-part="tail 63 76" d="M56 78l12 22 9-4-8-24z" fill="#1f5c47"/>
      <path data-part="wing 62 48" d="M60 46C62 22 80 8 104 0c-2 24-16 42-36 52z" fill="#b9d6cf"/>
      <path d="M31.5 36C34 24 52 20 58 34c2 8 11 12 13 23 2 10-3 20-9 28-11-4-21-14-25-26-2-7-6.5-13.5-5.5-23z" fill="#2f8f6b"/>
      <path d="M36 48c2 14 10 28 26 37 1-13-6-29-15-39z" fill="#eef0e2"/>
      <g data-part="head 45 40"><path d="M31 34c4-13 23-13 27 0-1 6-3 10-6.8 13L38 50c-1.5-3-8.5-7-7-16z" fill="#2f8f6b"/><path d="M31 38c6 3 13 4 20 3 0 8-5 12-10 13-5-3-9-9-10-16z" fill="#e0342a"/>
      <path d="M33 31 2 39" stroke="#17201e" stroke-width="2.8" stroke-linecap="round"/>
      <g data-part="eye 41 32"><circle cx="41" cy="32" r="2.7" fill="#17201e"/><circle cx="40.2" cy="31.2" r=".9" fill="#fff8ec"/></g></g>
      <path data-part="wing 60 46" d="M56 45C46 24 50 8 62 0c12 14 12 34 3 48z" fill="#eaf4ee"/></g>`,
    flight: { takes: 3, beats: 23, up: 0, down: 0, lean: 26 },
    wings: {
      blur: true,
      shoulders: [
        [62, 50],
        [58, 48],
      ],
      long: 54,
      reach: [-46, 70],
      sheets: [
        ['#eaf4ee', '#eaf4ee', 'M0 0L-36 -35A50 50 0 0 1 47 -17Z'],
        ['#eaf4ee', '#eaf4ee', 'M-4 0C-10 -18 -7 -40 4 -54C12 -38 12 -16 5 0Z'],
        ['#eaf4ee', '#eaf4ee', 'M-4 0C-10 -18 -7 -40 4 -54C12 -38 12 -16 5 0Z'],
        ['#eaf4ee', '#eaf4ee', 'M-4 0C-10 -18 -7 -40 4 -54C12 -38 12 -16 5 0Z'],
        ['#eaf4ee', '#eaf4ee', 'M-4 0C-10 -18 -7 -40 4 -54C12 -38 12 -16 5 0Z'],
      ],
    },
  },
  {
    kind: 'swift',
    name: 'Swift',
    likes: 'anything',
    sits: 'sky',
    moves: 'fly',
    says: ['Ten months without landing.\nNo jet. No relation.', 'I eat up here as well.\nNo tray table.'],
    weather: {
      storm: 'We fly round these.\nYou sit on the runway.',
      rain: 'No window seat.\nIt’s all window.',
    },
    how: 'No relation',
    far: '10 months',
    source: 'https://www.lunduniversity.lu.se/article/watch-bird-can-stay-ten-months-air-without-landing',
    wide: 60,
    box: '0 0 120 84',
    art: `<g data-part="body 61 40"><path data-part="wing 57 26" d="M3 50C18 24 38 13 54 17l7 13-12 6C35 32 18 36 3 50z" fill="#3a2a33"/>
      <path data-part="wing 64 26" d="M67 17c17-4 37 7 50 33-15-14-32-18-46-14l-10-6z" fill="#4d3843"/>
      <path d="M61 11.8c-3.2 0-5.9 1.7-7 5.2l-5 19 4 17-7 25 15-15z" fill="#3a2a33"/><path d="M61 12c3 0 5 1 6 5l4 19-4 17 8 25-14-15z" fill="#4d3843"/>
      <path d="M56 17c1-4 8-4 9 0l-2 7h-5z" fill="#e9d6bd"/></g>`,
    flight: {
      takes: 2.6,
      beats: 7.5,
      flaps: 0.55,
      glides: 0.95,
      glide: 8,
      up: 40,
      down: 34,
      heads: true,
      bob: 0,
    },
    wings: {
      spread: [1, 0.2],
      shoulders: [
        [57, 26],
        [64, 26],
      ],
      long: 53,
      sheets: [['#4d3843', '#3a2a33', 'M-8 -5L-9 3C-13 20 -2 40 24 53C10 38 6 21 10 7L14 -5Z']],
    },
  },
  {
    kind: 'cat',
    name: 'Cat',
    likes: 'anything',
    sits: 'ground',
    moves: 'walk',
    says: ['I live next door.\nThis is mine now.', 'I’ve claimed the lot.\nYou may stay.'],
    nudge: ({ trees }) => {
      if (trees == 1) return 'I’ve claimed the tree.\nGet another. I’ll claim that too.';
      const all = trees == 2 ? 'both' : `all ${inWords(trees)}`;
      return trees < 25 && `I’ve claimed ${all} trees.\nGet more. I’ll claim those too.`;
    },
    weather: {
      rain: 'It’s raining.\nDo something about it.',
      snow: 'There’s something wrong\nwith the floor.',
      heat: 'It’s too hot to own things.\nYou can have it back.',
    },
    how: 'Lives next door',
    far: '1 fence',
    wide: 40,
    box: '0 0 98 118',
    art: `<g data-part="stride 38 84" display="none" fill="none" stroke-linecap="round" stroke-linejoin="round"><g data-leg="42 82 1 .5"><path stroke="#b9652b" stroke-width="8"/><path d="M0 0h-5" stroke="#dcc9ae" stroke-width="6.5"/></g><g data-leg="92 80 -1 0"><path stroke="#b9652b" stroke-width="8.5"/><path d="M0 0h-5" stroke="#dcc9ae" stroke-width="6.5"/></g>
      <path data-part="tail2 100 70" d="M100 70C120 70 124 48 116 36 111 29 117 22 123 26" stroke="#c9702f" stroke-width="9" stroke-linecap="round" fill="none"/>
      <path d="M26 66C36 56 56 62 72 61 88 59 103 62 105 75 106 85 99 91 88 90 72 86 58 92 42 91 30 90 24 78 26 66z" fill="#e38b45"/>
      <path d="M26 66C24 78 30 90 42 91 41 82 36 72 26 66z" fill="#fff1dc"/><path d="M58 62l2 9M70 61.5l2 9M82 61l1 9" stroke="#c9702f" stroke-width="3" stroke-linecap="round"/>
      <g data-leg="36 82 1 0"><path stroke="#e38b45" stroke-width="8.5"/><path d="M0 0h-5" stroke="#fff1dc" stroke-width="7"/></g><path d="M84 68c10-6 22 2 20 15-2 9-14 10-18 4-4-5-6-13-2-19z" fill="#d07a37"/><g data-leg="94 82 -1 .5"><path stroke="#d07a37" stroke-width="9"/><path d="M0 0h-5" stroke="#fff1dc" stroke-width="7"/></g></g>
      <g data-part="sit 40 114"><path data-part="tail 66 110" d="M66 110c24 4 34-16 20-32" stroke="#c9702f" stroke-width="10" stroke-linecap="round" fill="none"/>
      <path d="M26 54c14-10 32-4 40 12 9 16 14 32 8 48H26c-5-20-5-42 0-60z" fill="#e38b45"/>
      <path d="M46 115c-3-20 8-36 21-33 12 3 14 22 6 33z" fill="#d07a37"/>
      <path d="M27 58c8 4 13 18 12 34l-3 22h-9c-5-20-5-40 0-56z" fill="#fff1dc"/>
      <path d="M31 84v26M43 86v24" stroke="#e38b45" stroke-width="8" stroke-linecap="round"/>
      <path d="M26 113h7M38 113h7" stroke="#fff1dc" stroke-width="7" stroke-linecap="round"/>
      <path d="M58 64l9-4M62 74l10-3" stroke="#c9702f" stroke-width="3" stroke-linecap="round"/></g>
      <g data-part="head 32 56"><path data-part="ear1 14 24" d="M10 34 8 8l17 11.3z" fill="#e38b45"/><path data-part="ear2 50 24" d="M55 34 57 8 40 19.3z" fill="#e38b45"/>
      <path d="M10 36 9.4 26 23 18c6-2 13-2 19 0l13.6 8L55 36c0 14-10 22-23 22S10 50 10 36z" fill="#e38b45"/>
      <path data-part="ear1 14 24" d="M13 14l1 11 8-5z" fill="#f4b8a0"/><path data-part="ear2 50 24" d="M52 14l-1 11-8-5z" fill="#f4b8a0"/>
      <path d="M32 19v8M26 20l1 6M38 20l-1 6" stroke="#c9702f" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M22 44c4-4 16-4 20 0 1 8-4 13-10 13s-11-5-10-13z" fill="#fff1dc"/>
      <path data-part="asleep 32 35" d="M17 35c3 3 8 3 10 0M37 35c3 3 8 3 10 0" stroke="#17201e" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <g data-part="awake 32 35" display="none"><g data-part="eye 32 35"><ellipse cx="22" cy="34" rx="5" ry="5.6" fill="#f7c948"/><ellipse cx="42" cy="34" rx="5" ry="5.6" fill="#f7c948"/><ellipse cx="22" cy="34" rx="2.2" ry="4.8" fill="#17201e"/><ellipse cx="42" cy="34" rx="2.2" ry="4.8" fill="#17201e"/></g></g>
      <path d="M29.5 43h5L32 46.5z" fill="#c4543a"/><path d="M32 47c0 3-3 4-5 3M32 47c0 3 3 4 5 3" stroke="#7d4b35" stroke-width="1.8" stroke-linecap="round" fill="none"/></g>`,
    gait: { speed: 150, stride: 34, lift: 9, duty: 0.62, floor: 113, head: [-8, 13] },
    acts: ['wake', 'ears', 'wake'],
  },
  {
    kind: 'owl',
    name: 'Barn owl',
    likes: 'dark',
    sits: 'sign',
    moves: 'fly',
    says: ['You didn’t hear me come in.\nThat’s the idea.', 'Good branches, these.\nI’ve told nobody.'],
    nudge: ({ tall }) => tall < 3 && 'I’d like a branch, please.\nOne that holds an owl.',
    weather: {
      rain: 'Silent, yes.\nWaterproof, no.',
    },
    how: 'Didn’t make a sound',
    far: 'shh',
    source: 'https://www.audubon.org/magazine/silent-flight-of-owls-explained',
    wide: 40,
    box: '0 0 80 116',
    art: `<g data-part="body 40 108"><path d="M40 6C64 6 72 26 70 52c-2 30-12 52-30 58C22 104 12 82 10 52 8 26 16 6 40 6z" fill="#d8a763"/>
      <path d="M40 60c10 0 17 8 15 22-2 13-8 22-15 26-7-4-13-13-15-26-2-14 5-22 15-22z" fill="#fff1dc"/>
      <path d="M34 72h2M44 76h2M37 84h2M43 90h2" stroke="#b98545" stroke-width="3" stroke-linecap="round"/>
      <path data-part="wing 40 60" d="M62 44c12 14 10 42-8 60 0-22 2-40 8-60zM18 44C6 58 8 86 26 104c0-22-2-40-8-60z" fill="#b98545"/>
      <g data-part="head 40 42"><ellipse cx="40" cy="32" rx="28" ry="24.5" fill="#d8a763"/>
      <path d="M40 12c17 0 24 12 21 26-2 11-12 17-21 24-9-7-19-13-21-24-3-14 4-26 21-26z" fill="#fff8ec"/>
      <g data-part="eye 40 33"><circle cx="30" cy="33" r="5.4" fill="#17201e"/><circle cx="50" cy="33" r="5.4" fill="#17201e"/></g><path d="M40 38l-4 8 4 7 4-7z" fill="#e3a68a"/></g></g>
      <g data-part="legs 40 108"><path d="M34 109v5M46 109v5" stroke="#7d4b35" stroke-width="4" stroke-linecap="round"/></g>`,
    flight: { takes: 5, beats: 2, flaps: 1.5, glides: 1.3, glide: 12, up: 42, down: 36, lean: 12, bob: 5 },
    acts: ['swivel', 'sway', 'swivel', 'tilt', 'ruffle'],
    wings: {
      spread: [0.75, 1],
      shoulders: [
        [22, 54],
        [58, 54],
      ],
      long: 78,
      sheets: [
        [
          '#fff1dc',
          '#fff1dc',
          'M-8 -12C-20 6 -24 26 -18 44C-13 60 -4 72 8 78C18 74 22 68 24 62C31 58 34 50 32 44C40 36 42 10 36 -10Z',
        ],
        [
          '#d8a763',
          '#d8a763',
          'M-8 -12C-20 6 -24 26 -18 44C-13 60 -4 72 8 78C2 64 -4 46 -4 30C-4 14 0 0 6 -12Z',
        ],
        [
          '#e2c898',
          '#e2c898',
          'M14 10L16 28L19 28L17 10ZM26 16L26 36L29 36L29 16ZM8 40L12 56L15 55L11 39ZM20 44L20 58L23 57L23 44Z',
        ],
      ],
    },
  },
  {
    kind: 'bat',
    name: 'Bat',
    likes: 'dark',
    sits: 'sky',
    moves: 'fly',
    says: [
      'Russia to the Alps.\nUnder ten grams, so I pack light.',
      '63 days, mostly at night.\nYes, the red-eye.',
    ],
    weather: {
      rain: 'Nobody’s flying tonight.\nAnd by nobody I mean dinner.',
    },
    how: 'Russia to the Alps',
    far: '2,486 km',
    source: 'https://phys.org/news/2022-04-nathusius-pipistrelle-migration-km-flight.html',
    wide: 60,
    box: '0 0 150 72',
    art: `<g data-part="body 75 34"><path data-part="wing 72 28" d="M75 26C60 10 34 2 2 12c10 6 14 14 14 24 10-6 20-4 26 6 8-6 16-4 22 6z" fill="#86687a"/>
      <path data-part="wing 78 28" d="M75 26c15-16 41-24 73-14-10 6-14 14-14 24-10-6-20-4-26 6-8-6-16-4-22 6z" fill="#86687a"/>
      <path d="M66 26c-1-6-1-12 1-16l6 7h4l6-7c2 4 2 10 1 16 5 14 0 36-9 42-9-6-14-28-9-42z" fill="#b58d78"/>
      <g data-part="eye 75 25"><circle cx="71" cy="25" r="1.9" fill="#17201e"/><circle cx="79" cy="25" r="1.9" fill="#17201e"/></g></g>`,
    flight: { takes: 3, beats: 5.6, up: 56, down: 42, lag: 0.2, lean: 18, bob: 5 },
    wings: {
      spread: [1, 1],
      shoulders: [
        [72, 28],
        [78, 28],
      ],
      long: 70,
      sheets: [
        [
          '#86687a',
          '#86687a',
          'M-2 -4C-18 12 -26 38 -16 70C-10 60 -2 56 8 56C2 46 4 36 14 30C8 22 10 14 20 8L16 -4Z',
        ],
        ['none', 'none', 'M-5 2C-12 10 -16 18 -18 26L8 56M-18 26L14 30M-18 26L20 8', '#735667', 1.8],
      ],
    },
  },
  {
    kind: 'toad',
    name: 'Toad',
    likes: 'dark',
    sits: 'ground',
    moves: 'hop',
    says: [
      'Walked, until somebody carried me\nover the road in a bucket.',
      '156,227 of us went by bucket in 2025.\nIt’s nearly an airline.',
    ],
    weather: {
      rain: 'Best night of the year.\nGet the bucket.',
      heat: 'Call me\nwhen it’s horrible again.',
    },
    how: 'Carried over the road',
    far: '1 bucket',
    source: 'https://www.discoverwildlife.com/animal-facts/amphibians/toad-patrol',
    wide: 34,
    box: '0 0 102 62',
    art: `<g data-part="kick 76 46" display="none"><path d="M76 44 98 48" stroke="#8a7f48" stroke-width="13" stroke-linecap="round"/><path d="M98 48 112 60l14 2" stroke="#7d7340" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>
      <g data-part="body 56 57"><path d="M16 34C20 19 36 13 52 17c24 5 41 19 43 39H22C8 56 8 46 16 34z" fill="#9a8f52"/>
      <path data-part="throat 26 42" d="M12 40c8 7 20 9 32 6 3 5 1 10-4 10H22c-10 0-13-8-10-16z" fill="#e0d3a0"/>
      <g data-part="hind 78 56"><path d="M60 57c-3-16 8-27 21-23 12 4 16 14 14 23z" fill="#7d7340"/><path d="M58 57h38" stroke="#7d7340" stroke-width="6" stroke-linecap="round"/></g>
      <path data-part="fore 40 43" d="M40 42l-5 14H22" stroke="#7d7340" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <circle cx="31" cy="19" r="9" fill="#9a8f52"/><g data-part="eye 30 19"><circle cx="30" cy="18" r="5.6" fill="#f2b33d"/><ellipse cx="30" cy="18" rx="4" ry="1.7" fill="#17201e"/></g>
      <path d="M11 38c9 5 20 5 31 0" stroke="#5a512d" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <path d="M52 27h1M62 34h1M71 28h1M56 41h1M82 42h1M75 48h1" stroke="#5f5730" stroke-width="5" stroke-linecap="round"/></g>`,
    acts: ['gulp', 'leap', 'gulp'],
  },
  {
    kind: 'hedgehog',
    name: 'Hedgehog',
    likes: 'dark',
    sits: 'ground',
    moves: 'walk',
    says: [
      'Walked. The record’s four kilometres\nin a night, since you ask.',
      'Plenty of leaves here.\nWake me in April.',
    ],
    nudge: ({ trees }) => trees < 10 && 'I need leaves to sleep under.\nIs that all of them?',
    weather: {
      rain: 'Worms!\nSorry. Where were we?',
      snow: 'I’m meant to be asleep.\nYou haven’t seen me.',
    },
    how: 'On foot, all night',
    far: '4 km',
    source: 'https://www.auckland.ac.nz/en/news/2026/12/04/dianne-brunton-hedgehog-distance-record.html',
    wide: 44,
    box: '0 0 116 72',
    art: `<g data-part="scurry 76 62" display="none"><path data-part="paw3 54 62" d="M48 62h12l-2 9H46z" fill="#35241f"/><path data-part="paw4 98 62" d="M92 62h12l-2 9H90z" fill="#35241f"/></g>
      <path data-part="paw1 43 62" d="M36 62h13l-2 9H34z" fill="#4a332b"/><path data-part="paw2 87 62" d="M80 62h13l-2 9H78z" fill="#4a332b"/>
      <g data-part="body 62 66"><path d="M16 66 22 61l-5-7 7-4-4-7 8-2-1-8h8V24l8 2 3-8 7 4 5-7 6 6 6-6 5 7 7-4 3 8 8-2v9h8l-1 8 8 2-4 7 7 4-5 7 6 5z" fill="#7d4b35"/>
      <path d="M70 15l5 7 7-4 3 8 8-2v9h8l-1 8 8 2-4 7 7 4-5 7 6 5C80 54 80 34 70 15z" fill="#5f3626"/>
      <path d="M38 40l-5-6M52 30l-4-7M68 28v-8M84 33l4-7M96 45l6-5M50 46l-5-6M66 42l-1-8M82 47l4-7M94 58l7-3" stroke="#c99a72" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      <g data-part="head 40 56"><path d="M5 56c8-3 14-14 28-16 8 6 12 16 9 28H26C16 68 8 64 5 56z" fill="#e3c19c"/>
      <path d="M33 40c8 6 12 16 9 28h-9c4-8 4-19 0-28z" fill="#cda57d"/>
      <circle cx="37" cy="45" r="5" fill="#a8785a"/>
      <circle data-part="nose 12 57" cx="6" cy="56" r="3.8" fill="#17201e"/><g data-part="eye 23 51"><circle cx="23" cy="51" r="2.6" fill="#17201e"/></g></g></g>`,
    gait: { speed: 120, stride: 13, lift: 4, duty: 0.5 },
    acts: ['sniff', 'ruffle'],
  },
  {
    kind: 'moth',
    name: 'Bogong moth',
    likes: 'dark',
    sits: 'moon',
    moves: 'fly',
    says: [
      'A thousand kilometres, by the stars.\nYou need a phone to find the car.',
      'I was heading for the mountains.\nSomebody left a light on.',
    ],
    weather: {
      rain: 'I can’t see the stars.\nI live here now, I think.',
    },
    how: 'By the stars',
    far: '1,000 km',
    source:
      'https://www.npr.org/2025/06/18/nx-s1-5434328/how-migrating-australian-moths-find-caves-hundreds-of-miles-away',
    wide: 32,
    box: '0 0 104 80',
    art: `<g data-part="body 52 42"><g data-part="wing 50 38"><path d="M50 46C34 46 22 56 24 74c14 2 26-8 28-24z" fill="#c4966d"/><path d="M52 28C36 14 14 14 2 32c8 15 28 24 48 20z" fill="#8a5a41"/>
      <path d="M34 26l-9 12M14 27l-4 8" stroke="#4f3024" stroke-width="3" stroke-linecap="round"/><circle cx="25" cy="39" r="4.4" fill="#ecd0b2"/><circle cx="25" cy="39" r="2" fill="#4f3024"/></g>
      <g data-part="wing 54 38"><path d="M54 46c16 0 28 10 26 28-14 2-26-8-28-24z" fill="#c4966d"/><path d="M52 28c16-14 38-14 50 4-8 15-28 24-48 20z" fill="#8a5a41"/>
      <path d="M70 26l9 12M90 27l4 8" stroke="#4f3024" stroke-width="3" stroke-linecap="round"/><circle cx="79" cy="39" r="4.4" fill="#ecd0b2"/><circle cx="79" cy="39" r="2" fill="#4f3024"/></g>
      <ellipse cx="52" cy="46" rx="6.5" ry="19" fill="#6b4231"/><circle cx="52" cy="26" r="7.5" fill="#d9b48c"/>
      <path data-part="feelers 52 20" d="M49 20c-4-8-10-12-17-13M55 20c4-8 10-12 17-13" stroke="#c4966d" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <circle cx="49" cy="25" r="1.7" fill="#17201e"/><circle cx="55" cy="25" r="1.7" fill="#17201e"/></g>`,
    flight: { takes: 3.4, beats: 8.5, up: 52, down: 24, heads: true, bob: 2 },
    wings: {
      spread: [1, 0.35],
      shoulders: [
        [50, 38],
        [54, 38],
      ],
      long: 48,
      sheets: [
        ['#c4966d', '#c4966d', 'M8 0C8 16 18 28 36 26C38 12 28 0 12 -2Z'],
        ['#8a5a41', '#8a5a41', 'M-10 -2C-24 14 -24 36 -6 48C9 40 18 20 14 0Z'],
        ['none', 'none', 'M-12 16L0 25M-11 36L-3 40', '#4f3024', 3],
        [
          '#ecd0b2',
          '#ecd0b2',
          'M1 20.6C-1.4 20.6 -3.4 22.6 -3.4 25C-3.4 27.4 -1.4 29.4 1 29.4C3.4 29.4 5.4 27.4 5.4 25C5.4 22.6 3.4 20.6 1 20.6Z',
        ],
        [
          '#4f3024',
          '#4f3024',
          'M1 23C-0.1 23 -1 23.9 -1 25C-1 26.1 -0.1 27 1 27C2.1 27 3 26.1 3 25C3 23.9 2.1 23 1 23Z',
        ],
      ],
    },
  },
  {
    kind: 'cuckoo',
    name: 'Cuckoo',
    likes: 'quiet',
    sits: 'sign',
    moves: 'fly',
    says: [
      'Back from the Congo.\nSomebody else has the children.',
      'You were away for a bit.\nSo were my parents.',
    ],
    nudge: ({ trees }) =>
      trees < 5 && 'I leave my eggs with the neighbours.\nYou’ll need more trees for those.',
    weather: {
      rain: 'You call this rain?\nI winter in the Congo.',
    },
    how: 'Winters in the Congo',
    far: '8,000 km',
    source: 'https://bto.org/press-releases/worcestershire-cuckoos-are-go',
    wide: 50,
    box: '0 0 140 90',
    art: `<g data-part="legs 58 74"><path d="M52 74l-1 12h-9M63 73v13h-8" stroke="#f2b33d" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>
      <g data-part="body 58 74"><path data-part="tail 92 58" d="M74 40c24 8 44 18 64 34-22 0-34-6-46-8-8-6-16-16-18-26z" fill="#7f919c"/>
      <path d="M22 40C22 26 34 20 46 24c4 9 16 10 28 16 10.5 3.5 20 7.5 29 12.3L96 67c-1.5-.4-2.7-.7-4-1-14 8-34 10-48 2-12-6-20-16-22-28z" fill="#7f919c"/>
      <path d="M22 40c12 6 24 6 34 2 4 10 14 20 30 25-14 6-30 7-42 1-13-7-20-18-22-28z" fill="#fff8ec"/>
      <path d="M26 48c10 4 20 4 30 1M31 56c10 3 20 3 30 0M39 63c9 2 18 2 28 0" stroke="#56656f" stroke-width="2.6" stroke-linecap="round" fill="none"/>
      <g data-part="wing 60 44"><path d="M56 38c20 2 40 14 56 28-22 2-44-4-54-14-5-5-6-11-2-14z" fill="#64757f"/></g>
      <g data-part="head 36 34"><path d="M20 26C22 12 42 10 46 24c3 7 6 12 10 18-10 4-22 4-34-2-1.5-4-2.3-9-2-14z" fill="#7f919c"/>
      <path data-part="jaw 21 25" d="M22 24 9 24l13 5z" fill="#f2b33d"/><path d="M22 22 9 24l13 2z" fill="#f2b33d"/>
      <g data-part="eye 32 22"><circle cx="32" cy="22" r="3.8" fill="#f2b33d"/><circle cx="32" cy="22" r="2" fill="#17201e"/></g></g></g>`,
    flight: {
      takes: 3.8,
      beats: 4.4,
      flaps: 1.6,
      glides: 0.5,
      up: 24,
      down: 56,
      glide: 4,
      level: -20,
      head: 16,
    },
    reach: { body: -40, head: -30 },
    nape: [6, 6],
    acts: ['cuckoo', 'look', 'cuckoo', 'tilt', 'ruffle', 'flutter'],
    wings: {
      shoulders: [
        [56, 40],
        [62, 44],
      ],
      long: 84,
      sheets: [
        [
          '#64757f',
          '#c3ced4',
          'M-10 0C-16 13 -20 28 -12 42C-4 58 12 74 30 84C30 68 30 54 25 42C32 30 34 14 30 0C22 -10 -3 -10 -10 0Z',
        ],
        ['#4f5f69', '#a3b1b9', 'M30 84C30 68 30 54 25 42L6 50C10 64 20 76 30 84Z'],
        ['#7f919c', '#93a3ac', 'M8 10L22 8L22 11L8 13ZM4 22L20 20L20 23L4 25ZM0 34L16 32L16 35L0 37Z'],
      ],
    },
  },
  {
    kind: 'fox',
    name: 'Arctic fox',
    likes: 'quiet',
    sits: 'ground',
    moves: 'walk',
    says: [
      'Walked from Norway to Canada.\nThere’s no excuse.',
      'The sea was frozen, so I walked.\nIt’s getting harder to book.',
    ],
    weather: {
      snow: 'Oh good.\nI was starting to stand out.',
      heat: 'I’m dressed for Canada.\nNobody said.',
    },
    how: 'Norway to Canada',
    far: '3,506 km',
    source:
      'https://www.rcinet.ca/eye-on-the-arctic/2019/06/27/arctic-fox-migration-svalbard-canada-greenland-research-norway/',
    wide: 50,
    box: '0 0 120 116',
    art: `<g data-part="stride 50 80" display="none" fill="none" stroke-linecap="round" stroke-linejoin="round"><g data-leg="58 78 1 .5"><path stroke="#cbbda6" stroke-width="8"/></g><g data-leg="104 74 -1 0"><path stroke="#cbbda6" stroke-width="8"/></g>
      <g data-part="tail2 108 62"><path d="M104 56C120 48 146 54 164 74 172 84 164 94 150 91 132 88 114 80 102 72z" fill="#d9cdb9"/><path d="M136 57.5C147 61 157 66 164 74 172 84 164 94 150 91 143 90 138 88 133 86 144 80 144 68 136 57.5z" fill="#fff8ec"/></g>
      <path d="M34 60C44 48 66 54 84 51 102 48 117 54 117 68 116 80 106 84 94 82 78 80 66 87 52 86 38 85 28 72 34 60z" fill="#fff8ec"/>
      <path d="M36 74C40 82 46 86 54 86 68 87 80 80 95 82 84 90 66 93 52 92 42 90 36 82 36 74z" fill="#ebdfcb"/>
      <g data-leg="50 78 1 0"><path stroke="#fff8ec" stroke-width="8.5"/></g><path d="M94 58c12-6 25 2 22 16-2 9-15 11-20 5-4-6-6-15-2-21z" fill="#ebdfcb"/><g data-leg="106 74 -1 .5"><path stroke="#ebdfcb" stroke-width="9"/></g></g>
      <g data-part="sit 46 112"><g data-part="tail 78 108"><path d="M60 112c-6-24 14-42 38-36 20 6 24 28 8 36z" fill="#d9cdb9"/>
      <path d="M100 80c12 8 14 24 4 32H84c14-6 20-18 16-32z" fill="#fff8ec"/></g>
      <path d="M34 52c14-8 34-2 43 16 8 16 8 32 4 44H34c-7-18-8-44 0-60z" fill="#fff8ec"/>
      <path d="M50 113c-3-20 8-34 22-31 11 3 14 20 8 31z" fill="#ebdfcb"/>
      <path d="M35 58c12 2 20 0 27-6 2 14-4 26-12 32-10-4-16-14-15-26z" fill="#ebdfcb"/>
      <path d="M38 82v26M51 84v24" stroke="#fff8ec" stroke-width="10" stroke-linecap="round"/><path d="M44.5 88v24" stroke="#cbbda6" stroke-width="2.2" stroke-linecap="round"/></g>
      <g data-part="head 46 54"><path data-part="ear1 41 15" d="M34 16 36 1l12 12z" fill="#d9cdb9"/><path data-part="ear2 65 16" d="M58 14 68 2l2 17z" fill="#d9cdb9"/>
      <path d="M12 44c-3-3-1-7 4-8 5-14 12-21 22-23 14-4 30 2 34 16 4 16-8 29-26 29-14 0-22-7-34-14z" fill="#fff8ec"/>
      <path d="M12 44c10 3 20 4 30 2-4 8-10 11-14 9-6-3-11-7-16-11z" fill="#ebdfcb"/>
      <circle cx="12" cy="41" r="4" fill="#17201e"/><g data-part="eye 47 32"><path d="M31 33c2-3 7-3 9 0-2 3-7 3-9 0zM55 31c2-3 7-3 9 0-2 3-7 3-9 0z" fill="#17201e"/></g></g>`,
    gait: { speed: 200, stride: 40, lift: 11, duty: 0.55, floor: 108, head: [-14, 8] },
    acts: ['ears', 'tilt', 'ears', 'look'],
  },
  {
    kind: 'penguin',
    name: 'Adélie penguin',
    likes: 'quiet',
    sits: 'ground',
    moves: 'waddle',
    says: ['Can’t fly.\nCame anyway.', 'Got a lift on some ice.\nLovely, while it lasted.'],
    weather: {
      rain: 'Nearly.\nNow make it colder.',
      snow: 'Finally.\nSomebody’s tidied up.',
      heat: 'I was told\nthere’d be ice.',
    },
    how: 'Partly by ice',
    far: '17,600 km',
    source: 'https://antarcticsun.usap.gov/science/2230',
    wide: 38,
    box: '0 0 78 120',
    art: `<path data-part="foot1 22 110" d="M12 118c0-7 8-10 17-9l2 9z" fill="#f0917a"/><path data-part="foot2 47 110" d="M38 109c9-1 18 2 18 9H36z" fill="#f0917a"/>
      <g data-part="body 38 114"><path data-part="fin2 60 50" d="M58 46c12 12 18 28 15 46-9-6-16-20-17-34z" fill="#1c1520"/>
      <path d="M38 4c15 0 21 11 21 24 0 11 8 22 9 41 2 23-6 43-32 45C14 112 5 92 7 69c1-18 12-30 12-41C19 14 24 4 38 4z" fill="#2b2430"/>
      <path d="M30 38c14 0 26 18 26 38 0 21-8 35-23 37-14-1-23-16-23-35 0-21 8-37 20-40z" fill="#fff8ec"/>
      <path d="M44 48c10 12 14 34 4 58-4 5-9 7-15 7 14-14 18-42 11-65z" fill="#e6d8c3"/>
      <path data-part="fin1 17 54" d="M15 50C6 60 1 74 4 90c7-7 11-17 13-28z" fill="#2b2430"/>
      <g data-part="head 39 30"><path d="M19 28C19 14 24 4 38 4s21 11 21 24c0 6 0 9-3 11-8 2-26 2-33-1-3-3-4-5-4-10z" fill="#2b2430"/><path d="M21 25 8 30l14 6z" fill="#b8563f"/>
      <g data-part="eye 33 22"><circle cx="33" cy="22" r="5.6" fill="#fff8ec"/><circle cx="32.5" cy="22" r="2.8" fill="#17201e"/></g></g></g>`,
    acts: ['fins', 'look', 'salute', 'tilt'],
  },
];

// The bowl they eat from, and what can go in it.
const BOWL = {
  wide: 34,
  box: '0 0 90 44',
  back: '<ellipse cx="45" cy="15" rx="38" ry="9" fill="#c98a1f"/>',
  front: `<path d="M7 15c18 9 58 9 76 0-1 16-14 27-38 27S8 31 7 15z" fill="#f2b33d"/>
    <path d="M60 20c10-1 17-3 23-5-1 16-14 27-38 27 12-4 17-12 15-22z" fill="#d99a28"/>`,
};
const MENU = {
  seeds: `<path d="M14 12c8-8 22-11 32-10 12 0 24 4 31 10-14 7-48 8-63 0z" fill="#e3c19c"/>
    <path d="M24 10h5M36 6h5M46 10h5M58 7h5M66 11h4M33 12h4" stroke="#7d4b35" stroke-width="3" stroke-linecap="round"/>`,
  fruit: `<circle cx="22" cy="12" r="8" fill="#c4543a"/><circle cx="68" cy="12" r="8" fill="#c4543a"/>
    <circle cx="36" cy="7" r="9" fill="#e0342a"/><circle cx="54" cy="7" r="9" fill="#ff6a45"/><circle cx="45" cy="14" r="8" fill="#c4543a"/>
    <path d="M36-2c0-4 2-6 5-7M54-2c1-4 3-5 6-5" stroke="#7d4b35" stroke-width="2.2" stroke-linecap="round" fill="none"/>
    <path d="M41-9c5-2 9-1 11 2-4 3-8 2-11-2z" fill="#3c7d6b"/><path d="M32 4h1M50 4h1" stroke="#fff8ec" stroke-width="3" stroke-linecap="round"/>`,
  water: `<ellipse cx="45" cy="15" rx="35" ry="7.5" fill="#8fd0dc"/>
    <path d="M24 13c7-3 16-4 24-3M54 17h9" stroke="#e8f7f7" stroke-width="2.6" stroke-linecap="round" fill="none"/>`,
  nothing: '',
};

// What brings them, in the order the list has them in: one of them, more of them.
const LIKES = {
  seeds: ['likes seeds', 'like seeds'],
  fruit: ['likes fruit', 'like fruit'],
  water: ['comes for the water', 'come for the water'],
  nothing: ['comes when there’s nothing out', 'come when there’s nothing out'],
  flowers: ['likes flowers, so water the trees', 'like flowers, so water the trees'],
  anything: ['comes and goes', 'come and go'],
  dark: ['waits until dark', 'wait until dark'],
  quiet: ['would rather you went away for a week', 'would rather you went away for a week'],
};
