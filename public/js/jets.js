'use strict';

// A year of flying by some famous people's private jets, worst first. tools/jets.js does the adding up,
// from an open record of private jet flights: https://doi.org/10.5281/zenodo.24051265 (CC BY 4.0).
//
// The year is the latest one with a decent record of all their jets. Nobody outside knows who was on
// board, and trackers miss some flights, so the page says "at least". docs/sources.md says which jets
// are left out, and how we know whose the others are. "note" goes at the end of the bill, to be fair to
// them.
const JET_SET = [
  {
    name: 'Elon Musk',
    year: 2024,
    jets: ['N628TS', 'N272BG'],
    flights: 336,
    tonnes: 3963,
    note: 'About a third of one jet’s flights went straight from one SpaceX site to another, so some of this was work.',
  },
  {
    name: 'Jeff Bezos',
    year: 2025,
    jets: ['N11AF', 'N756LB'],
    flights: 167,
    tonnes: 2689,
    note: 'The Bezos Earth Fund said in 2021 that Bezos offsets every flight and uses greener fuel.',
  },
  {
    name: 'Bill Gates',
    year: 2024,
    jets: ['N887WM'],
    flights: 165,
    tonnes: 2163,
    note: 'Gates says that paying Climeworks to pull CO₂ out of the air more than makes up for the family’s footprint.',
  },
  { name: 'Mark Zuckerberg', year: 2025, jets: ['N68885', 'N3880'], flights: 219, tonnes: 2091 },
  { name: 'Kylie Jenner', year: 2025, jets: ['N810KJ'], flights: 122, tonnes: 1634 },
  { name: 'Oprah Winfrey', year: 2025, jets: ['N540W'], flights: 139, tonnes: 1602 },
  { name: 'Kim Kardashian', year: 2025, jets: ['N1980K'], flights: 97, tonnes: 1524 },
  {
    name: 'Taylor Swift',
    year: 2022,
    jets: ['N621MM', 'N898TS'],
    flights: 151,
    tonnes: 1384,
    note: 'Swift’s team says the jet is often lent out, and that Swift bought more than double the credits needed to offset a whole tour’s travel.',
  },
];
