'use strict';

// Checks that the pages about all this (the README and its friends) don't send anybody to a place that isn't
// there, and that CONTRIBUTING.md knows every file.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const list = (folder, ending) =>
  fs.readdirSync(path.join(root, folder)).filter((name) => name.endsWith(ending));
const pages = [...list('.', '.md'), ...list('docs', '.md').map((name) => `docs/${name}`)];

// what GitHub calls a heading, in an address
const anchor = (heading) =>
  heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N} _-]/gu, '')
    .replaceAll(' ', '-');
const anchors = (name) => [...read(name).matchAll(/^#+ (.+)$/gm)].map(([, heading]) => anchor(heading));

test('every link from one page to another leads somewhere', () => {
  let seen = 0;
  for (const name of pages) {
    const text = read(name);
    const links = [...text.matchAll(/\]\(([^)\s]+)\)/g), ...text.matchAll(/(?:src|srcset|href)="([^"]+)"/g)];
    for (const [, link] of links) {
      if (/^https?:/.test(link)) continue;
      const [file, part] = link.split('#');
      const to = file ? path.posix.join(path.posix.dirname(name), file) : name;
      assert.ok(fs.existsSync(path.join(root, to)), `${name}: ${link}`);
      if (part) assert.ok(anchors(to).includes(part), `${name}: ${link}`);
      seen++;
    }
  }
  assert.ok(seen > 30);
});

test('every picture is on one of the pages, and says what’s on it', () => {
  const text = pages.map(read).join('\n');
  for (const name of fs.readdirSync(path.join(root, 'docs')))
    if (!name.endsWith('.md')) assert.ok(text.includes(name), name);
  for (const [picture, words] of text.matchAll(/!\[([^\]]*)\]/g)) assert.ok(words.length > 40, picture);
});

test('CONTRIBUTING.md has every file in it, and none that’s gone', () => {
  const table = read('CONTRIBUTING.md').split('## What')[1];
  const named = new Set([...table.matchAll(/`((?:public|server|tools)\/[^`]+)`/g)].map(([, name]) => name));
  for (const name of named) assert.ok(fs.existsSync(path.join(root, name)), name);
  const files = [
    ...list('public/js', '.js').map((name) => `public/js/${name}`),
    ...list('tools', '.js').map((name) => `tools/${name}`),
    ...list('public', '.html').map((name) => `public/${name}`),
    ...list('public', '.css').map((name) => `public/${name}`),
  ];
  for (const name of files) assert.ok(named.has(name), name);
  for (const name of list('test', '.test.js'))
    assert.ok(read('CONTRIBUTING.md').includes(`| \`${name}\` |`), name);
});
