'use strict';

// Adds up a year of flights for everyone in public/js/jets.js, and prints the figures that belong in there.
//
// 1. Download the zip from https://doi.org/10.5281/zenodo.24051265 (2.6 GB) and unzip it.
// 2. node tools/jets.js the/unzipped/folder
//
// It only prints. Someone has to read the results before they go in public/js/jets.js, because jets get sold
// and people start hiding them. Both show up in the months.

const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');

const folder = process.argv[2];
const page = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'jets.js'), 'utf8');
const JET_SET = new Function(`${page}\nreturn JET_SET;`)();

(async () => {
  for (const year of new Set(JET_SET.map((person) => person.year))) {
    const people = JET_SET.filter((person) => person.year == year);
    const flights = new Map(people.flatMap(({ jets }) => jets.map((jet) => [jet, []])));
    const file = path.join(folder, `leg/v2/all/year=${year}/data.csv`);
    let columns;
    for await (const line of readline.createInterface({ input: fs.createReadStream(file) })) {
      const cells = line.split(',');
      if (columns) flights.get(cells[columns.tail_number])?.push(cells);
      else columns = Object.fromEntries(cells.map((name, i) => [name, i]));
    }
    for (const { name, jets } of people) {
      const all = jets.flatMap((jet) => flights.get(jet));
      const tonnes = all.reduce((sum, cells) => sum + cells[columns.co2_emissions] / 1000, 0);
      console.log(`${name}, ${year}: ${all.length} flights, ${Math.round(tonnes)} tonnes`);
      for (const jet of jets) {
        const months = Array(12).fill(0);
        for (const cells of flights.get(jet)) months[new Date(cells[columns.start]).getUTCMonth()]++;
        console.log(`  ${jet}: ${months.join(' ')} flights a month`);
      }
    }
  }
})();
