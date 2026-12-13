import { describeIcon, iconMask, iconRegions } from './agentIconShape';
import { getCharacterDictionary, getCharacterInDictionary } from '../data/canonicalCharacters';
import type { Language } from './languages';
import icons from '../data/agentIconIndex.json';

export async function identifyIcons(url: string, language: Language) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 1440 / Math.max(img.width, img.height));
  const width = canvas.width = Math.max(1, Math.round(img.width * scale));
  const height = canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, width, height);
  const mask = iconMask(ctx.getImageData(0, 0, width, height).data);
  const result: { name: string; x: number; y: number }[] = [];
  const dict = getCharacterDictionary(language);

  for (const { ink, x, y, w, h } of iconRegions(mask, width, height)) {
    const shape = describeIcon(mask,width,x,y,w,h,ink);
    let best = 1, next = 1, id = '';
    for (const icon of icons) {
      if (icon.ink !== ink || Math.abs(Math.log(icon.ratio*h/w)) > 0.22) continue;
      let delta = 0;
      for (let k = 0; k < shape.length; k++) delta += Math.abs(shape.charCodeAt(k) - icon.shape.charCodeAt(k));
      const score = delta / (9 * shape.length) + Math.abs(Math.log(icon.ratio*h/w)) * 0.35;
      if (score < best) { next = best; best = score; id = icon.id; }
      else next = Math.min(next, score);
    }
    const role = getCharacterInDictionary(dict, id);
    if (!role || best > 0.15 || next - best < 0.05) continue;
    result.push({ name: role.name, x: Math.round((x+w/2)*100/width), y: Math.round((y+h/2)*100/height) });
  }
  if (language === 'cn' && result.length >= 5 && Math.max(img.width, img.height) <= 2800) {
    const labels = await recognizeLabels(img).catch(() => []);
    if (labels.length >= 5) {
      // The two sidebars often repeat the artwork from the character list.
      const unmatched = result.filter(hit => hit.x > 6 && hit.x < 94 && !labels.some(label => label.name === hit.name));
      return [...labels, ...unmatched].sort((a, b) => a.y - b.y || a.x - b.x).slice(0, 50);
    }
  }
  return result.sort((a,b) => Math.abs(a.y-b.y) < 4 ? a.x-b.x : a.y-b.y).slice(0, 40);
}

// Compare colored name headings with the editor's font. This is local optical
// matching against names only. No script or current roster is used.
async function recognizeLabels(img: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  const mask = iconMask(ctx.getImageData(0, 0, img.width, img.height).data);
  const regions = [...iconRegions(mask, img.width, img.height, 5)]
    .filter(o => o.w > o.h * 1.6 && o.h <= 36);
  if (regions.length < 5) return [];
  const refs = await (templates ??= makeTemplates());
  const labels = [];
  for (const { x, y, w, h, ink } of regions) {
    if (h < 14 || w > 210) continue;
    const scores = new Map<string, number>();
    for (const ref of refs) {
      if (Math.abs(ref.w - w) > 3 || Math.abs(ref.h - h) > 2) continue;
      const maxErrors = ref.h * ref.w * 0.30;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        let delta = 0;
        for (let j = 0; j < ref.h && delta < maxErrors; j++) {
          const offset = (y + j + dy) * img.width + x + dx;
          for (let i = 0; i < ref.w; i++) {
            if ((mask[offset + i] === ink) !== !!ref.rows[j][i]) delta++;
          }
        }
        const score = delta / (ref.h * ref.w);
        if (score < (scores.get(ref.name) ?? 1)) scores.set(ref.name, score);
      }
    }
    const [best, next] = [...scores].sort((a,b) => a[1] - b[1]);
    if (!best || best[1] > 0.25 || (next && next[1] - best[1] < 0.02)) continue;
    labels.push({ name: best[0], x: Math.round(x*100/img.width), y: Math.round(y*100/img.height) });
  }
  return labels;
}

let templates: ReturnType<typeof makeTemplates> | undefined;
async function makeTemplates() {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  await document.fonts.load('bold 19px jicao');
  canvas.width = 240;
  canvas.height = 52;
  const names = new Set(Object.values(getCharacterDictionary('cn')).map(c => c.name));
  const refs = [];
  for (const size of [19.2, 18.28]) {
    ctx.font = 'bold ' + size + 'px jicao, Dumbledor, serif';
    ctx.fillStyle = '#0078ba';
    for (const name of names) {
      if (name.length < 2 || name.length > 8) continue;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillText(name, 10, 30);
      const sample = iconMask(ctx.getImageData(0, 0, canvas.width, canvas.height).data);
      const box = iconRegions(sample, canvas.width, canvas.height, 5).next().value;
      if (!box || box.w < size * (name.length - 1)) continue;
      const rows = Array.from({ length: box.h }, (_, j) =>
        sample.slice((box.y + j) * canvas.width + box.x, (box.y + j) * canvas.width + box.x + box.w));
      refs.push({ name, w: box.w, h: box.h, rows });
    }
  }
  return refs;
}
