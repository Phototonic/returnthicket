'use strict';

// Makes public/link.jpg, the picture that shows up when somebody shares a link to the page. It's the page
// itself, posing. Needs Playwright, like the tests do: node tools/link.js

const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const [width, height] = [1200, 630];
// The tree always stands in the middle, so this is a wider page with its right side cut off. The top goes
// too, because the trees on a high page are bigger.
const page = { width: 1770, height: 780 };
const top = page.height - height;

const style = `
  :root { --panel: 64px }
  #stage { color: #fdf3e4 }
  #head, #small, #panel > *, #tag, #dot { visibility: hidden !important }
  .words { position: absolute; left: 68px; margin: 0; font-family: var(--serif) }
  h2.words { top: ${top + 188}px; width: 620px; color: #17302b; font-size: 78px; line-height: 1.06;
    letter-spacing: -0.02em; text-wrap: balance }
  p.words { bottom: 22px; font-size: 28px }
`;

(async () => {
  const browser = await chromium.launch({
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    ],
  });
  const tab = await browser.newPage({
    viewport: page,
    deviceScaleFactor: 2,
    locale: 'en-GB',
    timezoneId: 'Europe/London',
  });
  await tab.addInitScript(() => (window.requestAnimationFrame = () => 0)); // it holds still
  await tab.goto(pathToFileURL(path.join(__dirname, '..', 'public', 'index.html')).href);
  await tab.addStyleTag({ content: style });
  await tab.evaluate((top) => {
    stage.insertAdjacentHTML(
      'beforeend',
      '<h2 class="words">Draw a tree to soak up your flight.</h2><p class="words">Return Thicket</p>',
    );
    measure();
    for (let t = 0; t < 9; t += 1 / 20) tick(1 / 20);
    // the sun behind the tree, a plane over the words, and the drawing back on top
    view.sun = [1090, 330, 84];
    view.trails = [{ x: [-60, 640], y: [top + 128, top + 62, 30, 22], wait: 0 }];
    Object.assign(state, { ink: 1, head: 0.8, paid: 0 });
  }, top);
  await tab.evaluate(() => document.fonts.ready);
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
  require('node:fs').writeFileSync(
    path.join(__dirname, '..', 'public', 'link.jpg'),
    Buffer.from(small, 'base64'),
  );
  await browser.close();
})();
