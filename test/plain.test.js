'use strict';

// Checks the pages without a scene: the one about flights and trees, the one for wrong addresses, and what's
// left of the first page without JavaScript.

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { flight, open } = require('./browser.js');
const { serve } = require('./local.js');

const site = (...file) => fs.readFileSync(path.join(__dirname, '..', 'public', ...file), 'utf8');
const code = ['cities', 'places', 'tree', 'animals'].map((name) => site('js', `${name}.js`)).join('\n');
const { AIRPORTS, SURVIVORS, distance, flightKg, inWords, soaked, weigh } = new Function(
  `${code}\nreturn { AIRPORTS, SURVIVORS, distance, flightKg, inWords, soaked, weigh };`,
)();
const text = site('how-many-trees.html').replaceAll('\u00a0', ' ');

const tree = weigh(15, 12); // the one that the page is about
const debt = (from, to, seat) => 2 * flightKg(distance(AIRPORTS.get(from), AIRPORTS.get(to)), seat);
const needed = (kg) => [10, 20, 40].map((years) => Math.ceil(kg / soaked(tree, years)));
const weight = (kg) => (kg < 1000 ? `${Math.round(kg)} kg` : `${(kg / 1000).toFixed(1)} tonnes`);

describe('the page about flights and trees', () => {
  it('has the right numbers in the table', () => {
    const rows = [...text.matchAll(/<tr><th scope="row">.*<\/tr>/g)].map(([row]) => row);
    assert.equal(rows.length, 7);
    for (const row of rows) {
      const [, from, to] = row.match(/from=(\w+)&amp;to=(\w+)/);
      const kg = debt(from, to);
      const cities = `${AIRPORTS.get(from).name} to ${AIRPORTS.get(to).name}`;
      const link = `<a href="./?from=${from}&amp;to=${to}">${cities}</a> <small>${weight(kg)} of CO₂</small>`;
      const trees = needed(kg).map((count) => `<td>${count}</td>`);
      assert.equal(row, `<tr><th scope="row">${link}</th>${trees.join('')}</tr>`);
    }
  });

  it('has the right numbers everywhere else', () => {
    const kg = debt('LHR', 'JFK');
    const [ten, twenty, forty] = needed(kg);
    const [early, later, late] = [10, 20, 40].map((years) => weight(soaked(tree, years) / SURVIVORS));
    for (const line of [
      `about ${inWords(twenty)} young trees and 20 years to soak up. Here’s`,
      `about ${inWords(twenty)} young trees and 20 years to soak up. To be done in 10 years, make that ${ten}.`,
      `If you can wait 40, ${inWords(forty)} will do.`,
      `which comes to ${weight(kg)} of CO₂`,
      `save those ${weight(kg)}`,
      `15 m tall and 12 m wide takes about ${Math.round(tree.years)} years`,
      `soaked up ${early} of CO₂ after 10 years, ${later} after 20 and ${late} after 40.`,
      `each one counts for ${Math.round(SURVIVORS * 100)}% of a tree`,
    ])
      assert.ok(text.includes(line), `it should say "${line}"`);

    // "One way takes about half as many."
    for (const [, from, to] of text.matchAll(/from=(\w+)&amp;to=(\w+)/g)) {
      const [both, one] = [debt(from, to), debt(from, to) / 2].map(needed);
      both.forEach((count, i) => assert.ok(Math.abs(count / 2 - one[i]) < 1, `${from} to ${to}`));
    }

    // "about 22 kg a year … isn’t far off", "nearly three times as many trees and first class four times"
    assert.ok(Math.abs(tree.kg / tree.years / 22 - 1) < 0.25);
    const [business, first] = ['business', 'first'].map((s) => debt('LHR', 'SIN', s) / debt('LHR', 'SIN'));
    assert.ok(business > 2.75 && business < 3);
    assert.equal(first.toFixed(1), '4.0');
  });

  it('is one click away, and its flights are filled in for you', async () => {
    const { address, close } = await serve();
    for (const where of [undefined, address]) {
      const page = await open({ where });
      await page.click('#why');
      await page.click('#table');
      await page.waitForURL(/how-many-trees/);
      assert.equal(await page.textContent('h1'), 'How many trees does a flight take?');
      await page.done();
    }
    const page = await open({ where: `${address}how-many-trees`, night: null });
    await page.click('text=Auckland to London');
    await page.waitForURL(/from=AKL/);
    assert.deepEqual(await flight(page), ['Auckland', 'London']);
    await page.done();
    close();
  });

  it('fits any screen', async () => {
    const { address, close } = await serve();
    for (const where of ['how-many-trees', 'no/such/page'])
      for (const width of [320, 390, 844, 1280]) {
        const page = await open({ where: address + where, width, night: null });
        const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert.ok(over <= 0, `${where} is ${over} pixels too wide for ${width}`);
        const typefaces = await page.evaluate(() => [...document.fonts].map(({ status }) => status));
        assert.deepEqual(typefaces, ['loaded', 'loaded']);
        await page.done();
      }
    close();
  });
});

