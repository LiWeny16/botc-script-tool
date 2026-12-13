// Run after replacing local artwork. This generator never downloads user artwork.
// Remote aliases in verified-icon-sources were compared against bundled originals
// by file bytes or decoded RGBA. A changed original must be reverified.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const digest = input => createHash('sha256').update(input).digest('hex');
const verified = JSON.parse(await readFile('scripts/verified-icon-sources.json', 'utf8'));
const sizes = {
  '/imgs/icons/fabled/onion.webp': 240,
  '/imgs/images/sources/night-legend-cloud-v1.webp': 1080,
};
const sources = [...Object.keys(verified), ...Object.keys(sizes)];
const entries = [];
await mkdir('public/imgs/display', { recursive: true });
for (const original of sources) {
  const input = await readFile('public' + original);
  if (verified[original] && verified[original].sha !== digest(input)) throw Error('Check icon source: ' + original);
  const resize = width => sharp(input).resize({ width, withoutEnlargement: true });
  const thumb = await resize(14).webp({ quality: 36, alphaQuality: 45 }).toBuffer();
  const display = await resize(sizes[original] ?? 256).webp({ quality: 88, effort: 4 }).toBuffer();
  const key = digest(display).slice(0, 16);
  await writeFile('public/imgs/display/' + key + '.webp', display);
  entries.push({ original, key, blur: thumb.toString('base64'), urls: verified[original]?.urls ?? [] });
}
await writeFile('src/data/display-art.json', JSON.stringify(entries, null, 2) + '\n');
console.log('Prepared', entries.length, 'progressive previews');
