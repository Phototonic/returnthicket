'use strict';

// Works out what a forest takes in at every hour of the day, and prints the table for public/js/hours.js.
//
// 1. Download hf004-02-filled.csv (38 MB) from Harvard Forest:
//    https://harvardforest1.fas.harvard.edu/exist/apps/datasets/showData.html?id=hf004
// 2. node tools/hours.js the/downloaded/file.csv
//
// It has every hour since October 1991. "gee" is what the leaves took in, as a negative number, and "par"
// is the light above them.

// The forest is in Massachusetts. This turns its winter time into the time on the clock there.
process.env.TZ = 'America/New_York';

const fs = require('node:fs');
const readline = require('node:readline');

const DARK = 3; // light below this is night, and whatever the leaves seem to do then is noise

(async () => {
  const months = Array.from({ length: 12 }, () => Array.from({ length: 24 }, () => ({ sum: 0, count: 0 })));
  let column;
  for await (const line of readline.createInterface({ input: fs.createReadStream(process.argv[2]) })) {
    const cells = line.replaceAll('"', '').split(',');
    if (!column) {
      const find = (name) => cells.findIndex((cell) => cell.startsWith(name));
      column = {
        year: find('year'),
        day: find('doy'),
        hour: find('hour'),
        taken: find('gee'),
        light: find('par.28m.filled'),
      };
      continue;
    }
    const [year, day, hour, taken, light] = Object.values(column).map((i) => +cells[i]);
    if (year < 1992) continue; // only the end of that year is there
    const time = new Date(Date.UTC(year, 0, day, hour + 5));
    const cell = months[time.getMonth()][time.getHours()];
    cell.sum += light > DARK ? -taken : 0;
    cell.count++;
  }
  for (const hours of months)
    console.log(`  [${hours.map(({ sum, count }) => Math.round((100 * sum) / count)).join(', ')}],`);
})();
