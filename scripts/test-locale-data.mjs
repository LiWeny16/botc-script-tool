/**
 * Offline, no-model game data validation. Run after regenerating locale bundles:
 *   node scripts/test-locale-data.mjs
 * Use --allow-english-fallback while translations are still being prepared.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exceptions = JSON.parse(await fs.readFile(path.join(root, 'src/data/locales/game-test-exceptions.json'), 'utf8'));
const allowFallback = process.argv.includes('--allow-english-fallback');
const additional = ['ja','fr','ko','ru','pl','th','vi'];
const legacyLanguages = ['de','es'];
const allLanguages = [...additional, ...legacyLanguages];
const languageArgument = process.argv.find(arg => arg.startsWith('--languages='));
const languages = languageArgument ? languageArgument.slice('--languages='.length).split(',').filter(Boolean) : allLanguages;
if (!languages.length || languages.some(language => !allLanguages.includes(language))) {
  throw new Error('Use --languages=ja,fr,ko,ru,pl,th,vi,de,es with supported language codes.');
}
const failures = [];
const fallback = Object.fromEntries(languages.map(language => [language, []]));
const fileJson = async file => JSON.parse(await fs.readFile(path.join(root, file), 'utf8'));
const [englishJinxes, germanJinxes, spanishJinxes, reviewedGameFixes] = await Promise.all([
  fileJson('src/data/sources/jinxEn.json'), fileJson('src/data/sources/jinxDe.json'), fileJson('src/data/sources/jinxEs.json'),
  fileJson('src/data/locales/game-fixes.json'),
]);
const normalize = value => typeof value === 'string' ? value.normalize('NFKC').replace(/\s+/g, ' ').trim() : '';
const same = (a, b) => !!normalize(a) && normalize(a) === normalize(b);
const variableTags = value => (value.match(/\{[\w.]+\}/g) || []).sort().join('|');
const starCount = value => (value.match(/\*/g) || []).length;
const setupBrackets = value => /\[[^\]]+\]|【[^】]+】|［[^］]+］/.test(value);
const wrongScript = (language, text, english) =>
  (language !== 'ja' && /\p{Script=Han}/u.test(text) && !/\p{Script=Han}/u.test(english)) ||
  (language !== 'ko' && /\p{Script=Hangul}/u.test(text)) ||
  (language !== 'ru' && /\p{Script=Cyrillic}/u.test(text)) ||
  (language !== 'th' && /\p{Script=Thai}/u.test(text));
const mixedEnglish = (value, language) => /\b(?:the|then|each|instead|choose|must|your|player|whenever|night|day|tonight|tomorrow|yesterday|nominate|alignment|privately|learn)\b/i.test(value) ||
  (language === 'ru' && /(?:[a-z]{2,}\p{Script=Cyrillic}|\p{Script=Cyrillic}[a-z]{2,})/iu.test(value));
function fail(language, key, message) { failures.push(`${language} ${key}: ${message}`); }
function textCheck(language, key, english, value, {ability = false, name = false, token = false} = {}) {
  if (typeof value !== 'string' || (!value.trim() && normalize(english))) {
    fail(language, key, 'missing text');
    return;
  }
  if (/:[a-z][a-z0-9_-]*:/i.test(value)) fail(language, key, 'unresolved game placeholder');
  if (wrongScript(language, value, english)) fail(language, key, 'unexpected writing system');
  if (variableTags(value) !== variableTags(english)) fail(language, key, 'changed {variable} placeholders');
  const numericLiteral = exceptions.numericSourceText.keys.includes(key) && english === exceptions.numericSourceText.value && value === english;
  if (!name && !token && same(value, english) && !numericLiteral) fallback[language].push(key);
  if (token && normalize(value).toLocaleLowerCase() === normalize(english).toLocaleLowerCase() && normalize(english)) {
    const allowed = /^\d+$|^[?X]$/i.test(english) ||
      exceptions.legacyUnchangedTokens?.[language]?.includes(english) ||
      exceptions.additionalUnchangedTokens?.[language]?.includes(english);
    if (!allowed) fail(language, key, 'untranslated reminder token');
  }
  if (!name && !same(value, english) && mixedEnglish(value, language)) fail(language, key, 'mixed English text');
  if (ability && starCount(value) < starCount(english)) {
    const id = key.split('.')[1];
    const exception = language === 'ja' && exceptions.japaneseAsterisk.ids.includes(id) && value.includes('初日以外');
    if (!exception) fail(language, key, 'missing first-night asterisk');
  }
  if (ability && starCount(value) > starCount(english)) fail(language, key, 'added first-night asterisk');
  if (ability && setupBrackets(english) && !setupBrackets(value)) fail(language, key, 'missing setup brackets');
  if (ability && setupBrackets(english) && setupBrackets(value)) {
    const bracket = s => s.normalize('NFKC').replace(/【/g, '[').replace(/】/g, ']').match(/\[([^\]]+)\]/)?.[1] || '';
    const signs = s => (bracket(s).match(/[+-]\s*(?:\d+|\?)/g) || []).map(v => v.replace(/\s/g, '')).sort().join('|');
    const id = key.split('.')[1], exception = exceptions.setupRangeExpansion?.[language]?.[id];
    if (signs(english) !== signs(value) && !(exception?.source === signs(english) && exception.translation === signs(value))) {
      fail(language, key, 'changed setup +/- values');
    }
  }
}

