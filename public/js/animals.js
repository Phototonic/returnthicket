'use strict';

// Everybody who can drop in on your thicket. The visits are made up. How they get about isn't, and each
// one has a link to where that comes from. visitors.js decides who comes and where they sit.

const inWords = (n) =>
  ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ??
  n.toLocaleString('en-GB');
const capital = (text) => text[0].toUpperCase() + text.slice(1);

// likes:  what brings them, from LIKES below
// sits:   on the person's head, on the sign, on the ground, up in the sky, or by the flowers
// moves:  how they get there: fly, walk, hop, waddle, crawl or float
// says:   the first thing they say, and what they say if you tap them again
// nudge:  what they say instead of the second one while there aren't enough trees for them
// how, far, source: for the list. far is what it says where an airline would put the miles
// wide:   how wide the drawing is in centimetres, next to a person of 172. The small ones are bigger
//         than in real life, or nobody would see them
const VISITORS = [
  {
    kind: 'pigeon',
    name: 'Pigeon',
    likes: 'seeds',
    sits: 'head',
    moves: 'fly',
    says: ['Could have flown.\nTook the Tube.', 'Nice tree.\nI prefer the hair.'],
    nudge: ({ tall }) => tall < 2.5 && 'I’d sit in the tree.\nHave you seen the tree?',
    how: 'Took the Tube',
    far: '5 stops',
    source: 'https://www.sciencedaily.com/releases/2013/01/130108122724.htm',
    wide: 40,
    box: '0 0 118 96',
    art: `<path d="M56 80l-2 12h-8M66 80l-1 12h-8" stroke="#ff6a45" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M22 25C22 11 44 9 47 24c2 11 14 14 28 21 17 8 30 18 41 30l-19 1C86 84 72 87 58 86 36 85 24 70 24 52c0-10-2-17-2-27z" fill="#8fa0ab"/>
      <path d="M23 34c5 6 17 6 24-7 2 8 8 12 14 15-8 9-26 14-37 8 0-6-1-11-1-16z" fill="#3c7d6b"/>
      <path d="M24 44c8 6 24 4 33-3l4 2c-8 9-26 14-37 8z" fill="#8a5f86"/>
      <path d="M50 52c18-7 38 6 56 22-18 8-40 10-52 3-10-6-12-20-4-25z" fill="#b4c1c8"/>
      <path d="M78 58c-2 8-5 14-10 21l7 1c5-6 9-13 10-18zM92 66c-2 5-4 9-8 13l7-1c4-3 6-6 7-8z" fill="#45525c"/>
      <path d="M23 22 12 27l12 3z" fill="#45525c"/><path d="M24 21l-6 3 6 2z" fill="#fff8ec"/>
      <circle cx="33" cy="21" r="4" fill="#ff8a3d"/><circle cx="33" cy="21" r="2" fill="#17201e"/>`,
  },
  {
    kind: 'jay',
    name: 'Jay',
    likes: 'seeds',
    sits: 'sign',
    moves: 'fly',
    says: ['I can bury 5,000 acorns a year.\nThe ones I leave are called oaks.'],
    nudge: ({ trees }) => `And you’ve planted ${inWords(trees)}?\nWell. It’s a start.`,
    how: 'Plants more than you',
    far: '5,000 acorns',
    source:
      'https://community.rspb.org.uk/nature-on-your-doorstep/b/gardeningforwildlife/posts/here-are-the-master-oak-tree-planters-in-action',
    wide: 46,
    box: '0 0 132 100',
    art: `<path d="M56 80l-2 14h-8M67 80l-1 14h-8" stroke="#a8785a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M84 56l44 22-7 11-42-13z" fill="#2b2430"/>
      <path d="M76 48l26 16-14 10z" fill="#fff8ec"/>
      <path d="M17 28C16 11 40 8 48 22c6 9 18 13 30 22 12 8 18 14 22 24-12 14-32 18-48 14C34 77 26 62 24 48c0-7-6-10-7-20z" fill="#cf957c"/>
      <path d="M24 47c6 11 18 15 28 15 4 10 12 14 24 14-8 6-16 8-24 6C34 77 26 62 24 47z" fill="#e8bfa4"/>
      <path d="M48 45c15-5 34 3 50 23-14 6-28 7-40 1-10-5-15-18-10-24z" fill="#3a2a33"/>
      <path d="M48 45c8-3 17-2 25 2l-8 13c-8-1-14-4-17-9-1-2-1-5 0-6z" fill="#5aa9d9"/>
      <path d="M54 45l-4 9M60 45l-5 12M66 47l-6 12" stroke="#1d3f58" stroke-width="2" fill="none"/>
      <path d="M75 52c8 4 14 9 19 15l-15 1z" fill="#fff8ec"/>
      <path d="M18 33c3 4 4 9 7 13 4 0 9-1 12-4-3-5-11-9-19-9z" fill="#fff1dc"/>
      <path d="M20 32c7 0 13 3 14 11-7 1-12-3-14-11z" fill="#2b2430"/>
      <path d="M28 16.5l-2 5M34 14.5l-1 6M40 16.5l-1 5" stroke="#7d4b35" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M18 24 4 28l14 5z" fill="#45394a"/>
      <circle cx="30" cy="25" r="3.8" fill="#d6ecef"/><circle cx="29.5" cy="25" r="2" fill="#17201e"/>`,
  },
  {
    kind: 'goose',
    name: 'Bar-headed goose',
    likes: 'seeds',
    sits: 'ground',
    moves: 'fly',
    says: ['Came over the Himalayas.\nFlapping, not seated.', 'Seven kilometres up\nand no drinks trolley.'],
    how: 'Over the Himalayas',
    far: '7,290 m up',
    source: 'https://news-archive.exeter.ac.uk/2015/january/title_430059_en.html',
    wide: 74,
    box: '0 0 150 122',
    art: `<path d="M78 92l-2 26H66M92 90v28H82" stroke="#f08a3c" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M112 60c14-2 26-2 36-1-6 12-18 20-34 24z" fill="#3a2a33"/>
      <path d="M36 62c10-15 36-20 58-14 18 5 32 12 42 18-10 16-28 28-54 29-28 1-52-12-46-33z" fill="#c9cfcd"/>
      <path d="M60 52c24-8 50 2 68 18-14 14-36 20-54 13-14-5-20-22-14-31z" fill="#a9b2b2"/>
      <path d="M74 60l9 3M70 69l9 3M88 62l9 3M84 73l10 3M102 67l9 3" stroke="#fff8ec" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M31 30c-1 14-2 24 5 36 6 6 18 4 26-4-8-6-12-12-12-20 0-6 2-12 2-18z" fill="#7f898a"/>
      <path d="M31 34c0 12 0 22 5 31l5-2c-4-10-4-20-3-30z" fill="#fff8ec"/>
      <path d="M26 24C24 8 50 4 54 20c1 7-1 12-4 16-8 2-16 1-22-3-1-3-2-6-2-9z" fill="#fff8ec"/>
      <path d="M42 10c6 1 10 5 11.5 10l-.5 4-8-3c1-4 0-8-3-11zM40 27c5 2 9 2 13 0l-3 9c-4 1-9 0-12-2z" fill="#2b2430"/>
      <path d="M27 19 7 26c4 4 12 5 20 4z" fill="#f2a03d"/><path d="M7 26l6-2v5c-3 0-5-1-6-3z" fill="#3a2a33"/>
      <circle cx="36" cy="19" r="2.5" fill="#17201e"/>`,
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
    how: 'Here for the berries',
    far: '1 car park',
    source: 'https://www.rspb.org.uk/birds-and-wildlife/waxwing',
    wide: 40,
    box: '0 0 124 96',
    art: `<path d="M55 79l-2 12h-8M66 79l-1 12h-8" stroke="#3a2a33" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M86 62l32 13-7 11-32-11z" fill="#3a3440"/><path d="M108 71l12 5-7 12-11-4z" fill="#f7c948"/>
      <path d="M18 32C17 16 32 9 44 12c10 3 18 4 26 1-3 9-9 14-15 17 7 9 18 13 28 22 7 6 12 11 16 18-14 12-34 14-50 10C33 76 26 62 25 48c-1-6-6-9-7-16z" fill="#d3a184"/>
      <path d="M25 47c8 16 22 24 38 27 8 1 14 1 20 0-10 8-22 9-34 6C33 76 26 62 25 47z" fill="#ecd0b2"/>
      <path d="M48 44c17-2 32 8 50 25-14 6-32 6-42-1-10-7-14-18-8-24z" fill="#7f7480"/>
      <path d="M62 53l7 8" stroke="#fff8ec" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M71 56l7 6" stroke="#e8321f" stroke-width="4" stroke-linecap="round"/>
      <path d="M80 61l9 6" stroke="#f7c948" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M14 32c7-8 20-13 33-8-7 3-10 9-18 10-6 1-11 0-15-2z" fill="#2b2430"/>
      <path d="M19 36c5 1 9 1 13-1 1 6-2 11-6 12-4-2-6-6-7-11z" fill="#2b2430"/>
      <path d="M18 28 7 32l11 4z" fill="#45394a"/>
      <circle cx="31" cy="27" r="2.8" fill="#fff8ec"/><circle cx="30.6" cy="27" r="1.5" fill="#17201e"/>`,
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
    how: 'Never once straight',
    far: 'the long way',
    source: 'https://www.sciencefocus.com/nature/do-crows-actually-fly-in-a-straight-line/',
    wide: 52,
    box: '0 0 140 104',
    art: `<path d="M62 84l-3 15H49M76 84l-1 15H65" stroke="#1c1520" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M23 28C22 11 48 7 54 23c3 9 14 14 30 24 18 11 36 22 54 36-16 3-30 1-44-3-14 8-34 10-48 2C30 74 27 58 27 46c0-8-4-10-4-18z" fill="#2b2430"/>
      <path d="M55 45c20-3 45 13 74 37-20 2-46 0-60-8-14-8-20-23-14-29z" fill="#463c50"/>
      <path d="M74 58l20 10M70 67l18 8" stroke="#6b5f78" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M26 19C16 19 7 24 1 33c9 2 17 3 26 1z" fill="#5a4e60"/><path d="M2 33c9-3 16-4 24-5" stroke="#1c1520" stroke-width="1.8" fill="none"/>
      <circle cx="38" cy="24" r="4" fill="#fff8ec"/><circle cx="37" cy="25" r="2.1" fill="#17201e"/>
      <path d="M33 21.5h10" stroke="#2b2430" stroke-width="3.4"/>`,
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
    how: 'Alaska, no stops',
    far: '13,560 km',
    source:
      'https://usgs.gov/centers/alaska-science-center/news/juvenile-bar-tailed-godwit-b6-sets-world-record',
    wide: 62,
    box: '0 0 134 140',
    art: `<path d="M78 86l-3 24 3 26h-9M90 84l2 25-2 27h-9" stroke="#3f3036" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M44 36C28 34 14 31 1 24c13 9 26 14 43 17z" fill="#3f3036"/>
      <path d="M46 35c-9 0-18-1-26-4 8 5 17 8 26 10z" fill="#e58f73"/>
      <path d="M42 38c0-14 20-17 24-3 2 11 9 14 21 15 17 1 31 7 44 12-12 12-29 26-49 26-18 0-30-13-30-29 0-9-10-10-10-21z" fill="#c4543a"/>
      <path d="M72 58c16-8 38-2 59 4-14 13-32 19-46 15-13-4-19-13-13-19z" fill="#7d4b35"/>
      <path d="M92 60c13-1 26 0 39 2-9 8-19 13-29 15z" fill="#5f3626"/>
      <path d="M80 62l6 2M78 69l6 2M91 66l7 2M90 73l7 1" stroke="#f0c9a4" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <circle cx="51" cy="35" r="2.3" fill="#17201e"/>`,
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
    how: 'Antarctica and back',
    far: '96,000 km',
    source: 'https://www.ncl.ac.uk/press/articles/archive/2016/06/arctic-terns/',
    wide: 88,
    box: '0 0 170 120',
    art: `<path d="M58 60C54 38 60 16 74 2c4 22 6 40 2 60z" fill="#b9c3c4"/>
      <path d="M94 62c22-6 42-10 68-6-18 4-34 9-48 15 16 1 30 4 44 11-24 2-46-2-62-8z" fill="#fff8ec"/>
      <path d="M28 62c4-10 20-13 30-8 14 5 30 4 44 9-12 11-32 17-50 15-12-1-22-7-24-16z" fill="#fff8ec"/>
      <path d="M40 72c14 6 40 4 62-9-10 13-32 19-50 17-9-1-12-4-12-8z" fill="#e6d8c3"/>
      <path d="M56 62c6-24 30-46 74-58-22 20-36 42-46 62z" fill="#dfe3df"/>
      <path d="M56 62c6-24 30-46 74-58C98 22 78 42 68 64z" fill="#fff8ec"/>
      <path d="M27 62c3-12 21-16 33-7-8 5-20 7-33 7z" fill="#17302b"/>
      <path d="M28 61 6 67l23 1c-1-2-2-4-1-7z" fill="#ff6a45"/>
      <path d="M78 77l8 7M84 75l8 6" stroke="#ff6a45" stroke-width="2.4" stroke-linecap="round" fill="none"/>`,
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
    how: 'Winters in Cape Town',
    far: '13,000 km',
    source: 'https://www.croatiaweek.com/croatian-love-story-klepetan-returns-to-malena-again/',
    wide: 62,
    box: '0 0 122 188',
    art: `<path d="M64 108v75H53M77 106l14 24-19 11" stroke="#ff6a45" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M30 24c1-14 22-16 26-3 3 10-1 18 0 28 1 9 8 13 16 16l-26 14c-8-8-10-20-9-32 0-7-7-13-7-23z" fill="#fff8ec"/>
      <path d="M40 66c10-9 28-8 42 3 14 10 26 18 36 32-14 12-36 18-54 13-18-5-30-20-29-34 0-6 2-11 5-14z" fill="#fff8ec"/>
      <path d="M38 84c6 14 22 24 44 26-6 5-12 6-18 4-16-4-27-17-26-30z" fill="#e6d8c3"/>
      <path d="M64 86c18-6 38 2 56 17-14 14-36 18-50 12-12-5-14-23-6-29z" fill="#2b2430"/>
      <path d="M54 72c16-7 36 1 52 19-18 4-36 5-48-3-7-5-8-12-4-16z" fill="#f7ecd9"/>
      <path d="M31 18 2 52l5 1 30-22z" fill="#ff6a45"/><path d="M31 18 2 52l33-28z" fill="#ff8a62"/>
      <path d="M34 21c4-4 10-4 13-1-4 4-9 4-13 1z" fill="#3a2a33"/><circle cx="41" cy="20" r="1.5" fill="#fff8ec"/>`,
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
    how: 'Indonesia to Oregon',
    far: '20,558 km',
    source: 'https://www.guinnessworldrecords.com/world-records/34159-longest-reptile-migration',
    wide: 78,
    box: '0 0 172 82',
    art: `<path d="M130 60c8 7 18 13 31 15-1-9-8-17-17-22z" fill="#2b4249"/>
      <path d="M46 50C38 34 14 30 6 43c-4 9 3 17 16 17 10 0 20-2 28-4z" fill="#4d7078"/>
      <path d="M34 60C38 26 74 10 106 17c27 6 46 23 63 45-20 9-46 13-74 13-26 0-50-6-61-15z" fill="#35525a"/>
      <path d="M44 55c36-12 76-8 118 7M52 41c28-14 64-10 102 14M68 27c22-6 46-1 70 15" stroke="#6b8f97" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <path d="M84 33h1M108 32h1M92 48h1M120 48h1M74 58h1M104 60h1M136 58h1" stroke="#cfe3e3" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M62 58c-18 4-32 11-42 23 21 3 42-2 58-16z" fill="#2b4249"/>
      <path d="M24 43h1M34 42h1M36 51h1" stroke="#cfe3e3" stroke-width="3" stroke-linecap="round"/>
      <path d="M6 51c5 2 10 1 14-2" stroke="#1f3238" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      <circle cx="16" cy="42" r="3" fill="#17201e"/><circle cx="15" cy="41" r="1" fill="#fff8ec"/>`,
  },
  {
    kind: 'snail',
    name: 'Snail',
    likes: 'nothing',
    sits: 'sign',
    moves: 'crawl',
    says: ['Set off on Tuesday.\nDon’t ask which one.', 'A metre an hour.\nAnd I was flooring it.'],
    how: 'Left on Tuesday',
    far: '25 m a day',
    source: 'https://news-archive.exeter.ac.uk/2013/august/title_315519_en.html',
    wide: 30,
    box: '0 0 112 78',
    art: `<path d="M16 38 8 14M23 37l3-24" stroke="#c99a72" stroke-width="3" stroke-linecap="round" fill="none"/>
      <circle cx="8" cy="13" r="3.4" fill="#17201e"/><circle cx="26" cy="12" r="3.4" fill="#17201e"/>
      <path d="M10 46c-1-11 16-15 20-4 4 14 16 18 32 18 22 0 36 6 48 15H22C12 75 11 60 10 46z" fill="#e3c19c"/>
      <path d="M22 75c-4 0-7-3-9-8 30 4 62-2 97 8z" fill="#cda57d"/>
      <circle cx="64" cy="38" r="27" fill="#f2b33d"/>
      <path d="M64 11a27 27 0 0 1 0 54c14-10 15-42 0-54z" fill="#d99a28"/>
      <path d="M64 56c-26 0-23-34 2-32 18 2 17 26 0 25-12-1-11-16 0-16 7 0 7 9 1 9" stroke="#9c5f1a" stroke-width="3.6" stroke-linecap="round" fill="none"/>`,
  },
  {
    kind: 'spider',
    name: 'Spider',
    likes: 'nothing',
    sits: 'sky',
    moves: 'float',
    says: ['Came by balloon.\nMade it myself.', 'We landed on Darwin’s ship once.\nNobody had a ticket.'],
    nudge: ({ trees }) => trees == 1 && 'I’d spin you a web.\nIt needs a second tree.',
    how: 'By home-made balloon',
    far: '1,600 km',
    source: 'https://en.wikipedia.org/wiki/Ballooning_(spider)',
    wide: 30,
    box: '0 0 90 148',
    art: `<path d="M45 118C40 80 20 50 26 2M45 118c0-36 6-70 2-114M45 118c5-34 24-60 20-108" stroke="#fff8ec" stroke-width="1.7" fill="none"/>
      <path d="M45 124c-10-8-18-6-24-14M45 126c-12-2-20 2-28-4M45 130c-10 2-14 8-24 8M45 124c10-8 18-6 24-14M45 126c12-2 20 2 28-4M45 130c10 2 14 8 24 8" stroke="#3a2a33" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <circle cx="45" cy="120" r="6" fill="#3a2a33"/><ellipse cx="45" cy="133" rx="9" ry="11" fill="#5d4452"/>
      <path d="M45 125v10M41 130h8" stroke="#fff8ec" stroke-width="2.4" stroke-linecap="round"/>`,
  },
  {
    kind: 'ibis',
    name: 'White ibis',
    likes: 'nothing',
    sits: 'ground',
    moves: 'fly',
    says: ['I was told there’d be bins.', 'My wetlands dried up.\nSo I went into catering.'],
    how: 'Here for the bins',
    far: '30 km',
    source: 'https://australianmuseum.net.au/blogpost/Carb-loading-Ibis-are-long-term-stayers',
    wide: 62,
    box: '0 0 140 132',
    art: `<path d="M74 84l-3 43H60M89 84l1 43H79" stroke="#3a2a33" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M96 60c14 2 30 12 42 25-16 5-32 3-44-4z" fill="#2b2430"/><path d="M106 66l11 14M116 70l11 12" stroke="#5b5066" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M44 56c13-15 37-15 55-5 12 7 18 13 22 20-14 14-28 20-42 21-22 2-40-8-42-22 0-6 3-10 7-14z" fill="#fff8ec"/>
      <path d="M38 72c10 12 32 18 58 14-20 12-56 8-58-14z" fill="#e6d8c3"/>
      <path d="M34 22c3-11 21-12 24 1 2 9-5 14-4 22 0 6 5 9 9 12l-20 13c-7-7-8-16-7-24 1-8-5-12-2-24z" fill="#2b2430"/>
      <path d="M37 17C18 15 5 32 1 60 12 40 24 31 37 31z" fill="#453a4b"/>
      <path d="M46 48c1 8 4 13 9 18M52 45c1 7 4 11 9 15" stroke="#6b5f78" stroke-width="2" stroke-linecap="round" fill="none"/>
      <circle cx="45" cy="22" r="3.2" fill="#fff8ec"/><circle cx="44.5" cy="22" r="1.7" fill="#17201e"/>`,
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
    how: 'Canada to Mexico',
    far: '4,000 km',
    source: 'https://entnemdept.ufl.edu/walker/ufbir/chapters/chapter_35.shtml',
    wide: 32,
    box: '0 0 110 88',
    art: `<g class="wing"><path d="M55 40C40 6 16 0 4 8c0 22 16 38 48 40z" fill="#ff8a3d" stroke="#2b1f26" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M52 48C28 48 18 62 26 82c18 2 28-14 28-32z" fill="#ff6a45" stroke="#2b1f26" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M52 44C40 30 26 20 10 14M52 46C38 40 24 36 14 32M50 52c-8 6-14 14-18 26" stroke="#2b1f26" stroke-width="2.4" stroke-linecap="round" fill="none"/></g>
      <g class="wing"><path d="M55 40C70 6 94 0 106 8c0 22-16 38-48 40z" fill="#ff8a3d" stroke="#2b1f26" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M58 48c24 0 34 14 26 34-18 2-28-14-28-32z" fill="#ff6a45" stroke="#2b1f26" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M58 44c12-14 26-24 42-30M58 46c14-6 28-10 38-14M60 52c8 6 14 14 18 26" stroke="#2b1f26" stroke-width="2.4" stroke-linecap="round" fill="none"/></g>
      <path d="M55 34v34" stroke="#2b1f26" stroke-width="6" stroke-linecap="round"/><path d="M54 32c-2-8-6-12-10-14M56 32c2-8 6-12 10-14" stroke="#2b1f26" stroke-width="2" stroke-linecap="round" fill="none"/>`,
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
    how: 'Over the sea, no stops',
    far: '800 km',
    source: 'https://home.nps.gov/articles/netn-species-spotlight-ruby-throated-hummingbird.htm',
    wide: 32,
    box: '0 0 112 102',
    art: `<path d="M56 78l12 22 9-4-8-24z" fill="#1f5c47"/>
      <path d="M60 46C62 22 80 8 104 0c-2 24-16 42-36 52z" fill="#b9d6cf"/>
      <path d="M31 34c4-13 23-13 27 0 2 8 11 12 13 23 2 10-3 20-9 28-11-4-21-14-25-26-2-8-8-14-6-25z" fill="#2f8f6b"/>
      <path d="M36 48c2 14 10 28 26 37 1-13-6-29-15-39z" fill="#eef0e2"/>
      <path d="M31 38c6 3 13 4 20 3 0 8-5 12-10 13-5-3-9-9-10-16z" fill="#e0342a"/>
      <path d="M56 45C46 24 50 8 62 0c12 14 12 34 3 48z" fill="#eaf4ee"/>
      <path d="M33 31 2 39" stroke="#17201e" stroke-width="2.8" stroke-linecap="round"/>
      <circle cx="41" cy="32" r="2.7" fill="#17201e"/><circle cx="40.2" cy="31.2" r=".9" fill="#fff8ec"/>`,
  },
  {
    kind: 'swift',
    name: 'Swift',
    likes: 'anything',
    sits: 'sky',
    moves: 'fly',
    says: ['Ten months without landing.\nNo jet. No relation.', 'I eat up here as well.\nNo tray table.'],
    how: 'No relation',
    far: '10 months',
    source: 'https://www.lunduniversity.lu.se/article/watch-bird-can-stay-ten-months-air-without-landing',
    wide: 60,
    box: '0 0 120 84',
    art: `<path d="M3 50C18 24 38 13 54 17c2-7 11-7 13 0 17-4 37 7 50 33-15-14-32-18-46-14l-4 17 8 25-14-15-15 15 7-25-4-17C35 32 18 36 3 50z" fill="#3a2a33"/>
      <path d="M67 17c17-4 37 7 50 33-15-14-32-18-46-14l-4 17 8 25-14-15V12c3 0 5 1 6 5z" fill="#4d3843"/>
      <path d="M56 17c1-4 8-4 9 0l-2 7h-5z" fill="#e9d6bd"/>`,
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
    how: 'Lives next door',
    far: '1 fence',
    wide: 40,
    box: '0 0 98 118',
    art: `<path d="M66 110c24 4 34-16 20-32" stroke="#c9702f" stroke-width="10" stroke-linecap="round" fill="none"/>
      <path d="M26 54c14-10 32-4 40 12 9 16 14 32 8 48H26c-5-20-5-42 0-60z" fill="#e38b45"/>
      <path d="M46 115c-3-20 8-36 21-33 12 3 14 22 6 33z" fill="#d07a37"/>
      <path d="M27 58c8 4 13 18 12 34l-3 22h-9c-5-20-5-40 0-56z" fill="#fff1dc"/>
      <path d="M31 84v26M43 86v24" stroke="#e38b45" stroke-width="8" stroke-linecap="round"/>
      <path d="M26 113h7M38 113h7" stroke="#fff1dc" stroke-width="7" stroke-linecap="round"/>
      <path d="M58 64l9-4M62 74l10-3" stroke="#c9702f" stroke-width="3" stroke-linecap="round"/>
      <path d="M10 36 8 8l15 10c6-2 13-2 19 0L57 8l-2 28c0 14-10 22-23 22S10 50 10 36z" fill="#e38b45"/>
      <path d="M13 14l1 11 8-5zM52 14l-1 11-8-5z" fill="#f4b8a0"/>
      <path d="M32 19v8M26 20l1 6M38 20l-1 6" stroke="#c9702f" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M22 44c4-4 16-4 20 0 1 8-4 13-10 13s-11-5-10-13z" fill="#fff1dc"/>
      <path d="M17 35c3 3 8 3 10 0M37 35c3 3 8 3 10 0" stroke="#17201e" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <path d="M29.5 43h5L32 46.5z" fill="#c4543a"/><path d="M32 47c0 3-3 4-5 3M32 47c0 3 3 4 5 3" stroke="#7d4b35" stroke-width="1.8" stroke-linecap="round" fill="none"/>`,
  },
  {
    kind: 'owl',
    name: 'Barn owl',
    likes: 'dark',
    sits: 'sign',
    moves: 'fly',
    says: ['You didn’t hear me come in.\nThat’s the idea.', 'Good branches, these.\nI’ve told nobody.'],
    nudge: ({ tall }) => tall < 3 && 'I’d like a branch, please.\nOne that holds an owl.',
    how: 'Didn’t make a sound',
    far: 'shh',
    source: 'https://www.audubon.org/magazine/silent-flight-of-owls-explained',
    wide: 40,
    box: '0 0 80 116',
    art: `<path d="M40 6C64 6 72 26 70 52c-2 30-12 52-30 58C22 104 12 82 10 52 8 26 16 6 40 6z" fill="#d8a763"/>
      <path d="M40 12c17 0 24 12 21 26-2 11-12 17-21 24-9-7-19-13-21-24-3-14 4-26 21-26z" fill="#fff8ec"/>
      <path d="M40 60c10 0 17 8 15 22-2 13-8 22-15 26-7-4-13-13-15-26-2-14 5-22 15-22z" fill="#fff1dc"/>
      <path d="M62 44c12 14 10 42-8 60 0-22 2-40 8-60zM18 44C6 58 8 86 26 104c0-22-2-40-8-60z" fill="#b98545"/>
      <circle cx="30" cy="33" r="5.4" fill="#17201e"/><circle cx="50" cy="33" r="5.4" fill="#17201e"/><path d="M40 38l-4 8 4 7 4-7z" fill="#e3a68a"/>
      <path d="M34 72h2M44 76h2M37 84h2M43 90h2" stroke="#b98545" stroke-width="3" stroke-linecap="round"/>
      <path d="M34 109v5M46 109v5" stroke="#7d4b35" stroke-width="4" stroke-linecap="round"/>`,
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
    how: 'Russia to the Alps',
    far: '2,486 km',
    source: 'https://phys.org/news/2022-04-nathusius-pipistrelle-migration-km-flight.html',
    wide: 60,
    box: '0 0 150 72',
    art: `<g class="wing"><path d="M75 26C60 10 34 2 2 12c10 6 14 14 14 24 10-6 20-4 26 6 8-6 16-4 22 6z" fill="#86687a"/></g>
      <g class="wing"><path d="M75 26c15-16 41-24 73-14-10 6-14 14-14 24-10-6-20-4-26 6-8-6-16-4-22 6z" fill="#86687a"/></g>
      <path d="M66 26c-1-6-1-12 1-16l6 7h4l6-7c2 4 2 10 1 16 5 14 0 36-9 42-9-6-14-28-9-42z" fill="#b58d78"/>
      <circle cx="71" cy="25" r="1.9" fill="#17201e"/><circle cx="79" cy="25" r="1.9" fill="#17201e"/>`,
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
    how: 'Carried over the road',
    far: '1 bucket',
    source: 'https://www.discoverwildlife.com/animal-facts/amphibians/toad-patrol',
    wide: 34,
    box: '0 0 102 62',
    art: `<path d="M16 34C20 19 36 13 52 17c24 5 41 19 43 39H22C8 56 8 46 16 34z" fill="#9a8f52"/>
      <path d="M12 40c8 7 20 9 32 6 3 5 1 10-4 10H22c-10 0-13-8-10-16z" fill="#e0d3a0"/>
      <path d="M60 57c-3-16 8-27 21-23 12 4 16 14 14 23z" fill="#7d7340"/>
      <path d="M58 57h38M40 42l-5 14H22" stroke="#7d7340" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <circle cx="31" cy="19" r="9" fill="#9a8f52"/><circle cx="30" cy="18" r="5.6" fill="#f2b33d"/><ellipse cx="30" cy="18" rx="4" ry="1.7" fill="#17201e"/>
      <path d="M11 38c9 5 20 5 31 0" stroke="#5a512d" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <path d="M52 27h1M62 34h1M71 28h1M56 41h1M82 42h1M75 48h1" stroke="#5f5730" stroke-width="5" stroke-linecap="round"/>`,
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
    how: 'On foot, all night',
    far: '4 km',
    source: 'https://www.auckland.ac.nz/en/news/2026/12/04/dianne-brunton-hedgehog-distance-record.html',
    wide: 44,
    box: '0 0 116 72',
    art: `<path d="M36 64h13l-2 7H34zM80 64h13l-2 7H78z" fill="#4a332b"/>
      <path d="M16 66 22 61l-5-7 7-4-4-7 8-2-1-8h8V24l8 2 3-8 7 4 5-7 6 6 6-6 5 7 7-4 3 8 8-2v9h8l-1 8 8 2-4 7 7 4-5 7 6 5z" fill="#7d4b35"/>
      <path d="M70 15l5 7 7-4 3 8 8-2v9h8l-1 8 8 2-4 7 7 4-5 7 6 5C80 54 80 34 70 15z" fill="#5f3626"/>
      <path d="M38 40l-5-6M52 30l-4-7M68 28v-8M84 33l4-7M96 45l6-5M50 46l-5-6M66 42l-1-8M82 47l4-7M94 58l7-3" stroke="#c99a72" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      <path d="M5 56c8-3 14-14 28-16 8 6 12 16 9 28H26C16 68 8 64 5 56z" fill="#e3c19c"/>
      <path d="M33 40c8 6 12 16 9 28h-9c4-8 4-19 0-28z" fill="#cda57d"/>
      <circle cx="37" cy="45" r="5" fill="#a8785a"/>
      <circle cx="6" cy="56" r="3.8" fill="#17201e"/><circle cx="23" cy="51" r="2.6" fill="#17201e"/>`,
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
    how: 'By the stars',
    far: '1,000 km',
    source:
      'https://www.npr.org/2025/06/18/nx-s1-5434328/how-migrating-australian-moths-find-caves-hundreds-of-miles-away',
    wide: 32,
    box: '0 0 104 80',
    art: `<g class="wing"><path d="M50 46C34 46 22 56 24 74c14 2 26-8 28-24z" fill="#c4966d"/><path d="M52 28C36 14 14 14 2 32c8 15 28 24 48 20z" fill="#8a5a41"/>
      <path d="M34 26l-9 12M14 27l-4 8" stroke="#4f3024" stroke-width="3" stroke-linecap="round"/><circle cx="25" cy="39" r="4.4" fill="#ecd0b2"/><circle cx="25" cy="39" r="2" fill="#4f3024"/></g>
      <g class="wing"><path d="M54 46c16 0 28 10 26 28-14 2-26-8-28-24z" fill="#c4966d"/><path d="M52 28c16-14 38-14 50 4-8 15-28 24-48 20z" fill="#8a5a41"/>
      <path d="M70 26l9 12M90 27l4 8" stroke="#4f3024" stroke-width="3" stroke-linecap="round"/><circle cx="79" cy="39" r="4.4" fill="#ecd0b2"/><circle cx="79" cy="39" r="2" fill="#4f3024"/></g>
      <ellipse cx="52" cy="46" rx="6.5" ry="19" fill="#6b4231"/><circle cx="52" cy="26" r="7.5" fill="#d9b48c"/>
      <path d="M49 20c-4-8-10-12-17-13M55 20c4-8 10-12 17-13" stroke="#c4966d" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <circle cx="49" cy="25" r="1.7" fill="#17201e"/><circle cx="55" cy="25" r="1.7" fill="#17201e"/>`,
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
    how: 'Winters in the Congo',
    far: '8,000 km',
    source: 'https://bto.org/press-releases/worcestershire-cuckoos-are-go',
    wide: 50,
    box: '0 0 140 90',
    art: `<path d="M52 74l-1 12h-9M63 73v13h-8" stroke="#f2b33d" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M20 26C22 12 42 10 46 24c4 9 16 10 28 16 24 8 44 18 64 34-22 0-34-6-46-8-14 8-34 10-48 2C28 60 20 44 20 26z" fill="#7f919c"/>
      <path d="M22 40c12 6 24 6 34 2 4 10 14 20 30 25-14 6-30 7-42 1-13-7-20-18-22-28z" fill="#fff8ec"/>
      <path d="M26 48c10 4 20 4 30 1M31 56c10 3 20 3 30 0M39 63c9 2 18 2 28 0" stroke="#56656f" stroke-width="2.6" stroke-linecap="round" fill="none"/>
      <path d="M56 38c20 2 40 14 56 28-22 2-44-4-54-14-5-5-6-11-2-14z" fill="#64757f"/>
      <path d="M22 22 9 24l13 5z" fill="#f2b33d"/><circle cx="32" cy="22" r="3.8" fill="#f2b33d"/><circle cx="32" cy="22" r="2" fill="#17201e"/>`,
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
    how: 'Norway to Canada',
    far: '3,506 km',
    source:
      'https://www.rcinet.ca/eye-on-the-arctic/2019/06/27/arctic-fox-migration-svalbard-canada-greenland-research-norway/',
    wide: 50,
    box: '0 0 120 116',
    art: `<path d="M60 112c-6-24 14-42 38-36 20 6 24 28 8 36z" fill="#d9cdb9"/>
      <path d="M100 80c12 8 14 24 4 32H84c14-6 20-18 16-32z" fill="#fff8ec"/>
      <path d="M34 52c14-8 34-2 43 16 8 16 8 32 4 44H34c-7-18-8-44 0-60z" fill="#fff8ec"/>
      <path d="M50 113c-3-20 8-34 22-31 11 3 14 20 8 31z" fill="#ebdfcb"/>
      <path d="M35 58c12 2 20 0 27-6 2 14-4 26-12 32-10-4-16-14-15-26z" fill="#ebdfcb"/>
      <path d="M38 82v26M51 84v24" stroke="#fff8ec" stroke-width="10" stroke-linecap="round"/><path d="M44.5 88v24" stroke="#cbbda6" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M34 16 36 1l12 12zM58 14 68 2l2 17z" fill="#d9cdb9"/>
      <path d="M12 44c-3-3-1-7 4-8 5-14 12-21 22-23 14-4 30 2 34 16 4 16-8 29-26 29-14 0-22-7-34-14z" fill="#fff8ec"/>
      <path d="M12 44c10 3 20 4 30 2-4 8-10 11-14 9-6-3-11-7-16-11z" fill="#ebdfcb"/>
      <circle cx="12" cy="41" r="4" fill="#17201e"/><path d="M31 33c2-3 7-3 9 0-2 3-7 3-9 0zM55 31c2-3 7-3 9 0-2 3-7 3-9 0z" fill="#17201e"/>`,
  },
  {
    kind: 'penguin',
    name: 'Adélie penguin',
    likes: 'quiet',
    sits: 'ground',
    moves: 'waddle',
    says: ['Can’t fly.\nCame anyway.', 'Got a lift on some ice.\nLovely, while it lasted.'],
    how: 'Partly by ice',
    far: '17,600 km',
    source: 'https://antarcticsun.usap.gov/science/2230',
    wide: 38,
    box: '0 0 78 120',
    art: `<path d="M12 118c0-7 8-10 17-9l2 9zM38 109c9-1 18 2 18 9H36z" fill="#f0917a"/>
      <path d="M58 46c12 12 18 28 15 46-9-6-16-20-17-34z" fill="#1c1520"/>
      <path d="M38 4c15 0 21 11 21 24 0 11 8 22 9 41 2 23-6 43-32 45C14 112 5 92 7 69c1-18 12-30 12-41C19 14 24 4 38 4z" fill="#2b2430"/>
      <path d="M30 38c14 0 26 18 26 38 0 21-8 35-23 37-14-1-23-16-23-35 0-21 8-37 20-40z" fill="#fff8ec"/>
      <path d="M44 48c10 12 14 34 4 58-4 5-9 7-15 7 14-14 18-42 11-65z" fill="#e6d8c3"/>
      <path d="M15 50C6 60 1 74 4 90c7-7 11-17 13-28z" fill="#2b2430"/>
      <path d="M21 25 8 30l14 6z" fill="#b8563f"/>
      <circle cx="33" cy="22" r="5.6" fill="#fff8ec"/><circle cx="32.5" cy="22" r="2.8" fill="#17201e"/>`,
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
