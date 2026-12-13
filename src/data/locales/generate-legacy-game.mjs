/** Rebuild the Spanish/German fallback-only game supplement from staged data. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasGamePlaceholder } from './source-alignment.mjs';

const outputDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(outputDir, '../../..');
const stage = process.env.GAME_LOCALE_INPUT || path.join(root, 'node_modules/.tmp/lang');
const read = async name => JSON.parse(await fs.readFile(path.join(stage, name), 'utf8'));
async function optional(name) {
  for (let attempt = 0; attempt < 10; attempt++) {
    try { return await read(name); } catch (error) {
      if (error.code === 'ENOENT') return {};
      if (attempt === 9) throw error;
      await new Promise(resolve => setTimeout(resolve, 40));
    }
  }
}
const [source, staged, unsafe, origins, fixes, exceptions, deSerial, esSerial] = await Promise.all([
  read('src.json'), read('game-legacy.json'), read('game-legacy-unsafe.json'),
  optional('game-legacy-origins.json'),
  fs.readFile(path.join(outputDir, 'game-fixes.json'), 'utf8').then(JSON.parse),
  fs.readFile(path.join(outputDir, 'game-test-exceptions.json'), 'utf8').then(JSON.parse),
  optional('serial/de.json'), optional('serial/es.json'),
]);
const placeholders = text => (text.match(/\{[\w.]+\}/g) || []).sort().join('|');
const isGame = group => ['names', 'token', 'game', 'jinx'].includes(group);
const valid = (value, english, allowSame) => typeof value === 'string' && !!value.trim() && (allowSame || value.trim() !== english.trim()) &&
  !/[\u0000-\u001f]|\[object Object\]|\p{Script=Han}|\p{Script=Hangul}|\p{Script=Thai}|\p{Script=Cyrillic}/u.test(value) &&
  !hasGamePlaceholder(value) && placeholders(value) === placeholders(english);
const output = {};
const report = {};
const review = {};
for (const [lang, serial] of [['de', deSerial], ['es', esSerial]]) {
  const perKey = new Map(), byEnglish = new Map(), rejected = [], missing = [];
  for (const [key, row] of Object.entries(source)) {
    if (!isGame(row.group) || !row.en) continue;
    const options = [['fix', fixes[lang]?.[key]?.text, 3], ['staged', staged[lang]?.[key], 2], ['machine', serial[key]?.final, 1]];
    let selected;
    for (const [origin, text, priority] of options) {
      if (text === undefined) continue;
      if (typeof text !== 'string') { rejected.push({key, origin}); continue; }
      const mixed = row.group !== 'names' && /\b(?:the|then|each|instead|choose|must|your|player|point|during|needs|night|day|whenever|tonight|tomorrow|nominate|alignment|privately|learn|nod if|do whatever|until dusk)\b/i.test(text);
      const lostStar = ['game', 'jinx'].includes(row.group) && row.en.includes('*') && !text.includes('*');
      const lostSetup = ['game', 'jinx'].includes(row.group) && /\[[^\]]+\]/.test(row.en) && !/\[[^\]]+\]/.test(text);
      const allowSame = row.group === 'names' ||
        (row.group === 'token' && exceptions.legacyUnchangedTokens[lang].includes(row.en)) ||
        (exceptions.numericSourceText.keys.includes(key) && row.en === exceptions.numericSourceText.value);
      if (!valid(text, row.en, allowSame) || mixed || lostStar || lostSetup) { rejected.push({key, origin}); continue; }
      selected = {key, text, priority, origin};
      break;
    }
    if (!selected) continue;
    perKey.set(key, selected);
    if (row.group !== 'names' && (!byEnglish.has(row.en) || selected.priority > byEnglish.get(row.en).priority)) {
      byEnglish.set(row.en, selected);
    }
  }
  const values = {};
  const changed = {};
  for (const [key, row] of Object.entries(source)) {
    if (!isGame(row.group) || !row.en) continue;
    const selected = row.group === 'names' ? perKey.get(key) : byEnglish.get(row.en);
    if (selected) {
      values[key] = selected.text;
      if (selected.key !== key || selected.origin !== 'staged' || origins[lang]?.[key] !== 'existing' || unsafe[lang]?.[key]) {
        changed[key] = selected.text;
      }
    }
    else missing.push(key);
  }
  const unsafeValues = Object.fromEntries(Object.entries(unsafe[lang] || {}).map(([key, item]) => [key, item.current]));
  for (const [key, item] of Object.entries(fixes[lang] || {})) {
    // Explicitly reviewed corrections can replace only the exact old value.
    if (typeof item.forceIf === 'string') unsafeValues[key] = item.forceIf;
  }
  output[lang] = {values, unsafe: unsafeValues};
  review[lang] = changed;
  report[lang] = {translated: Object.keys(values).length, missing, rejected, unsafe: Object.keys(unsafeValues)};
  console.log(`${lang}: ${Object.keys(values).length} candidate fields, ${missing.length} fallbacks, ${Object.keys(unsafeValues).length} unsafe existing fields`);
}
await fs.writeFile(path.join(outputDir, 'game-legacy.json'), JSON.stringify(output) + '\n', 'utf8');
await fs.writeFile(path.join(stage, 'game-legacy-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
await fs.writeFile(path.join(stage, 'game-legacy-check.json'), JSON.stringify(review, null, 2) + '\n', 'utf8');
