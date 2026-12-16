// Deterministic offline compiler. Run from the repository root, optionally with --check.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { extract, fields, tokens, hash, read, makeLookup } from '../../../localization/source.mjs';

const lock = read('localization/sources.lock.json');
const { rows, chars, pairs, languages } = await extract();
const assisted = read('localization/assisted.json');
const edits = read('src/data/locales/game-fixes.json');
const check = process.argv.includes('--check');
const report = process.argv.includes('--report');
const output = new Map();
const names = {}, provenance = {};
function upstream(language) {
  const data = read('localization/upstream/' + language + '.json');
  assert.equal(hash(data), lock.upstream[language], 'Changed upstream snapshot: ' + language);
  return data;
}
const lookup = makeLookup(upstream('en'), lock.aliases);
const stale = [...new Set([...Object.keys(lock.sourceFields), ...Object.keys(rows)])]
  .filter(key => !rows[key] || lock.sourceFields[key] !== hash(rows[key]).slice(0, 24));
if (stale.length) throw Error('Review changed base text before regenerating: ' + stale.join(', '));

for (const language of languages) {
  const game = upstream(language);
  const local = read('localization/project/' + language + '.json');
  const fixes = edits[language];
  const machineReviewed = new Set(assisted[language]);
  for (const key of machineReviewed) assert.ok(rows[key], 'Unknown assisted field ' + key);
  const stats = { tpi: 0, project: 0, correction: 0 };
  const data = {};
  if (report) provenance[language] = {};
  for (const key of [...Object.keys(local), ...Object.keys(fixes)]) {
    assert.ok(rows[key], 'No source for ' + language + ' ' + key);
    assert.ok(!(key in local && key in fixes), 'Duplicate project text for ' + language + ' ' + key);
  }
  for (const [key, row] of Object.entries(rows)) {
    const correction = fixes[key];
    if (correction) assert.ok(correction.note?.trim(), 'Missing review note for ' + key);
    const origin = correction ? 'correction' : key in local ? 'project' : 'tpi';
    const text = correction ? correction.text : key in local ? local[key] : lookup(key, row.en, game);
    if (typeof text !== 'string' || !text.trim() || /:[a-z][a-z0-9_-]*:|\uFFFD/i.test(text)) {
      throw Error('Missing or invalid ' + origin + ' text: ' + language + ' ' + key);
    }
    data[key] = text;
    stats[origin]++;
    const assistedField = machineReviewed.has(key) || !!correction?.reviewer || !!correction?.reviewRound;
    if (report) provenance[language][key] = {
      origin, sourceHash: lock.sourceFields[key], translationHash: hash(text),
      revision: origin === 'tpi' ? lock.commit : undefined,
      assisted: assistedField || undefined,
      sourceLanguage: correction?.sourceLanguage,
      translator: correction?.translator,
      reviewer: correction?.reviewer,
      reviewRound: correction?.reviewRound,
      note: correction?.note,
      review: assistedField ? 'AI-assisted, pending native review'
        : origin === 'project' ? 'retained, pending language review'
        : origin === 'tpi' ? 'source aligned' : 'project correction',
    };
  }

  const characters = {}, jinx = {};
  names[language] = {};
  for (const [id, role] of Object.entries(chars)) {
    const prefix = 'role.' + id + '.';
    const item = {};
    for (const f of fields) if (role[f]) item[f] = data[prefix + f];
    for (const f of tokens) {
      if (role[f]?.length) item[f] = role[f].map((v, n) => data[prefix + f + '.' + n] ?? v);
    }
    characters[id] = item;
    names[language][id] = item.name;
  }
  for (const row of pairs) for (const item of row.jinx) {
    const key = 'jinx.' + row.id + '.' + item.id;
    const pair = { reason: data[key + '.reason'] };
    if (item.reasonLegacy !== undefined) pair.reasonLegacy = data[key + '.reasonLegacy'];
    (jinx[row.id] ??= {})[item.id] = pair;
  }
  output.set(language, { characters, jinx });
  console.log(language, stats);
}
output.set('names', names);
for (const [key, pack] of output) {
  const file = 'src/data/locales/game-' + key + '.json';
  const body = JSON.stringify(pack) + '\n';
  if (check) {
    if (fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n') !== body) throw Error('Outdated ' + file);
  } else fs.writeFileSync(file, body);
}
if (report) {
  fs.mkdirSync('node_modules/.tmp', { recursive: true });
  fs.writeFileSync('node_modules/.tmp/locale-provenance.json', JSON.stringify(provenance, null, 2));
}
