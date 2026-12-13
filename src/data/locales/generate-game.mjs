/**
 * Rebuild the game locale bundles from the task's staged source snapshot.
 * See README.md for inputs, provenance, quality checks and override format.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compactGameId, createOfficialAlignment, hasGamePlaceholder } from './source-alignment.mjs';

const outputDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(outputDir, '../../..');
const stage = process.env.GAME_LOCALE_INPUT || path.join(root, 'node_modules/.tmp/lang');
const languages = ['ja', 'fr', 'ko', 'ru', 'pl', 'th', 'vi'];
const readJson = async filename => JSON.parse(await fs.readFile(filename, 'utf8'));
const stageJson = filename => readJson(path.join(stage, filename));

// The local translator writes these files as it works. Retry short partial writes;
// never replace a bundle with an incomplete or unreadable snapshot.
async function readRolling(filename) {
  for (let attempt = 0; attempt < 10; attempt++) {
    try { return await stageJson(filename); } catch (error) {
      if (error.code === 'ENOENT') return {};
      if (attempt === 9) throw error;
      await new Promise(resolve => setTimeout(resolve, 40));
    }
  }
}

const [source, initial, official, fixes, exceptions, jinxes, gameEn, ...inputs] = await Promise.all([
  stageJson('src.json'), stageJson('initial.json'), stageJson('official.json'),
  readJson(path.join(outputDir, 'game-fixes.json')),
  readJson(path.join(outputDir, 'game-test-exceptions.json')),
  readJson(path.join(root, 'src/data/sources/jinxEn.json')), stageJson('game-en.json'),
  ...languages.map(async lang => ({
    lang,
    serial: await readRolling(`serial/${lang}.json`),
    game: await stageJson(`game-${lang}.json`),
  })),
]);
if (!Array.isArray(initial.chars)) throw new Error('initial.json must contain the English character snapshot');

const officialAlignment = createOfficialAlignment(source, initial, jinxes, gameEn);
const placeholders = s => (s.match(/\{[\w.]+\}/g) || []).sort().join('|');
const groupsToDeduplicate = new Set(['token', 'game', 'jinx']);
const report = {};
const allNames = {};
const bundles = {};
const check = {};

for (const {lang, serial, game} of inputs) {
  const problems = [];
  const missing = [];
  const duplicates = [];
  const translated = {};
  const checked = {};
  const candidates = new Map();
  const perKey = new Map();

  function valid(value, key, origin) {
    if (typeof value !== 'string' || !value.trim()) return false;
    if (hasGamePlaceholder(value)) {
      problems.push({key, origin, reason: 'unresolved game placeholder'});
      return false;
    }
    if (key.endsWith('.ability')) {
      const stars = text => (text.match(/\*/g) || []).length;
      if (stars(value) > stars(source[key].en)) {
        problems.push({key, origin, reason: 'added first-night asterisk'});
        return false;
      }
      const signs = text => {
        const block = text.normalize('NFKC').replace(/【/g, '[').replace(/】/g, ']').match(/\[([^\]]+)\]/)?.[1] || '';
        return (block.match(/[+-]\s*(?:\d+|\?)/g) || []).map(sign => sign.replace(/\s/g, '')).sort().join('|');
      };
      const expected = signs(source[key].en), actual = signs(value);
      const allowed = exceptions.setupRangeExpansion?.[lang]?.[key.split('.')[1]];
      if (expected !== actual && !(allowed?.source === expected && allowed.translation === actual)) {
        problems.push({key, origin, reason: 'changed setup +/- values'});
        return false;
      }
    }
    if (origin === 'machine' && ['game', 'jinx'].includes(source[key].group)) {
      const english = source[key].en;
      const lostStar = english.includes('*') && !value.includes('*');
      const lostSetup = /\[[^\]]+\]/.test(english) && !/(?:\[[^\]]+\]|【[^】]+】)/.test(value);
      const mixedEnglish = /\b(?:the|then|each|instead|choose|must|your|player|whenever|night|day|tonight|tomorrow|yesterday|nominate|alignment|privately|learn)\b/i.test(value) ||
        (lang === 'ru' && /(?:[a-z]{2,}\p{Script=Cyrillic}|\p{Script=Cyrillic}[a-z]{2,})/iu.test(value)) ||
        (lang === 'ja' && /\b(?:then|então)\b/i.test(value));
      if (lostStar || lostSetup || mixedEnglish) {
        problems.push({key, origin, reason: lostStar ? 'missing asterisk' : lostSetup ? 'missing setup brackets' : 'mixed-language rule'});
        return false;
      }
    }
    if (origin === 'official') {
      const result = officialAlignment(key, value);
      if (!result.ok) {
        problems.push({key, origin, reason: result.reason});
        return false;
      }
    }
    if (/[\u0000-\u001f]|\[object Object\]/.test(value) || placeholders(value) !== placeholders(source[key].en)) {
      problems.push({key, origin, reason: 'control character, invalid object, or changed placeholder'});
      return false;
    }
    // Reject obvious foreign-script contamination in machine output, not official
    // material or reviewed overrides. Names and rules may retain Latin names.
    if (origin === 'machine' && ((lang !== 'ja' && /\p{Script=Han}/u.test(value)) ||
        (lang !== 'ko' && /\p{Script=Hangul}/u.test(value)) ||
        (lang !== 'th' && /\p{Script=Thai}/u.test(value)) ||
        (lang !== 'ru' && /\p{Script=Cyrillic}/u.test(value)))) {
      problems.push({key, origin, reason: 'foreign-script contamination'});
      return false;
    }
    return true;
  }

  // Recover an official role name by stable ID even when the role ability has
  // changed, but never reuse an old official rule just because the ID matches.
  const officialNames = {};
  for (const [character] of initial.chars) {
    const id = compactGameId(character.id);
    if (gameEn.roles?.[id] && game.roles?.[id]?.name) {
      officialNames[`role.${character.id}.name`] = game.roles[id].name;
    }
  }

  for (const [key, row] of Object.entries(source)) {
    if (!['names', 'token', 'game', 'jinx'].includes(row.group)) continue;
    const options = [
      ['fix', fixes[lang]?.[key]?.text, 3],
      ['official', (row.group === 'names' ? officialNames[key] : undefined) || official[lang]?.[key], 2],
      ['machine', serial[key]?.final, 1],
    ];
    const found = options.find(([origin, value]) => valid(value, key, origin));
    if (!found) continue;
    const [origin, text, priority] = found;
    const candidate = {key, origin, text, priority};
    perKey.set(key, candidate);
    if (groupsToDeduplicate.has(row.group)) {
      const prev = candidates.get(row.en);
      if (!prev || priority > prev.priority) candidates.set(row.en, candidate);
    }
  }

  function resolve(key) {
    const row = source[key];
    if (!row || !row.en) return undefined;
    const chosen = groupsToDeduplicate.has(row.group) ? candidates.get(row.en) : perKey.get(key);
    const stat = translated[row.group] ??= {official: 0, fix: 0, machine: 0, reused: 0, fallback: 0};
    if (!chosen) {
      stat.fallback++;
      missing.push(key);
      checked[key] = row.en;
      return undefined;
    }
    if (chosen.key !== key) stat.reused++;
    else stat[chosen.origin]++;
    checked[key] = chosen.text;
    return chosen.text;
  }

  const characters = {};
  const names = {};
  for (const [character] of initial.chars) {
    const id = character.id;
    const localized = {};
    for (const field of ['name', 'ability', 'firstNightReminder', 'otherNightReminder']) {
      const value = resolve(`role.${id}.${field}`);
      if (value !== undefined) localized[field] = value;
    }
    names[id] = localized.name || character.name;
    for (const field of ['reminders', 'remindersGlobal']) {
      if (!Array.isArray(character[field])) continue;
      let changed = false;
      const values = character[field].map((value, index) => {
        const local = resolve(`role.${id}.${field}.${index}`);
        if (local !== undefined) changed = true;
        return local ?? value;
      });
      if (changed) localized[field] = values;
    }
    if (Object.keys(localized).length) characters[id] = localized;
  }

  const jinx = {};
  for (const row of jinxes) for (const item of row.jinx) {
    const key = `jinx.${row.id}.${item.id}`;
    const reason = resolve(`${key}.reason`);
    const reasonLegacy = item.reasonLegacy !== undefined ? resolve(`${key}.reasonLegacy`) : undefined;
    if (reason !== undefined || reasonLegacy !== undefined) {
      jinx[row.id] ??= {};
      jinx[row.id][item.id] = {
        ...(reason !== undefined && {reason}),
        ...(reasonLegacy !== undefined && {reasonLegacy}),
      };
    }
  }

  // Include every staged game key, including English fallbacks, for independent
  // review. Some staged fields may not be used by the current runtime snapshot.
  for (const [key, row] of Object.entries(source)) {
    if (['names', 'token', 'game', 'jinx'].includes(row.group) && !(key in checked)) resolve(key);
  }

  const byName = new Map();
  for (const [id, name] of Object.entries(names)) {
    const normalized = name.normalize('NFKC').toLocaleLowerCase();
    byName.set(normalized, [...(byName.get(normalized) || []), id]);
  }
  for (const [name, ids] of byName) if (ids.length > 1) duplicates.push({name, ids});
  allNames[lang] = names;
  bundles[lang] = {characters, jinx};
  check[lang] = checked;
  report[lang] = {translated, missing, rejected: problems, duplicateNames: duplicates};
}

// Write only after all inputs were read and processed successfully.
const writeJson = async (filename, value) => fs.writeFile(filename, JSON.stringify(value) + '\n', 'utf8');
await Promise.all([
  writeJson(path.join(outputDir, 'game-names.json'), allNames),
  ...languages.map(lang => writeJson(path.join(outputDir, `game-${lang}.json`), bundles[lang])),
  fs.writeFile(path.join(stage, 'game-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8'),
  writeJson(path.join(stage, 'game-check.json'), check),
]);
for (const lang of languages) {
  console.log(`${lang}: ${JSON.stringify(report[lang].translated)}; rejected=${report[lang].rejected.length}; duplicate names=${report[lang].duplicateNames.length}`);
}