describe('everything around it', () => {
  it('has a page for wrong addresses', async () => {
    const { address, close } = await serve();
    const answer = await fetch(`${address}no/such/page`);
    assert.equal(answer.status, 404);
    assert.match(await answer.text(), /Nothing grows here/);
    const page = await open({ where: `${address}no/such/page`, night: null });
    await page.click('text=over there');
    await page.waitForFunction(() => typeof state == 'object', null, { polling: 50 });
    await page.done();
    close();
  });

  it('still says something without JavaScript', async () => {
    const page = await open({ javaScriptEnabled: false, night: null });
    assert.ok(await page.isVisible('#no-script h1'));
    assert.ok(!(await page.isVisible('#head')));
    await page.done();
  });

  it('sends everybody who wants to see the code to the same place', () => {
    const home = 'https://github.com/Phototonic/returnthicket';
    const links = (name) =>
      [...site(name).matchAll(/href="(https:\/\/github\.com\/Photo[^"]*)"/g)].map(([, to]) => to);
    const [about, ...rest] = links('index.html').sort((a, b) => b.length - a.length);
    assert.deepEqual(rest, [home, home]);
    // and one to a part of the docs, which has to be there
    const [, name, part] = about.match(/^.+\/blob\/main\/(docs\/[\w-]+\.md)#([\w-]+)$/);
    const titles = [...fs.readFileSync(path.join(__dirname, '..', name), 'utf8').matchAll(/^#+ (.+)$/gm)];
    assert.ok(
      titles.some(([, title]) => title.toLowerCase().replaceAll(' ', '-') == part),
      about,
    );
    assert.deepEqual(links('how-many-trees.html'), [home]);
  });

  it('never gives two things the same name', () => {
    const twice = (names) => names.filter((name, i) => names.indexOf(name) != i);
    for (const name of ['index', 'how-many-trees', 'live', '404'])
      assert.deepEqual(twice([...site(`${name}.html`).matchAll(/ id="([^"]+)"/g)].map(([, id]) => id)), []);
    const scripts = [...site('index.html').matchAll(/<script src="js\/(.+?)">/g)].map(([, name]) => name);
    const names = scripts.flatMap((name) =>
      [...site('js', name).matchAll(/^(?:const|let|(?:async )?function\*?) (\w+)/gm)].map(([, one]) => one),
    );
    assert.ok(names.length > 500);
    assert.deepEqual(twice(names), []);
  });

  it('gives search engines the right addresses', () => {
    const addresses = [...site('sitemap.xml').matchAll(/<loc>(.+?)<\/loc>/g)].map(([, address]) => address);
    assert.equal(addresses.length, 3);
    for (const address of addresses) {
      const name = new URL(address).pathname.slice(1) || 'index';
      assert.ok(site(`${name}.html`).includes(`<link rel="canonical" href="${address}">`), address);
    }
    assert.match(site('robots.txt'), /^Sitemap: https:\/\/returnthicket\.com\/sitemap\.xml$/m);
  });
});
