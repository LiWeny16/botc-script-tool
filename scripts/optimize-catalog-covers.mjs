// Generate compact catalog covers. The default mode is entirely offline.
// Run with --fetch to acquire missing remote covers from the URLs already in
// the catalog JSON. Redirects and SVGs are intentionally not accepted.
import { createHash } from 'node:crypto';
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');
const coversDir = path.join(publicDir, 'scripts', 'covers');
const indexPath = path.join(root, 'scripts', 'catalog-covers.json');
const manifestPath = path.join(publicDir, 'scripts', 'json', 'manifest.json');
const allowFetch = process.argv.includes('--fetch');
const maxBytes = 20 * 1024 * 1024;
const acceptedFormats = new Set(['jpeg', 'png', 'webp', 'gif', 'tiff', 'avif', 'heif']);
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
let previousIndex = {};
try { previousIndex = JSON.parse(await readFile(indexPath, 'utf8')); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
const existingFiles = await readdir(coversDir).catch(error => {
  if (error.code === 'ENOENT') return [];
  throw error;
});

function publicPath(url) {
  if (typeof url !== 'string' || !url.startsWith('/') || url.startsWith('//')) throw new Error('invalid local path');
  const target = path.resolve(publicDir, '.' + decodeURIComponent(url));
  const relative = path.relative(publicDir, target);
  if (!relative || relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error('path outside public directory');
  }
  return target;
}

async function checkedSource(entry) {
  const data = JSON.parse(await readFile(publicPath(entry.jsonUrl), 'utf8'));
  const meta = Array.isArray(data) ? data.find(item => item?.id === '_meta') : data?._meta;
  const logo = meta?.logo || meta?.icon || '';
  if (logo !== entry.logo) throw new Error('manifest logo differs from source JSON');
  return logo;
}

async function fetchRaster(url) {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw new Error('remote URL must use HTTPS');
  const response = await fetch(parsed, {
    redirect: 'manual',
    signal: AbortSignal.timeout(15000),
    headers: { Accept: 'image/webp,image/png,image/jpeg,image/gif;q=0.8' },
  });
  if (response.status >= 300 && response.status < 400) throw new Error(`redirect rejected (HTTP ${response.status})`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const contentType = response.headers.get('content-type')?.toLowerCase() || '';
  if (contentType.includes('svg') || contentType.includes('text/html')) throw new Error(`unsupported content type ${contentType}`);
  if (Number(response.headers.get('content-length')) > maxBytes) throw new Error('image exceeds size limit');
  let size = 0;
  const chunks = [];
  for await (const chunk of response.body) {
    size += chunk.byteLength;
    if (size > maxBytes) throw new Error('image exceeds size limit');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function processEntry(entry) {
  try {
    const logo = await checkedSource(entry);
    if (!logo) return { entry, reason: 'no logo' };
    // Include the source URL so changing a catalog logo cannot silently reuse an old thumbnail.
    const key = createHash('sha256').update(`${entry.jsonUrl}\0${logo}`).digest('hex');
    const remote = !logo.startsWith('/');
    let image;
    let metadata;
    let sourceSize;

    if (remote) {
      // Existing compressed covers are stable offline inputs; do not re-encode them.
      const previous = previousIndex[entry.jsonUrl]?.src;
      const name = typeof previous === 'string' && previous.startsWith('/scripts/covers/') ? previous.slice('/scripts/covers/'.length) : '';
      const currentPrefix = `cover-${key.slice(0, 12)}-`;
      const candidates = [...new Set([name, ...existingFiles.sort()])].filter(candidate =>
        candidate.startsWith(currentPrefix) && /^cover-[a-f0-9]{12}-[a-f0-9]{12}\.webp$/.test(candidate));
      for (const candidate of candidates) {
        try {
          const cached = await readFile(path.join(coversDir, candidate));
          const contentHash = createHash('sha256').update(cached).digest('hex').slice(0, 12);
          if (candidate !== `${currentPrefix}${contentHash}.webp`) continue;
          const info = await sharp(cached, { failOn: 'error' }).metadata();
          if (info.format === 'webp' && info.width && info.height && info.width <= 600 && info.height <= 270) {
            image = cached;
            metadata = info;
            break;
          }
        } catch { /* A missing or damaged cache can be fetched again. */ }
      }
    }
    if (!image) {
      if (remote && !allowFetch) return { entry, reason: 'remote cover not cached (use --fetch)' };
      const source = remote ? await fetchRaster(logo) : await readFile(publicPath(logo));
      sourceSize = source.length;
      const input = sharp(source, { limitInputPixels: 50_000_000, failOn: 'error' });
      const metadata = await input.metadata();
      if (!acceptedFormats.has(metadata.format)) throw new Error(`unsupported image format ${metadata.format || 'unknown'}`);
      image = await input.rotate().resize({ width: 600, height: 270, fit: 'inside', withoutEnlargement: true })
        .ensureAlpha().webp({ quality: 76, alphaQuality: 90, effort: 5 }).toBuffer();
    }

    metadata ??= await sharp(image, { failOn: 'error' }).metadata();
    if (metadata.format !== 'webp' || !metadata.width || !metadata.height || metadata.width > 600 || metadata.height > 270) {
      throw new Error('cached thumbnail is not a valid small WebP');
    }
    // The URL changes when pixels do, so browsers can cache covers safely.
    const contentHash = createHash('sha256').update(image).digest('hex').slice(0, 12);
    const filename = `cover-${key.slice(0, 12)}-${contentHash}.webp`;
    await writeFile(path.join(coversDir, filename), image);
    const blur = await sharp(image).resize({ width: 24, height: 12, fit: 'inside', withoutEnlargement: true })
      .blur(2).webp({ quality: 25, alphaQuality: 65, effort: 5 }).toBuffer();
    return {
      entry, sourceSize,
      cover: {
        src: `/scripts/covers/${filename}`,
        blur: `data:image/webp;base64,${blur.toString('base64')}`,
        width: metadata.width,
        height: metadata.height,
        size: image.length,
      },
    };
  } catch (error) {
    const reason = error instanceof Error ? `${error.message}${error.cause?.code ? ` (${error.cause.code})` : ''}` : String(error);
    return { entry, reason };
  }
}

await mkdir(coversDir, { recursive: true });
const entries = [...manifest.scripts].sort((a, b) => a.jsonUrl < b.jsonUrl ? -1 : a.jsonUrl > b.jsonUrl ? 1 : 0);
const results = await Promise.all(entries.map(processEntry));
const index = {};
for (const result of results) {
  if (result.cover) {
    index[result.entry.jsonUrl] = result.cover;
    console.log(`OK ${result.entry.name}: ${result.cover.width}x${result.cover.height}, ${result.cover.size} bytes${result.sourceSize ? ` (source ${result.sourceSize} bytes)` : ' (cached)'}`);
  } else console.log(`SKIP ${result.entry.name}: ${result.reason}`);
}
await writeFile(indexPath, JSON.stringify(index, null, 2) + '\n', 'utf8');
console.log(`Catalog covers: ${Object.keys(index).length}/${entries.length}; ${results.reduce((sum, result) => sum + (result.cover?.size || 0), 0)} bytes of WebP`);
