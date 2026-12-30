// Writes the page's real HTML into build/index.html, so it can be read before
// JavaScript runs: by people on slow phones, search engines and link previews.
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';

const { html } = await import('../.prerender/prerender.js');
const page = 'build/index.html';
const files = readdirSync('build/assets');
const find = (pattern) => {
  const name = files.find((f) => pattern.test(f));
  if (!name) throw new Error(`prerender: nothing matches ${pattern} in build/assets`);
  return `./assets/${name}`;
};
// Fetch these straight away instead of one after another.
const early = [
  `<link rel="preload" href="${find(/^mona-sans.*\.woff2$/)}" as="font" type="font/woff2" crossorigin />`,
  `<link rel="modulepreload" href="${find(/^scene-.*\.js$/)}" />`,
  `<link rel="preload" href="${find(/^portrait-(?!still).*\.webp$/)}" as="image" crossorigin />`,
].join('\n    ');

let out = readFileSync(page, 'utf8');
const put = (mark, text) => {
  if (!out.includes(mark)) throw new Error(`prerender: ${mark} not found`);
  out = out.replace(mark, () => text);
};
put('<div id="root"></div>', `<div id="root">${html()}</div>`);
put('</title>', `</title>\n    ${early}`);
writeFileSync(page, out);
rmSync('.prerender', { recursive: true });