const server = await createServer({root, configFile:false, server:{middlewareMode:true, hmr:false, ws:false}, appType:'custom', logLevel:'error'});
try {
  const characters = await server.ssrLoadModule('/src/data/canonicalCharacters.ts');
  const locale = await server.ssrLoadModule('/src/data/gameLocale.ts');
  const jinx = await server.ssrLoadModule('/src/data/jinx.ts');
  const {toZhCanonicalCharacterId: normalizedId} = await server.ssrLoadModule('/src/data/utils/characterIdMapping.ts');
  const en = characters.getCharacterDictionary('en');
  const ids = Object.keys(en);
  const indexBefore = characters.getAllCharacterDictionaries();
  assert.equal(indexBefore.length, 11, 'all languages are searchable before loading');
  for (const language of additional.filter(code => languages.includes(code))) {
    const dict = indexBefore.find(([code]) => code === language)?.[1];
    assert.ok(dict && ids.every(id => dict[id]?.name), `${language} names should be available before preload`);
  }
  const before = characters.getCharacterDictionary('ja');
  const pendingA = locale.preloadGameLocale('ja'), pendingB = locale.preloadGameLocale('ja');
  assert.equal(pendingA, pendingB, 'concurrent locale requests should share a promise');
  await Promise.all([pendingA, pendingB, ...languages.map(locale.preloadGameLocale)]);
  assert.notEqual(characters.getCharacterDictionary('ja'), before, 'preloading should replace a name-only dictionary');

  const localizedFields = new Set(['name','ability','firstNightReminder','otherNightReminder','reminders','remindersGlobal']);
  const identityFields = character => Object.fromEntries(Object.entries(character).filter(([key]) => !localizedFields.has(key)));
  const approvedCollisions = new Set(exceptions.sharedEnglishNames.map(entry => [...entry.ids].sort().join('\0')));
  for (const language of languages) {
    const dict = characters.getCharacterDictionary(language);
    const gamePack = additional.includes(language) ? locale.getGameLocale(language) : undefined;
    const legacyValues = legacyLanguages.includes(language) ? locale.getLegacyGameSupplement(language).values : undefined;
    const byEnglish = new Map();
    const checkReuse = (key, english, value) => {
      if (!english || typeof value !== 'string') return;
      const previous = byEnglish.get(english);
      if (previous && previous.value !== value) fail(language, key, `same English text differs from ${previous.key}`);
      else if (!previous) byEnglish.set(english, {key, value});
    };
    if (JSON.stringify(Object.keys(dict).sort()) !== JSON.stringify([...ids].sort())) fail(language, 'roles', 'role ID set differs from English');
    const byName = new Map();
    for (const [id, english] of Object.entries(en)) {
      const character = dict[id];
      if (!character) continue;
      try { assert.deepEqual(identityFields(character), identityFields(english)); }
      catch { fail(language, `role.${id}`, 'non-text structure differs from English'); }
      for (const field of ['name','ability','firstNightReminder','otherNightReminder']) {
        if (english[field]) textCheck(language, `role.${id}.${field}`, english[field], character[field], {name:field === 'name', ability:field === 'ability'});
        else if (typeof character[field] === 'string' && /:[a-z][a-z0-9_-]*:/i.test(character[field])) fail(language, `role.${id}.${field}`, 'unresolved game placeholder');
        if (field !== 'name') checkReuse(`role.${id}.${field}`, english[field],
          gamePack?.characters[id]?.[field] ?? legacyValues?.[`role.${id}.${field}`]);
      }
      for (const field of ['reminders','remindersGlobal']) {
        const reference = english[field] || [];
        const values = character[field] || [];
        if (values.length < reference.length || (additional.includes(language) && values.length !== reference.length)) {
          fail(language, `role.${id}.${field}`, `expected ${reference.length} reminders, found ${values.length}`);
        }
        reference.forEach((value, index) => {
          const key = `role.${id}.${field}.${index}`;
          textCheck(language, key, value, values[index], {token:true});
          checkReuse(key, value, gamePack?.characters[id]?.[field]?.[index] ?? legacyValues?.[key]);
        });
      }
      const name = normalize(character.name).toLocaleLowerCase();
      if (name) byName.set(name, [...(byName.get(name) || []), id]);
    }
    for (const [name, colliding] of byName) {
      if (colliding.length < 2) continue;
      const idsKey = [...colliding].sort().join('\0');
      const baselineNames = new Set(colliding.map(id => normalize(en[id].name).toLocaleLowerCase()));
      if (!approvedCollisions.has(idsKey) || baselineNames.size !== 1) {
        fail(language, 'names', `ambiguous ${JSON.stringify(name)} for ${colliding.join(', ')}`);
      }
    }

    const modern = jinx.getJinxDictionary(language), old = jinx.getJinxLegacyDictionary(language);
    for (const row of englishJinxes) for (const item of row.jinx) {
      const a = normalizedId(row.id), b = normalizedId(item.id);
      const lookup = dictionary => dictionary[a]?.[b] ?? dictionary[b]?.[a];
      textCheck(language, `jinx.${row.id}.${item.id}.reason`, item.reason, lookup(modern));
      textCheck(language, `jinx.${row.id}.${item.id}.reasonLegacy`, item.reasonLegacy ?? item.reason, lookup(old));
      for (const field of ['reason', 'reasonLegacy']) {
        if (item[field] === undefined) continue;
        const key = `jinx.${row.id}.${item.id}.${field}`;
        checkReuse(key, item[field], gamePack?.jinx[row.id]?.[item.id]?.[field] ?? legacyValues?.[key]);
      }
    }
  }

  // Existing non-English Spanish/German text is authoritative except fields
  // explicitly recorded as unsafe; supplements may only fill those fallbacks.
  for (const language of legacyLanguages.filter(code => languages.includes(code))) {
    const baseline = characters.buildLegacyCharacterBaseline(language);
    const dict = characters.getCharacterDictionary(language);
    const {unsafe, values: supplementValues} = locale.getLegacyGameSupplement(language);
    for (const [id, original] of Object.entries(baseline)) {
      if (!en[id] || !dict[id]) continue;
      for (const field of ['name','ability','firstNightReminder','otherNightReminder']) {
        const key = `role.${id}.${field}`;
        const value = original[field];
        if (value && !same(value, en[id][field]) && unsafe[key] !== value && !/:[a-z][a-z0-9_-]*:/i.test(value) && dict[id][field] !== value) {
          fail(language, key, 'changed an existing non-English translation');
        }
      }
      for (const field of ['reminders','remindersGlobal']) for (let i = 0; i < (original[field]?.length || 0); i++) {
        const value = original[field][i], base = en[id][field]?.[i];
        const key = `role.${id}.${field}.${i}`;
        const sameIgnoringCase = normalize(value).toLocaleLowerCase() === normalize(base).toLocaleLowerCase();
        if (value && !sameIgnoringCase && unsafe[key] !== value && dict[id][field]?.[i] !== value) fail(language, key, 'changed an existing non-English reminder');
      }
    }
    const existing = language === 'de' ? germanJinxes : spanishJinxes;
    const modern = jinx.getJinxDictionary(language), old = jinx.getJinxLegacyDictionary(language);
    for (const row of existing) for (const item of row.jinx) {
      const a = normalizedId(row.id), b = normalizedId(item.id);
      const englishRow = englishJinxes.find(r => normalizedId(r.id) === a);
      const ref = englishRow?.jinx.find(i => normalizedId(i.id) === b);
      if (!ref) continue;
      // The source files can spell the same stable ID differently (e.g.
      // snakecharmer versus snake_charmer); fixes use the English source key.
      const explicitlyReviewed = (field, original, result) => {
        const key = `jinx.${englishRow.id}.${ref.id}.${field}`;
        const fix = reviewedGameFixes[language]?.[key];
        return typeof fix?.forceIf === 'string' && fix.forceIf === original &&
          unsafe[key] === original && typeof fix.text === 'string' && !!fix.text.trim() &&
          supplementValues[key] === fix.text && result === fix.text;
      };
      if (item.reason && !same(item.reason, ref.reason) && modern[a]?.[b] !== item.reason &&
          !explicitlyReviewed('reason', item.reason, modern[a]?.[b])) {
        fail(language, `jinx.${row.id}.${item.id}.reason`, 'changed an existing non-English jinx');
      }
      if (item.reasonLegacy && !same(item.reasonLegacy, ref.reasonLegacy ?? ref.reason) && old[a]?.[b] !== item.reasonLegacy &&
          !explicitlyReviewed('reasonLegacy', item.reasonLegacy, old[a]?.[b])) {
        fail(language, `jinx.${row.id}.${item.id}.reasonLegacy`, 'changed an existing non-English legacy jinx');
      }
    }
  }
} finally {
  await server.close();
}

for (const language of languages) {
  const count = fallback[language].length;
  console.log(`${language}: ${count} untranslated rule fields${count ? ` (examples: ${fallback[language].slice(0, 4).join(', ')})` : ''}`);
  if (count && !allowFallback) fail(language, 'fallback', `${count} rule fields still use English`);
}
if (failures.length) {
  console.error(`Locale data validation failed (${failures.length} issues):\n${failures.slice(0, 100).join('\n')}`);
  if (failures.length > 100) console.error(`... and ${failures.length - 100} more`);
  process.exitCode = 1;
} else {
  console.log('Locale data validation passed.');
}
