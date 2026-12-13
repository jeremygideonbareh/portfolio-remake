// Regenerate after changes to the archive artwork, order or project count.
import { existsSync } from 'node:fs';
import sharp from 'sharp';
import { WORK } from '../src/config.js';

const cols = 6, width = 240, height = 150;
const layers = await Promise.all(WORK.map(async ({shot}, index) => {
  const custom = 'public/images/edition/' + shot + '.webp';
  const source = existsSync(custom) ? custom : 'public/images/work/' + shot + '.webp';
  return {
    input: await sharp(source).resize(width, height, {fit:'cover',position:'top'}).png().toBuffer(),
    left: (index % cols) * width,
    top: Math.floor(index / cols) * height,
  };
}));
await sharp({create: {
  width: cols * width, height: Math.ceil(layers.length / cols) * height,
  channels: 3, background: '#141411',
}}).composite(layers).webp({quality:73}).toFile('public/images/edition/atlas.webp');
