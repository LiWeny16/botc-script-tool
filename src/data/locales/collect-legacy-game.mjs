// Export existing Spanish/German game translations and exact-match TPI additions
// for later review. Never modify src.json, official.json, or production data.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { hasGamePlaceholder } from './source-alignment.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const dir = process.env.GAME_LOCALE_INPUT || path.join(root, 'node_modules/.tmp/lang');
const read = async name => JSON.parse(await fs.readFile(name, 'utf8'));
const source = await read(path.join(dir, 'src.json'));
const englishGame = await read(path.join(dir, 'game-en.json'));
const englishJinxes = await read(path.join(root, 'src/data/sources/jinxEn.json'));
const languages = ['de', 'es'];
const normalizeId = id => id.replace(/_loric$/i, '').replace(/[^a-z0-9]/gi, '').toLowerCase();
const normalizeText = value => typeof value === 'string' ? value.normalize('NFKC')
  .replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim() : '';
const same = (a, b) => !!normalizeText(a) && normalizeText(a) === normalizeText(b);
const hasEnglishFragments = value => typeof value === 'string' &&
  /\b(?:the|then|each|instead|choose|must|your|player|point|during|needs|night|day|whenever|tonight|tomorrow|nominate|alignment|privately|learn|nod if|do whatever|until dusk)\b/i.test(value);
const usable = (key, value) => typeof value === 'string' && !!value.trim() && source[key] &&
  !same(value, source[key].en) && !/[\u0000-\u001f]|\[object Object\]/.test(value) &&
  !hasGamePlaceholder(value) && !(source[key].group !== 'names' && hasEnglishFragments(value)) &&
  !/\p{Script=Han}|\p{Script=Hangul}|\p{Script=Thai}|\p{Script=Cyrillic}/u.test(value);

const server = await createServer({root, configFile:false, server:{middlewareMode:true, hmr:false, ws:false}, appType:'custom', logLevel:'error'});
try {
  const canonical = await server.ssrLoadModule('/src/data/canonicalCharacters.ts');
  const {toZhCanonicalCharacterId} = await server.ssrLoadModule('/src/data/utils/characterIdMapping.ts');
  const extras = await Promise.all(['custom','fabled','loric'].map(name => server.ssrLoadModule(`/src/data/extras/${name}.ts`)));
  const english = canonical.getCharacterDictionary('en');
  const output = {};
  const allOrigins = {};
  const unsafe = {};
  for (const lang of languages) {
    const localized = canonical.buildLegacyCharacterBaseline(lang);
    const game = await read(path.join(dir, `game-${lang}.json`));
    const jinxSource = await read(path.join(root, `src/data/sources/jinx${lang === 'es' ? 'Es' : 'De'}.json`));
    const extraRecords = lang === 'es' ? Object.fromEntries([
      ...extras[0].getCustomCharacters('es'), ...extras[1].getFabledCharacters('es'), ...extras[2].getLoricCharacters('es'),
    ].map(c => [c.id,c])) : {};
    const translations = {};
    const origins = {};
    const unsafeFields = {};
    const provenance = {existing:0, extra:0, official:0};
    function add(key, value, origin) {
      if (!(key in translations) && usable(key, value)) {
        translations[key] = value;
        origins[key] = origin;
        provenance[origin]++;
      }
    }
    for (const [id, base] of Object.entries(english)) {
      const local = localized[id];
      const extra = extraRecords[id];
      const compact = normalizeId(id);
      const upstream = englishGame.roles?.[compact];
      const target = game.roles?.[compact];
      for (const [field, officialField] of [['name','name'],['ability','ability'],['firstNightReminder','first'],['otherNightReminder','other']]) {
        const key = `role.${id}.${field}`;
        const current = local?.[field];
        const differs = source[key] && (field === 'firstNightReminder' || field === 'otherNightReminder') &&
          same(current, target?.[officialField]) && !same(upstream?.[officialField], source[key]?.en);
        const mixed = field !== 'name' && hasEnglishFragments(current) && !same(current, source[key]?.en);
        if (hasGamePlaceholder(current) || differs || mixed) {
          unsafeFields[key] = {current, reason: hasGamePlaceholder(current) ? 'unresolved game placeholder' : differs ? 'upstream English rule differs' : 'mixed-language or stale English text'};
        } else {
          add(key, current, 'existing');
        }
        add(key, extra?.[field], 'extra');
        if (upstream && target && (field === 'name' || same(upstream[officialField], source[key]?.en))) {
          add(key, target[officialField], 'official');
        }
      }
      for (const field of ['reminders','remindersGlobal']) for (let i = 0; i < (base[field]?.length || 0); i++) {
        const key = `role.${id}.${field}.${i}`;
        const current = local?.[field]?.[i];
        if (hasGamePlaceholder(current) || (hasEnglishFragments(current) && !same(current, source[key]?.en))) {
          unsafeFields[key] = {current, reason:'mixed-language or unresolved reminder'};
        } else {
          add(key, current, 'existing');
        }
        add(key, extra?.[field]?.[i], 'extra');
        const hit = Object.entries(englishGame.reminders).find(([,value]) => same(value, source[key]?.en));
        if (hit) add(key, game.reminders?.[hit[0]], 'official');
      }
    }
    const lookup = new Map();
    for (const row of jinxSource) for (const item of row.jinx) {
      lookup.set(`${toZhCanonicalCharacterId(row.id)}\0${toZhCanonicalCharacterId(item.id)}`, item);
    }
    for (const row of englishJinxes) for (const item of row.jinx) {
      const a = toZhCanonicalCharacterId(row.id), b = toZhCanonicalCharacterId(item.id);
      const existing = lookup.get(`${a}\0${b}`) || lookup.get(`${b}\0${a}`);
      const officialKey = [`${normalizeId(row.id)}-${normalizeId(item.id)}`, `${normalizeId(item.id)}-${normalizeId(row.id)}`]
        .find(key => englishGame.jinxes?.[key]);
      for (const field of ['reason','reasonLegacy']) {
        const key = `jinx.${row.id}.${item.id}.${field}`;
        // Do not mistake a modern translation for a different legacy rule.
        add(key, existing?.[field], 'existing');
        if (officialKey && same(englishGame.jinxes[officialKey], source[key]?.en)) {
          add(key, game.jinxes?.[officialKey], 'official');
        }
      }
    }
    output[lang] = translations;
    allOrigins[lang] = origins;
    unsafe[lang] = unsafeFields;
    console.log(lang, JSON.stringify(provenance), 'total', Object.keys(translations).length, 'unsafe existing fields', Object.keys(unsafeFields).length);
  }
  await fs.writeFile(path.join(dir, 'game-legacy.json'), JSON.stringify(output, null, 2) + '\n', 'utf8');
  await fs.writeFile(path.join(dir, 'game-legacy-origins.json'), JSON.stringify(allOrigins, null, 2) + '\n', 'utf8');
  await fs.writeFile(path.join(dir, 'game-legacy-unsafe.json'), JSON.stringify(unsafe, null, 2) + '\n', 'utf8');
} finally {
  await server.close();
}
