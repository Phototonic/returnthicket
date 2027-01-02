'use strict';

// Makes public/link.jpg and public/live.jpg, the pictures that show up when somebody shares a link to the page or
// to the live stream. It's the page itself, posing.
// Needs Playwright, like the tests do: node tools/link.js

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const site = path.join(__dirname, '..', 'public');
// Some apps show all of it, and others only a square from its middle. So everything there is to see fits in
// that square, and the words stay out of it.
const [width, height] = [1200, 630];
const side = (width - height) / 2;
// The top of the page gets cut off, because the trees on a high page are bigger.
const page = { width, height: 780 };
const top = page.height - height;

const style = `
  :root { --panel: 64px }
  #stage { color: #fdf3e4 }
  #head, #small, #panel > *, #tag, #dot { visibility: hidden !important }
  .words { position: absolute; left: 52px; margin: 0; font-family: var(--serif) }
  h2.words { top: ${top + 132}px; color: #17302b; font-size: 66px; line-height: 1.12; letter-spacing: -0.02em;
    white-space: pre }
  h2.words + h2 { top: ${top + 222}px; left: ${width - side + 14}px }
  p.words { bottom: 22px; font-size: 28px }
`;

// A tree on a summer's evening, with its drawing around it.
const poseTree = (top) => {
  hurry(); // past the opening
  isNight = () => false; // whatever the time is
  goToSeason(1, true);
  stage.insertAdjacentHTML(
    'beforeend',
    `<h2 class="words">Draw\na tree</h2><h2 class="words">to soak\nup your\nflight.</h2>
    <p class="words">Return Thicket</p>`,
  );
  measure();
  for (let t = 0; t < 10; t += 1 / 20) tick(1 / 20);
  // the sun behind the tree, a plane on its way there, and the drawing back on top
  view.sun = [790, 330, 84];
  view.trails = [{ x: [-60, 575], y: [top + 128, top + 62, 30, 22], wait: 0 }];
  Object.assign(state, { ink: 1, head: 0.8, paid: 0 });
};

// The live stream, a few weeks in.
const poseStream = (top) => {
  hurry();
  isNight = () => false;
  stage.insertAdjacentHTML(
    'beforeend',
    `<h2 class="words">Live</h2><h2 class="words">until\n2065.</h2>
    <p class="words">Return Thicket</p>`,
  );
  measure();
  setWeather({});
  stream.spell = Math.floor(Date.now() / (3 * HOUR));
  for (let t = 0; t < 10; t += 1 / 20) tick(1 / 20);
  view.sun = [740, 330, 84];
  view.flight = { x: [-60, 1260], y: [top + 200, top + 40, 30, 20], wait: 0 };
};

async function take(browser, name, query, pose) {
  const tab = await browser.newPage({
    viewport: page,
    deviceScaleFactor: 2,
    locale: 'en-GB',
    timezoneId: 'Europe/London',
  });
  await tab.addInitScript(() => (window.requestAnimationFrame = () => 0)); // it holds still
  await tab.goto(pathToFileURL(path.join(site, 'index.html')).href + query);
  await tab.addStyleTag({ content: style });
  await tab.evaluate(pose, top);
  await tab.evaluate(() => document.fonts.ready);
  const words = await tab.$$eval('.words', (all) =>
    all.map((one) => [one.textContent, one.getBoundingClientRect().toJSON()]),
  );
  for (const [text, { left, right }] of words)
    if (!((left > 0 && right < side) || (left > width - side && right < width)))
      throw new Error(`"${text.replaceAll('\n', ' ')}" doesn't fit beside the square`);
  await tab.evaluate(() => (paint(), render()));
  const big = await tab.screenshot({ clip: { x: 0, y: top, width, height } });

  // twice the size and then half of that is smoother than the right size straight away
  await tab.setViewportSize({ width, height });
  await tab.goto('about:blank');
  await tab.setContent(`<img src="data:image/png;base64,${big.toString('base64')}">`);
  const small = await tab.evaluate(
    async ([width, height]) => {
      const image = document.images[0];
      await image.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width, height });
      const pen = canvas.getContext('2d');
      pen.imageSmoothingQuality = 'high';
      pen.drawImage(image, 0, 0, width, height);
      return canvas.toDataURL('image/jpeg', 0.88).split(',')[1];
    },
    [width, height],
  );
  fs.writeFileSync(path.join(site, name), Buffer.from(small, 'base64'));
  await tab.close();
}

(async () => {
  const browser = await chromium.launch({
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    ],
  });
  await take(browser, 'link.jpg', '?weather=clear&tree=none', poseTree);
  await take(browser, 'live.jpg', '?stream', poseStream);
  await browser.close();
})();
