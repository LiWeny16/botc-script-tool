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
import { hash, read, makeLookup } from '../localization/source.mjs';
import { gameIssue } from '../localization/semantics.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exceptions = JSON.parse(await fs.readFile(path.join(root, 'src/data/locales/game-test-exceptions.json'), 'utf8'));
const allowFallback = process.argv.includes('--allow-english-fallback');
const allLanguages = ['de','es','ja','fr','ko','ru','pl','th','vi'];
const languageArgument = process.argv.find(arg => arg.startsWith('--languages='));
const languages = languageArgument ? languageArgument.slice('--languages='.length).split(',').filter(Boolean) : allLanguages;
if (!languages.length || languages.some(language => !allLanguages.includes(language))) {
  throw new Error('Use --languages=ja,fr,ko,ru,pl,th,vi,de,es with supported language codes.');
}
const failures = [];
const fallback = Object.fromEntries(languages.map(language => [language, []]));
const fileJson = async file => JSON.parse(await fs.readFile(path.join(root, file), 'utf8'));
const englishJinxes = await fileJson('src/data/sources/jinxEn.json');
const { base: baseline, aliases } = read('localization/sources.lock.json');
const lookupSource = makeLookup(read('localization/upstream/en.json'), aliases);
const normalize = value => typeof value === 'string' ? value.normalize('NFKC').replace(/\s+/g, ' ').trim() : '';
const same = (a, b) => !!normalize(a) && normalize(a) === normalize(b);
const variableTags = value => (value.match(/\{[\w.]+\}/g) || []).sort().join('|');
const starCount = value => (value.match(/\*/g) || []).length;
const setupBrackets = value => /\[[^\]]+\]|【[^】]+】|［[^］]+］/.test(value);
const wrongScript = (language, text, english) =>
  (language !== 'ja' && /[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)) ||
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
  const issue = gameIssue(language, key, english, value);
  if (issue) fail(language, key, issue);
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
  const cn = characters.getCharacterDictionary('cn');
  const { translations } = await server.ssrLoadModule('/src/utils/i18n/index.ts');
  const { ADDITIONAL_LANGUAGES } = await server.ssrLoadModule('/src/utils/languages.ts');
  assert.deepEqual([...ADDITIONAL_LANGUAGES].sort(), [...allLanguages].sort());
  assert.deepEqual({
    cn: hash(cn), en: hash(en), cnUi: hash(translations.cn), enUi: hash(translations.en),
    cnJinx: hash(read('src/data/sources/jinxZh.json')), enJinx: hash(englishJinxes)
  }, baseline, 'Unexpected changes in the independent Chinese or English sources');
  const ids = Object.keys(en);
  const indexBefore = characters.getAllCharacterDictionaries();
  assert.equal(characters.resolveCharacterName('Bootlegger', en), null);
  assert.equal(characters.resolveCharacterName('小恶魔', en), 'imp');
  assert.ok(locale.localizedSearchNames('imp').includes('Teufel'));
  assert.equal(indexBefore.length, 11, 'all languages are searchable before loading');
  for (const language of allLanguages.filter(code => languages.includes(code))) {
    const dict = indexBefore.find(([code]) => code === language)?.[1];
    assert.ok(dict && ids.every(id => dict[id]?.name), `${language} names should be available before preload`);
  }
  const before = characters.getCharacterDictionary('ja');
  const pendingA = locale.preloadGameLocale('ja'), pendingB = locale.preloadGameLocale('ja');
  assert.equal(pendingA, pendingB, 'concurrent locale requests should share a promise');
  await Promise.all([pendingA, pendingB, ...languages.map(locale.preloadGameLocale)]);
  assert.notEqual(characters.getCharacterDictionary('ja'), before, 'preloading should replace a name-only dictionary');

  // Match by ID: an unrelated custom role has the same Chinese name as the Diviner.
  assert.match(cn.yinyangshi.ability, /首个夜晚.*两个善良角色.*两个邪恶角色/);
  assert.match(cn.cacklejack.ability, /^每个白天.*当晚/);
  assert.match(cn.yishi.ability, /得知过是和否/);
  assert.match(cn.gudiao.ability, /存活的镇民.*每局游戏限一次/);
  assert.match(jinx.getJinx('riot', 'banshee', 'cn'), /存活的善良玩家/);
  const huadengPairs = [
    ['xizi','marionette'], ['professor','limao'], ['banshee','limao'], ['limao','boffin'],
    ['poppygrower','zhen'], ['banxian','zhen'], ['plaguedoctor','ganshiren'], ['yangguren','plaguedoctor'],
    ['mengpo','poppygrower'], ['mengpo','scarletwoman'], ['alchemist','gudiao'], ['gudiao','magician'],
    ['gudiao','ogre'], ['plaguedoctor','gudiao'], ['xizi','gudiao'], ['dianyuzhang','summoner'], ['wraith','guhuoniao'],
  ];
  for (const lang of ['cn', 'en', ...languages]) {
    const dict = characters.getCharacterDictionary(lang);
    for (const id of ['xizi_new', 'shelingchengzhi', 'qutler', 'diaomin']) {
      assert.ok(dict[id]?.ability && dict[id].image, lang + ' missing role ' + id);
      assert.equal(characters.resolveCharacterName(dict[id].name, dict), id);
    }
    assert.notEqual(dict.xizi.ability, dict.xizi_new.ability);
    assert.equal(dict.qutler.ability, dict.butler.ability);
    assert.equal(dict.yishi.reminders.length, 4);
    for (const [a, b] of huadengPairs) {
      const text = jinx.getJinx(a, b, lang);
      assert.ok(text, lang + ' missing ' + a + '/' + b);
      assert.equal(text, jinx.getJinx(b, a, lang));
    }
    for (const id of ['king','damsel','lunatic','snitch','boffin','shusheng']) {
      assert.ok(jinx.hasJinx('xizi_new', id, lang));
      assert.ok(!jinx.hasJinx('xizi', id, lang), lang + ' revised Actor rule on original Actor');
    }
    assert.notEqual(jinx.getJinx('riot', 'xuncha', lang), jinx.getJinx('riot', 'xuncha', lang, { riot: 'legacy' }));
    for (const field of ['firstNightReminder', 'otherNightReminder']) {
      for (const id of ['qutler', 'gudiao']) {
        assert.ok(dict[id][field].includes(dict[id].reminders[0]), lang + ' inconsistent token for ' + id + '.' + field);
      }
    }
  }

  const localizedFields = new Set(['name','ability','firstNightReminder','otherNightReminder','reminders','remindersGlobal']);
  const identityFields = character => Object.fromEntries(Object.entries(character).filter(([key]) => !localizedFields.has(key)));
  const approvedCollisions = new Set(exceptions.sharedEnglishNames.map(entry => [...entry.ids].sort().join('\0')));
  for (const language of languages) {
    const dict = characters.getCharacterDictionary(language);
    const gamePack = locale.getGameLocale(language);
    assert.ok(gamePack);
    const names = locale.getGameNames(language);
    for (const role of [dict.daoke, dict.fengshuishi]) {
      for (const hint of [role.firstNightReminder, role.otherNightReminder].filter(Boolean)) {
        assert.ok(hint.includes(role.reminders[0]), language + ' mismatched token in ' + role.name);
      }
    }
    assert.notEqual(dict.a4137ca2.reminders[0], dict['54250797'].reminders[0],
      language + ' gaining an ability must not use the information token');
    // The original Chinese tokens both claim to be Nailong, with emphasis on the second.
    // The independent English pack uses a negation for the second token.
    const claims = dict.nailong.reminders;
    assert.equal(new Set(claims).size, 2, language + ' should distinguish the two Nailong claims');
    assert.ok(claims.every(text => text.includes(names.nailong)), language + ' stale Nailong name');
    assert.doesNotMatch(claims[1], /\b(?:nicht|no|pas|nie|không)\b|じゃない|ではない|아니|ไม่ใช่|не /iu);
    // The Chinese original and the Traveller have distinct IDs, even when an
    // English reminder uses the same word for the two characters.
    const pauper = dict.jiaohuazi;
    for (const text of [pauper.firstNightReminder, pauper.otherNightReminder, pauper.reminders[1]]) {
      assert.ok(!text.includes(names.beggar), language + ' confused jiaohuazi with beggar');
    }
    const tpi = read('localization/upstream/' + language + '.json');
    const fixes = read('src/data/locales/game-fixes.json')[language];
    if (JSON.stringify(Object.keys(dict).sort()) !== JSON.stringify([...ids].sort())) fail(language, 'roles', 'role ID set differs from English');
    // Verify consistency on the actual output, never on an unused fallback table.
    const shared = new Map();
    function checkShared(key, source, translated) {
      if (!source) return;
      const other = shared.get(source);
      if (other && other.translated !== translated) fail(language, key, 'shared translation differs from ' + other.key);
      else shared.set(source, { key, translated });
    }
    const byName = new Map();
    for (const [id, english] of Object.entries(en)) {
      const character = dict[id];
      if (!character) continue;
      assert.equal(names[id], character.name, language + ' name index: ' + id);
      const key = 'role.' + id + '.name';
      const upstream = lookupSource(key, english.name, tpi);
      if (upstream && character.name !== upstream) {
        assert.equal(fixes[key]?.text, character.name, language + ' needs a documented name exception: ' + id);
      }
      try { assert.deepEqual(identityFields(character), identityFields(english)); }
      catch { fail(language, `role.${id}`, 'non-text structure differs from English'); }
      for (const field of ['name','ability','firstNightReminder','otherNightReminder']) {
        if (field !== 'name') checkShared('role.' + id + '.' + field, english[field], character[field]);
        if (english[field]) textCheck(language, `role.${id}.${field}`, english[field], character[field], {name:field === 'name', ability:field === 'ability'});
        else if (typeof character[field] === 'string' && /:[a-z][a-z0-9_-]*:/i.test(character[field])) fail(language, `role.${id}.${field}`, 'unresolved game placeholder');
      }
      for (const field of ['reminders','remindersGlobal']) {
        const reference = english[field] || [];
        const values = character[field] || [];
        if (values.length !== reference.length) {
          fail(language, `role.${id}.${field}`, `expected ${reference.length} reminders, found ${values.length}`);
        }
        reference.forEach((value, index) => {
          const key = `role.${id}.${field}.${index}`;
          // The Robot Sentry learns an ability. Other "Learned" tokens record information.
          const meaning = id === 'a4137ca2' && value === 'Learned' ? 'Learned (ability)' : value;
          checkShared(key, meaning, values[index]);
          textCheck(language, key, value, values[index], {token:true});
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
    for (const id of ['leviathan', 'riot']) {
      assert.ok(jinx.getJinx(id, 'dagengren', language), language + ' missing Firewatcher interaction');
      assert.equal(jinx.getJinx(id, 'dagengren', language), jinx.getJinx('dayangren', id, language));
    }
    for (const row of englishJinxes) for (const item of row.jinx) {
      const a = normalizedId(row.id), b = normalizedId(item.id);
      const lookup = dictionary => dictionary[a]?.[b] ?? dictionary[b]?.[a];
      textCheck(language, `jinx.${row.id}.${item.id}.reason`, item.reason, lookup(modern));
      textCheck(language, `jinx.${row.id}.${item.id}.reasonLegacy`, item.reasonLegacy ?? item.reason, lookup(old));
      checkShared('jinx.' + row.id + '.' + item.id + '.reason', item.reason, lookup(modern));
      checkShared('jinx.' + row.id + '.' + item.id + '.reasonLegacy', item.reasonLegacy, lookup(old));
      if (item.reasonLegacy && !same(item.reasonLegacy, item.reason) && same(lookup(old), lookup(modern))) {
        fail(language, 'jinx.' + row.id + '.' + item.id, 'distinct versions collapsed');
      }
      assert.equal(jinx.getJinx(a, b, language), jinx.getJinx(b, a, language));
      assert.equal(jinx.getJinx(a, b, language, { [a]: 'legacy' }), lookup(old));
    }
  }

  const catalog = read('public/scripts/json/manifest.json');
  for (const language of languages) {
    const names = locale.getGameNames(language);
    for (const [id, entry] of Object.entries(catalog.roleNames)) {
      if (entry[language]) assert.equal(entry[language], names[id], 'Stale catalog name: ' + language + ' ' + id);
    }
  }
  if (languages.includes('de')) {
    assert.match(jinx.getJinx('taowu', 'barber', 'de'), /Fähigkeitsverlust/);
    assert.match(jinx.getJinx('taowu', 'engineer', 'de'), /anderen Dämon/);
    assert.match(jinx.getJinx('barber', 'taowu', 'de', { taowu: 'legacy' }), /sterben/);
    const de = characters.getCharacterDictionary('de');
    assert.match(de.empath.ability, /erfährst du/i);
    for (const hint of [de.empath.firstNightReminder, de.empath.otherNightReminder]) {
      assert.match(hint, /lebend\w* Nachbarn/);
    }
    assert.equal(de.innkeeper.reminders[1], 'Betrunken');
    assert.match(de.monk.otherNightReminder, /nicht (?:auf )?sich selbst/);
  }
  if (languages.includes('es')) {
    assert.doesNotMatch(characters.getCharacterDictionary('es').towncrier.ability, /sido nominado/);
    assert.match(characters.getCharacterDictionary('es').bonecollector.ability, /noche\*/);
    assert.match(jinx.getJinx('zealot', 'legion', 'es'), /malvado/);
  }
  if (languages.includes('ja')) assert.match(characters.getCharacterDictionary('ja').cannibal.ability, /毒状態/);
  if (languages.includes('fr')) {
    assert.match(characters.getCharacterDictionary('fr').boomdandy.ability, /10 à 1/);
    assert.match(jinx.getJinx('boffin', 'wudaozhe', 'fr'), /Éclairé/);
  }
  if (languages.includes('th')) assert.match(characters.getCharacterDictionary('th').hermit.ability, /-1/);
  if (languages.includes('vi')) {
    assert.match(characters.getCharacterDictionary('vi').minstrel.ability, /người chơi khác/);
    const riot = jinx.getJinx('riot', 'atheist', 'vi');
    assert.match(riot, /bị đề cử/);
    assert.match(riot, /Người kể chuyện lại đề cử/);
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
