// Renders the storybook drawings (scenes.ts) to images the site can load.
//   node tools/story/bake.mjs            -> public/images/story/*.webp + src/story/rooms.json
//   node tools/story/bake.mjs --raw DIR  -> also write raw RGBA for checking
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';
import { chromium } from 'playwright';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const rawDir = process.argv.includes('--raw') ? process.argv[process.argv.indexOf('--raw') + 1] : null;
const W = 1024;

const bundle = await rolldown({ input: path.join(here, 'bake-entry.ts') });
const { output } = await bundle.generate({ format: 'iife' });
const font = fs.readFileSync(path.join(root, 'node_modules/@fontsource/cormorant/files/cormorant-latin-500-normal.woff2')).toString('base64');

const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (e) => console.error('page error:', e.message));
await page.setContent(`<style>@font-face{font-family:Cormorant;font-weight:400 700;src:url(data:font/woff2;base64,${font})}</style><p style="font:500 20px Cormorant">a</p>`);
await page.evaluate(() => document.fonts.load('500 40px Cormorant').then(() => document.fonts.ready));
await page.addScriptTag({ content: output[0].code });
const { out, meta } = await page.evaluate((w) => window.bakeAll(w), W);
await browser.close();

if (rawDir) {
  fs.rmSync(rawDir, { recursive: true, force: true });
  fs.mkdirSync(rawDir, { recursive: true });
  for (const t of out) fs.writeFileSync(path.join(rawDir, `${t.name}.${t.size}.raw`), Buffer.from(t.data, 'base64'));
  fs.writeFileSync(path.join(rawDir, 'meta.json'), JSON.stringify(meta));
}
const imgDir = path.join(root, 'public/images/story');
fs.mkdirSync(imgDir, { recursive: true });
let total = 0;
for (const t of out) {
  // rgb = wash, alpha = paper/ink. exact keeps the colour under transparent pixels.
  const info = await sharp(Buffer.from(t.data, 'base64'), { raw: { width: t.size, height: t.size, channels: 4 } })
    .webp({ quality: 78, alphaQuality: 70, effort: 6, exact: true })
    .toFile(path.join(imgDir, `${t.name}.webp`));
  total += info.size;
}
fs.mkdirSync(path.join(root, 'src/story'), { recursive: true });
fs.writeFileSync(path.join(root, 'src/story/rooms.json'), JSON.stringify(meta, null, 1));
console.log(`${out.length} images, ${(total / 1024).toFixed(0)} KB`);
