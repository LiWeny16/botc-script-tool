/**
 * BOTC Script Tool — Build pipeline: generate manifest.json from JSON script library.
 * github.com/LiWeny16/botc-script-tool | botc.letshare.fun
 *
 * Generate `public/scripts/json/manifest.json` from the JSON script library.
 *
 * This replaces the previous Python generator to keep the whole build toolchain
 * in Node.js/TS/JS.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { normalizeId, readCharacterNames } from './catalog-characters.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const JSON_ROOT = path.join(ROOT, 'public', 'scripts', 'json');
const MANIFEST_PATH = path.join(JSON_ROOT, 'manifest.json');

const DRY_RUN = process.argv.includes('--dry-run') || process.env.DRY_RUN === '1';
// Some existing file names differ in case between Windows and Git. Preserve
// the served URL, but resolve the metadata on both case-sensitive and NTFS builds.
function metadata(file) {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, file), 'utf8'));
  return new Map(Object.entries(data).map(([key, value]) => [key.toLowerCase(), value]));
}
const covers = metadata('catalog-covers.json');
const localSources = metadata('catalog-local-sources.json');
const characters = readCharacterNames(ROOT);
const localizedNames = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/locales/game-names.json'), 'utf8'));
for (const lang of ['de', 'es']) {
  for (const [id, name] of Object.entries(localizedNames[lang])) {
    const entry = characters.get(normalizeId(id));
    if (entry) entry[lang] = name;
  }
}
const byName = new Map();
for (const [id, role] of characters) {
  if (role.cn) byName.set(role.cn, id);
  if (role.en) byName.set(role.en, id);
}
const playableTeams = new Set(['townsfolk', 'outsider', 'minion', 'demon', 'traveler', 'traveller', 'fabled', 'loric']);
const roleNames = Object.create(null);
const editionPages = new Map([
  ['Trouble Brewing', 'Trouble_Brewing'],
  ['Sects & Violets', 'Sects_%26_Violets'],
  ['Bad Moon Rising', 'Bad_Moon_Rising'],
]);

function isHttps(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch { return false; }
}

function credit(meta, category, name, path) {
  const ref = localSources.get(path.toLowerCase());
  if (ref) {
    if (!isHttps(ref.sourceUrl) || !ref.sourceName) throw new Error('Invalid source for ' + path);
    return ref;
  }
  if (meta.sourceName && isHttps(meta.sourceUrl)) {
    return { sourceName: meta.sourceName, sourceUrl: meta.sourceUrl };
  }
  const page = category === 'official' && editionPages.get(name);
  if (page) return { sourceName: 'Blood on the Clocktower Wiki', sourceUrl: 'https://wiki.bloodontheclocktower.com/' + page };
  // A hosting address is not proof of authorship or first publication.
  return {
    sourceName: 'GitHub',
    sourceUrl: 'https://github.com/LiWeny16/botc-script-tool/blob/main/public' + path.split('/').map(encodeURIComponent).join('/'),
    sourceUnverified: true,
  };
}

function roster(data) {
  if (!Array.isArray(data)) return [];
  return data.flatMap(item => {
    const raw = typeof item === 'string' ? { id: item } : item;
    if (!raw || raw.id === '_meta') return [];
    const key = normalizeId(raw.id ?? '');
    const id = characters.has(key) ? key : byName.get(raw.name);
    const role = characters.get(id);
    const team = raw.team?.toLowerCase() || role?.team;
    if (!playableTeams.has(team)) return [];
    if (role) {
      const { cn, en, de, es } = role;
      roleNames[id] = { cn, en, de, es };
    }
    return [id || raw.name || raw.id].filter(Boolean);
  });
}

// Only public references go into the links index. Script data is requested on preview.
function linkedScripts() {
  const seen = new Set();
  return ['cn', 'en'].flatMap(lang => {
    const file = path.join(__dirname, `catalog-${lang}-links.json`);
    return JSON.parse(fs.readFileSync(file, 'utf8')).map(link => {
      if (!link.name || !link.author || !link.sourceName || !isHttps(link.sourceUrl) || seen.has(link.sourceUrl) ||
          (link.jsonUrl && !isHttps(link.jsonUrl))) throw new Error('Invalid or duplicate catalog link ' + link.name);
      seen.add(link.sourceUrl);
      const hash = crypto.createHash('sha256').update(link.sourceUrl).digest('hex').slice(0, 12);
      return { ...link, id: 'link-' + hash, category: link.category || 'official_mix', jsonUrl: link.jsonUrl || '',
        author: link.author || '', description: '', featuredIds: roster(link.featuredIds) };
    });
  });
}

// Make one small, local illustration per missing cover from roles actually on the script.
// Never load full character art or third-party image hosts on the gallery route.
async function roleArt(entries) {
  const icons = new Map();
  for (const team of ['townsfolk', 'outsider', 'minion', 'demon']) {
    const dir = path.join(ROOT, 'public/imgs/icons', team);
    for (const file of fs.readdirSync(dir).filter(file => file.endsWith('.png'))) {
      icons.set(normalizeId(file.slice(0, -4)), { team, path: path.join(dir, file) });
    }
  }
  const out = path.join(ROOT, 'public/scripts/role-art');
  if (!DRY_RUN) fs.mkdirSync(out, { recursive: true });
  for (const entry of entries) {
    const choices = [...new Set(entry.roles ?? entry.featuredIds)].map(id => icons.get(id)).filter(Boolean);
    const chosen = [];
    for (const team of ['townsfolk', 'demon', 'minion', 'outsider']) {
      const found = choices.find(icon => icon.team === team);
      if (found) chosen.push(found);
      if (chosen.length === 3) break;
    }
    const cards = [...new Set([...chosen, ...choices])].slice(0, 3);
    if (!cards.length) continue;
    const inputs = await Promise.all(cards.map(async (icon, i) => {
      const main = cards.length === 1 || (cards.length === 3 && i === 1);
      const size = main ? 168 : 130;
      const input = await sharp(icon.path).resize(size, size, { fit: 'contain', background: '#00000000' }).png().toBuffer();
      return { input, left: 240 + (i - (cards.length - 1) / 2) * 142 - size / 2, top: 92 - size / 2 };
    }));
    const buffer = await sharp({ create: { width: 480, height: 184, channels: 4, background: '#00000000' } })
      .composite(inputs).webp({ quality: 80 }).toBuffer();
    const name = crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 12) + '.webp';
    if (!DRY_RUN && !fs.existsSync(path.join(out, name))) fs.writeFileSync(path.join(out, name), buffer);
    entry.roleArt = '/scripts/role-art/' + name;
  }
}

function slugify(text) {
  // Python: ''.join(lower if isalnum else '-' ), collapse '--', trim '-', fallback to md5[0:8]
  let slug = '';
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    const isUpper = code >= 65 && code <= 90;
    const isLower = code >= 97 && code <= 122;
    const isDigit = code >= 48 && code <= 57;
    if (isUpper || isLower) slug += ch.toLowerCase();
    else if (isDigit) slug += ch;
    else slug += '-';
  }

  while (slug.includes('--')) slug = slug.replace(/--+/g, '-');
  slug = slug.replace(/^-+/, '').replace(/-+$/, '');

  if (!slug) {
    return crypto.createHash('md5').update(text, 'utf8').digest('hex').slice(0, 8);
  }
  return slug;
}

function detectCategory(dirPath) {
  const name = path.basename(dirPath).toLowerCase();
  if (name === 'official') return 'official';
  if (name === 'official_mix') return 'official_mix';
  return 'custom';
}

function readJsonSafely(p) {
  try {
    const raw = fs.readFileSync(p, 'utf8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function extractMeta(data) {
  // Python:
  // - dict: data.get('_meta', {}) or {}
  // - list: find first item where item.id == '_meta'
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    return data._meta || {};
  }
  if (Array.isArray(data)) {
    for (const item of data) {
      if (item && typeof item === 'object' && item.id === '_meta') {
        return item;
      }
    }
  }
  return {};
}

function walkJsonFiles(dir) {
  const out = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));

  for (const ent of entries) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      out.push(...walkJsonFiles(p));
    } else if (ent.isFile() && ent.name.toLowerCase().endsWith('.json')) {
      out.push(p);
    }
  }
  return out;
}

function collectEntries() {
  const entries = [];
  if (!fs.existsSync(JSON_ROOT)) return entries;

  const subs = fs.readdirSync(JSON_ROOT, { withFileTypes: true });
  subs.sort((a, b) => a.name.localeCompare(b.name));

  for (const sub of subs) {
    if (!sub.isDirectory()) continue;
    const category = detectCategory(path.join(JSON_ROOT, sub.name));
    const subDir = path.join(JSON_ROOT, sub.name);

    const jsonFiles = walkJsonFiles(subDir);
    // Keep stable ordering like Python `sorted(sub.rglob('*.json'))`
    jsonFiles.sort((a, b) => a.localeCompare(b));

    for (const jfPath of jsonFiles) {
      const data = readJsonSafely(jfPath);
      const meta = extractMeta(data);

      const fileName = path.basename(jfPath);
      const stem = fileName.replace(/\.json$/i, '');

      const name = meta.name || stem;
      const name_en =
        meta.name_en ||
        meta.title_en ||
        meta.nameEn ||
        meta.titleEn ||
        '';

      const author =
        meta.author ||
        meta.authors ||
        (category === 'official' ? 'Official' : '未知');
      const description = meta.description || '';
      const logo = meta.logo || meta.icon || '';

      const baseId = `${category}:${name}:${fileName}`;
      const id = slugify(baseId) + '-' + crypto.createHash('md5').update(baseId).digest('hex').slice(0, 8);

      const publicDir = path.join(ROOT, 'public');
      const publicRel = path.relative(publicDir, jfPath).split(path.sep).join('/');
      const jsonUrl = '/' + publicRel;

      const dirRel = path
        .relative(JSON_ROOT, path.dirname(jfPath))
        .split(path.sep)
        .join('/');

      const roles = roster(data);
      entries.push({
        id,
        name,
        nameEn: name_en,
        author,
        description,
        category,
        logo,
        jsonUrl,
        roles,
        roleCount: roles.length,
        cover: covers.get(jsonUrl.toLowerCase()),
        ...credit(meta, category, name_en, jsonUrl),
        file: fileName,
        dir: dirRel,
      });
    }
  }

  return entries;
}

function writeManifest(entries, links) {
  if (DRY_RUN) {
    console.log(`[generate-manifest] dry-run: would write ${MANIFEST_PATH}`);
    return;
  }
  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true });

  const payload = {
    generatedAt: new Date().toISOString(),
    version: 2,
    scripts: entries,
    links,
    roleNames,
  };

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(payload, null, 2), 'utf8');
}

async function main() {
  const entries = collectEntries();
  const links = linkedScripts();
  await roleArt([...entries, ...links]);
  console.log(`[generate-manifest] Generated ${entries.length} entries, ${links.length} links`);
  writeManifest(entries, links);
}

await main();

