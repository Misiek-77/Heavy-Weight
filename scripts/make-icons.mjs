/**
 * Writes the app icons from one square picture (the source is not kept in the repository).
 *
 *   node scripts/make-icons.mjs <picture.jpg|png>
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { Jimp } from 'jimp';

const source = process.argv[2];
if (!source) throw new Error('Usage: node scripts/make-icons.mjs <square picture>');

for (const [size, name] of [
  [192, 'icon-192.png'],
  [512, 'icon-512.png'],
  [180, 'apple-touch-icon.png'],
]) {
  const image = await Jimp.fromBuffer(readFileSync(source));
  if (image.width !== image.height) throw new Error('The picture must be square.');
  image.resize({ w: size, h: size });
  writeFileSync(`public/${name}`, await image.getBuffer('image/png'));
}
console.log('Icons written to public/.');
