// Pixel descriptors only. The index contains no character abilities or rules.
export function iconMask(data: Uint8Array | Uint8ClampedArray) {
  const mask = new Int8Array(data.length / 4);
  for (let i = 0; i < mask.length; i++) {
    const red = data[i * 4], green = data[i * 4 + 1], blue = data[i * 4 + 2];
    if (data[i * 4 + 3] < 100) continue;
    if (blue - red > 48 && blue > green) mask[i] = 1;
    if (red - Math.max(green, blue) > 42) mask[i] = -1;
  }
  return mask;
}

export function describeIcon(mask: Int8Array, stride: number, x: number, y: number, w: number, h: number, ink: number) {
  const bins = new Uint16Array(16 * 16);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (mask[(y + j) * stride + x + i] === ink) bins[Math.floor(j * 16 / h) * 16 + Math.floor(i * 16 / w)]++;
  }
  return Array.from(bins, n => Math.min(9, Math.round(n * 9 * 256 / (w * h)))).join('');
}

export function* iconRegions(mask: Int8Array, width: number, height: number, gap = 3) {
  const visited = new Uint8Array(mask.length);
  // Cluster nearby marks of the same ink. Ignore isolated text and reject ambiguous matches.
  for (let n = 0; n < mask.length; n++) {
    const ink = mask[n];
    if (!ink || visited[n]) continue;
    const queue = [n];
    visited[n] = 1;
    let x = width, y = height, r = 0, b = 0;
    for (let i = 0; i < queue.length; i++) {
      const px = queue[i] % width, py = Math.floor(queue[i] / width);
      x = Math.min(x, px); y = Math.min(y, py);
      r = Math.max(r, px); b = Math.max(b, py);
      for (let v = Math.max(0, py - gap); v <= Math.min(height - 1, py + gap); v++) {
        for (let u = Math.max(0, px - gap); u <= Math.min(width - 1, px + gap); u++) {
          const m = v * width + u;
          if (mask[m] !== ink || visited[m]) continue;
          visited[m] = 1;
          queue.push(m);
        }
      }
    }
    const w = r - x + 1, h = b - y + 1;
    if (Math.min(w,h) < (gap === 3 ? 17 : 12) || Math.max(w/h,h/w) > (gap === 3 ? 4 : 7) || queue.length < w*h*0.1) continue;
    yield { ink, x, y, w, h, area: queue.length };
  }
}
