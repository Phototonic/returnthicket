'use strict';

// Turns the two drawings of the ticket into pictures: public/icon.svg into public/favicon.ico, for programs
// that can't read the drawing itself, and tools/home-screen.svg into public/icon.png, for phones.
// Needs Playwright, like the tests do: node tools/icons.js

const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const site = path.join(__dirname, '..', 'public');

// An .ico is a list of pictures with a table of contents in front.
function ico(pictures) {
  const contents = Buffer.alloc(6 + 16 * pictures.length);
  contents.writeUInt16LE(1, 2); // it's an icon
  contents.writeUInt16LE(pictures.length, 4);
  let start = contents.length;
  for (const [i, { size, png }] of pictures.entries()) {
    const entry = contents.subarray(6 + 16 * i);
    entry.writeUInt8(size, 0);
    entry.writeUInt8(size, 1);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6); // bits for every pixel
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(start, 12);
    start += png.length;
  }
  return Buffer.concat([contents, ...pictures.map(({ png }) => png)]);
}

(async () => {
  const browser = await chromium.launch();
  const tab = await browser.newPage();
  const draw = async (file, size, look) => {
    await tab.setViewportSize({ width: size, height: size });
    await tab.setContent(`
      <style> body { margin: 0 } svg { display: block; width: 100vw } </style>
      ${fs.readFileSync(file, 'utf8')}`);
    return tab.screenshot(look);
  };

  const pictures = [];
  for (const size of [16, 32, 48])
    pictures.push({ size, png: await draw(path.join(site, 'icon.svg'), size, { omitBackground: true }) });
  fs.writeFileSync(path.join(site, 'favicon.ico'), ico(pictures));
  fs.writeFileSync(path.join(site, 'icon.png'), await draw(path.join(__dirname, 'home-screen.svg'), 180));
  await browser.close();
})();
