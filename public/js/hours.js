'use strict';

// The hours real trees keep. Nearly all of their work gets done on summer days.
// Nothing here needs a browser, so the tests can run it on its own.

// What the leaves of a forest take in during every hour of a typical day, with a line for each month, in
// hundredths of a µmol of CO2 per m² a second. It's the average of 1992 to 2023 at Harvard Forest, an oak
// and maple wood in Massachusetts, by the clock on the wall there. tools/hours.js worked it out from
// https://harvardforest1.fas.harvard.edu/exist/apps/datasets/showData.html?id=hf004.
const TAKEN_IN = [
  [0, 1, 0, 0, 0, 0, 0, 14, 20, 21, 26, 25, 29, 31, 28, 26, 17, 0, 1, 0, 0, 1, 0, 0],
  [0, 2, 0, 1, 1, 0, 4, 20, 21, 24, 29, 25, 28, 28, 26, 22, 22, 5, 0, 1, 0, 1, 1, 0],
  [2, 1, 2, 2, 2, 1, 18, 35, 48, 58, 73, 77, 80, 77, 75, 64, 49, 31, 10, 1, 1, 1, 2, 1],
  [1, 2, 1, 1, 1, 2, 45, 122, 183, 245, 288, 298, 298, 285, 271, 246, 207, 147, 87, 23, 1, 1, 2, 1],
  [1, 2, 1, 1, 1, 46, 275, 505, 691, 823, 919, 951, 955, 928, 893, 795, 681, 538, 351, 158, 3, 1, 1, 1],
  [
    1, 0, 0, 0, 0, 182, 802, 1410, 1893, 2187, 2378, 2464, 2456, 2422, 2309, 2142, 1838, 1499, 1039, 491, 41,
    1, 1, 1,
  ],
  [
    1, 2, 1, 1, 3, 107, 716, 1443, 2002, 2363, 2596, 2733, 2723, 2712, 2577, 2381, 2074, 1650, 1125, 487, 26,
    1, 1, 2,
  ],
  [
    3, 4, 3, 3, 3, 10, 340, 1029, 1631, 2018, 2297, 2417, 2438, 2359, 2263, 2022, 1727, 1319, 736, 180, 2, 2,
    2, 2,
  ],
  [2, 2, 2, 3, 4, 7, 80, 557, 1103, 1498, 1746, 1871, 1906, 1859, 1741, 1525, 1217, 772, 258, 4, 3, 3, 2, 3],
  [1, 1, 1, 1, 1, 1, 4, 169, 437, 625, 746, 823, 837, 809, 727, 598, 438, 211, 9, 1, 1, 2, 1, 2],
  [0, 0, 0, 0, 0, 0, 7, 60, 95, 118, 143, 144, 147, 136, 112, 76, 28, 4, 0, 1, 3, 1, 0, 0],
  [0, 0, 0, 0, 0, 1, 0, 19, 31, 38, 46, 46, 48, 51, 42, 33, 4, 0, 0, 0, 1, 0, 0, 0],
];

// Plants breathe out more than half of that again. Going by over 200 studies they keep about 46%, see
// https://doi.org/10.1093/treephys/tpz034. The forest's instruments can't tell the breath of a tree from
// that of the soil, so here the trees' share is spread evenly over the days and nights of a month.
const KEPT = 0.46;

const TROPIC = 23.4; // no winter any closer to the equator than this

// How a year's work is spread over the months at that latitude. South of the equator it's the other way
// round, and in the tropics every month is an average one. For each month: its share of the year, what was
// done before it, and how much of a day's work is done by every hour from 0 to 24. That dips below 0 at
// night, and by the end of the afternoon it's a bit over 1.
function almanac(lat) {
  const total = (list) => list.reduce((sum, x) => sum + x, 0);
  const average = TAKEN_IN[0].map((_, hour) => total(TAKEN_IN.map((hours) => hours[hour])) / 12);
  const months = TAKEN_IN.map((_, month) =>
    Math.abs(lat) < TROPIC ? average : TAKEN_IN[(month + (lat < 0 ? 6 : 0)) % 12],
  );
  const lengths = months.map((_, month) => new Date(2027, month + 1, 0).getDate());
  const year = total(months.map((hours, month) => total(hours) * lengths[month]));
  let before = 0;
  return months.map((hours, month) => {
    const day = total(hours);
    const share = (day * lengths[month]) / year;
    const done = [0];
    for (const taken of hours) done.push(done.at(-1) + (taken / day - (1 - KEPT) / 24) / KEPT);
    before += share;
    return { share, before: before - share, done };
  });
}

const daysIn = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();

// A moment as a year, and how much of that year's work is done by then. So 2027.5 isn't the middle of
// 2027, but when half of its work is done.
function workDone(time, months) {
  const date = new Date(time);
  const { share, before, done } = months[date.getMonth()];
  const hour = date.getHours();
  const part = (date.getMinutes() + date.getSeconds() / 60 + date.getMilliseconds() / 60000) / 60;
  const today = lerp(done[hour], done[hour + 1], part);
  return date.getFullYear() + before + (share * (date.getDate() - 1 + today)) / daysIn(date);
}

// How fast it's going. 1 is the average over a year. Below 0 they breathe out more than they take in.
function pace(time, months) {
  const date = new Date(time);
  const { share, done } = months[date.getMonth()];
  const hour = date.getHours();
  return (((done[hour + 1] - done[hour]) * share) / daysIn(date)) * 24 * 365.25;
}

// How many years' worth of work trees have done since they were planted. A whole year is always one,
// whatever the season it started in. What they breathe out in their first night doesn't count, or they'd
// start out with less than nothing.
function yearsWorked(planted, now, months) {
  const until = Math.max(planted, now);
  const dawn = new Date(planted);
  const { done } = months[dawn.getMonth()];
  dawn.setHours(done.indexOf(Math.min(...done)), 0, 0, 0);
  if (dawn < planted) dawn.setDate(dawn.getDate() + 1);
  const start = Math.min(workDone(planted, months), workDone(Math.min(dawn, until), months));
  return Math.max(0, workDone(until, months) - start);
}

// In winter there's next to nothing to do. This is the month they wake up in, from 0 to 11, or null if
// they're up.
function wakesIn(time, months) {
  const isUp = (month) => months[month].share > 0.015;
  let month = new Date(time).getMonth();
  if (isUp(month)) return null;
  while (!isUp(month)) month = (month + 1) % 12;
  return month;
}

// The season at that latitude, counted like the scene does: 0 is spring and 3 is winter.
function seasonAt(time, lat) {
  if (Math.abs(lat) < TROPIC) return 1;
  return (Math.floor((new Date(time).getMonth() + 10) / 3) + (lat < 0 ? 2 : 0)) % 4;
}
