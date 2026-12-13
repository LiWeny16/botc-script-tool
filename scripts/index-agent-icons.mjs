// Run with Node 24 after changing the editor's icon artwork.
import sharp from 'sharp';
import { readdir, writeFile } from 'node:fs/promises';
import { describeIcon, iconMask, iconRegions } from '../src/utils/agentIconShape.ts';

const entries = [];
for (const folder of ['townsfolk', 'outsider', 'minion', 'demon', 'traveler']) {
  const dir = 'public/imgs/icons/' + folder;
  for (const file of (await readdir(dir)).sort()) {
    if (!/\.(png|webp)$/i.test(file)) continue;
    const { data, info: { width, height } } = await sharp(dir + '/' + file).ensureAlpha().resize(180,180,{fit:'inside'}).raw().toBuffer({resolveWithObject:true});
    const mask = iconMask(data);
    const largest = [...iconRegions(mask, width, height)].sort((a,b) => b.area - a.area)[0];
    if (!largest) continue;
    const { x, y, w, h, ink } = largest;
    entries.push({id: file.split('.')[0], ink, ratio: +(w/h).toFixed(2), shape: describeIcon(mask,width,x,y,w,h,ink)});
  }
}
await writeFile('src/data/agentIconIndex.json', '[\n' + entries.map(entry => JSON.stringify(entry)).join(',\n') + '\n]\n');
console.log(entries.length, 'icon fingerprints');
