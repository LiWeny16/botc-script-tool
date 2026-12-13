// Offline UI locale contract and diagnostics. Run: node scripts/test-locale-ui.mjs [--verbose]
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const languages = ['ja', 'fr', 'ko', 'ru', 'pl', 'th', 'vi'];
const root = 'src/utils/i18n/';
const verbose = process.argv.includes('--verbose');
const read = path => fs.readFileSync(path, 'utf8');
const sourceFile = path => ts.createSourceFile(path, read(path), ts.ScriptTarget.Latest, true, path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
function findVariable(file, name) {
  let result;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(file) === name) result = node.initializer;
    ts.forEachChild(node, visit);
  }
  visit(file);
  if (!result) throw new Error(`Missing ${name} in ${file.fileName}`);
  return result;
}
function unwrap(node) {
  while (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node)) node = node.expression;
  return node;
}
function objectProperty(node, name) {
  node = unwrap(node);
  if (!ts.isObjectLiteralExpression(node)) throw new Error(`Expected object while reading ${name}`);
  const property = node.properties.find(item => ts.isPropertyAssignment(item) && (item.name.text ?? item.name.getText()) === name);
  if (!property || !ts.isPropertyAssignment(property)) throw new Error(`Missing property ${name}`);
  return property.initializer;
}
function stringLiteral(node) {
  node = unwrap(node);
  if (!ts.isStringLiteralLike(node)) throw new Error(`Expected static string: ${node.getText().slice(0, 80)}`);
  return node.text;
}
function stringObject(node) {
  node = unwrap(node);
  if (!ts.isObjectLiteralExpression(node)) throw new Error('Expected static string object');
  return Object.fromEntries(node.properties.filter(ts.isPropertyAssignment).map(property => [property.name.text, stringLiteral(property.initializer)]));
}
function table(path, variable, property = 'en') {
  const file = sourceFile(path);
  return stringObject(objectProperty(findVariable(file, variable), property));
}

// Evaluate only the project's pure, literal legacy dictionaries after stripping TypeScript syntax.
const indexFile = sourceFile(`${root}index.ts`);
const aliases = {};
for (const declaration of indexFile.statements.filter(ts.isImportDeclaration)) {
  const specifier = declaration.moduleSpecifier.text;
  const named = declaration.importClause?.namedBindings;
  if (specifier.startsWith('./locales/') && specifier.endsWith('.json') && declaration.importClause?.name) {
    aliases[declaration.importClause.name.text] = JSON.parse(read(`${root}${specifier.slice(2)}`));
    continue;
  }
  if (!specifier.startsWith('./') || specifier === './localePacks' || specifier === './legacyPacks' || !named || !ts.isNamedImports(named)) continue;
  const path = `${root}${specifier.slice(2)}.ts`, exports = {};
  const javascript = ts.transpileModule(read(path), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  vm.runInNewContext(javascript, { exports }, { filename: path, timeout: 1000 });
  for (const item of named.elements) aliases[item.name.text] = exports[(item.propertyName || item.name).text];
}
function legacy(name) {
  const initializer = unwrap(findVariable(indexFile, name));
  if (!ts.isObjectLiteralExpression(initializer)) throw new Error(`Unexpected legacy table ${name}`);
  const result = {};
  for (const property of initializer.properties) {
    if (ts.isPropertyAssignment(property)) {
      result[property.name.text] = stringLiteral(property.initializer);
      continue;
    }
    if (!ts.isSpreadAssignment(property)) throw new Error(`Unexpected legacy entry in ${name}`);
    const alias = property.expression.getText(indexFile);
    const match = alias.match(/^legacyPacks\.(de|es)\.ui$/);
    const values = alias === 'en' ? legacy('en') : match ? JSON.parse(read(`${root}locales/legacy-${match[1]}.json`)).ui : aliases[alias];
    if (!values || typeof values !== 'object') throw new Error(`Missing legacy alias ${alias}`);
    Object.assign(result, values);
  }
  return result;
}
const cn = legacy('cn'), en = legacy('en'), es = legacy('es'), de = legacy('de');
const deDeclaration = unwrap(findVariable(indexFile, 'de'));
const explicitDe = new Set();
for (const spread of deDeclaration.properties.filter(ts.isSpreadAssignment)) {
  const alias = spread.expression.getText(indexFile);
  if (alias !== 'en') {
    const match = alias.match(/^legacyPacks\.(de|es)\.ui$/);
    const values = match ? JSON.parse(read(`${root}locales/legacy-${match[1]}.json`)).ui : aliases[alias];
    for (const key of Object.keys(values)) explicitDe.add(key);
  }
}

// Derive the remaining English source values directly from the controls that display them.
const baseline = {
  // Existing English falls back to Chinese for keys not present in en.
  ui: { ...cn, ...en },
  A4LivePreview: table('src/components/A4LivePreview.tsx', 'COPY'),
  A4LayoutGuide: table('src/components/A4LayoutGuide.tsx', 'COPY'),
  A4ScaleControl: table('src/components/A4ScaleControl.tsx', 'COPY'),
  ImageExportDialog: table('src/components/AppSub/ImageExportDialog.tsx', 'COPY'),
  ExplanationEditorDialog: table('src/components/ExplanationEditorDialog.tsx', 'labels'),
  a4PreviewText: table('src/utils/a4PreviewText.ts', 'A4_PREVIEW_TEXT'),
  footerText: stringObject(findVariable(sourceFile('src/utils/footerText.ts'), 'en')),
  officialStateCopy: { TITLES: {}, CONTENT: {} },
  templates: {},
  ...JSON.parse(read(`${root}locales/en-reference.json`)),
};
const officialSource = sourceFile('src/utils/officialStateCopy.ts');
for (const section of ['TITLES', 'CONTENT']) {
  for (const kind of ['madness', 'poisonedDrunk']) baseline.officialStateCopy[section][kind] = stringLiteral(objectProperty(objectProperty(findVariable(officialSource, section), kind), 'en'));
}
const templateFile = sourceFile('src/data/utils/specialRules.ts');
const templateCall = unwrap(findVariable(templateFile, 'specialRuleTemplates'));
if (!ts.isCallExpression(templateCall) || !ts.isPropertyAccessExpression(templateCall.expression) || !ts.isArrayLiteralExpression(templateCall.expression.expression)) throw new Error('Unexpected template table');
for (const item of templateCall.expression.expression.elements) {
  const id = stringLiteral(objectProperty(item, 'id'));
  baseline.templates[id] = Object.fromEntries(['title', 'content', 'description'].map(field => [field, stringLiteral(objectProperty(objectProperty(item, field), 'en'))]));
}
function flatten(object, prefix = '', out = {}) {
  for (const [key, value] of Object.entries(object)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out[full] = value;
    else if (value && typeof value === 'object' && !Array.isArray(value)) flatten(value, full, out);
    else out[full] = value;
  }
  return out;
}
const expected = flatten(baseline);
const patterns = [
  ['variables', /\{[\w]+\}/g], ['HTML tags', /<\/?[a-z][^>]*>/gi],
  ['URLs', /https?:\/\/[^\s<>"']+/g], ['printf variables', /%[sd]/g],
];
const signature = (value, regex) => (value.match(regex) || []).sort().join('\u0000');
const unrelatedScript = /[\p{Script=Arabic}\p{Script=Devanagari}\p{Script=Hebrew}\p{Script=Bengali}\p{Script=Georgian}\p{Script=Armenian}]/u;
const scriptsForeignToLatinLocales = /[\p{Script=Cyrillic}\p{Script=Thai}\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const latinLocales = new Set(['fr', 'pl', 'vi', 'de', 'es']);
const suspiciousScript = (language, value) => unrelatedScript.test(value) ||
  (latinLocales.has(language) && scriptsForeignToLatinLocales.test(value.replaceAll('哉兮', '')));
const bilingualTerms = {
  ja: /二言語|バイリンガル/i, fr: /bilingu(?:e|es)/i, ko: /이중\s*언어/i,
  ru: /двуязыч|двухъязыч/i, pl: /dwujęzycz/i, th: /สองภาษา/i,
  vi: /song\s+ngữ/i, de: /zweisprach/i, es: /biling[üu]e/i,
};
const languageSwitchKeys = ['input.officialIdParseMode', 'dialog.unlockModeNote', 'dialog.exportIdOnlyDesc'];
const emptyAllowed = (language, key) => key === 'ui.fontUploader.fontCount' ||
  ((key === 'A4LayoutGuide.page' || key === 'ImageExportDialog.page') && ['ja', 'ko'].includes(language)) ||
  ((key === 'A4LayoutGuide.pageEnd' || key === 'ImageExportDialog.pageEnd') && !['ja', 'ko'].includes(language));
const technical = /^(?:API(?: Key)?|JSON|HTML|CSS|DPI|PDF|PNG|ZIP|A4|URL|UUID|ID|CSS|AI|UI|UTF-8|Base64|RGB|Chrome|Edge|GitHub|Google|Discord|Anthropic API|Blood on the Clocktower|Clocktower Museum|NUS Ravenswood Bluff Town|Weedin & Allen|Yohei Fukami|Merlin|Onion|Sakura|Loric|Outsider|Demon|Mobile|Tablet|Model|Prompt|Mode|Options|Style|Cloud|Contact|Page|Images|Introduction|Original|Mission Impossible|jinx|vote|script|image|nomination|Ctrl|Shift|Enter|Escape|Esc|A4)$/i;
const terms = {
  ja: { storyteller: 'ストーリーテラー', drunk: '泥酔', poisoned: '毒状態', madness: '狂言', jinx: 'ジンクス' },
  fr: { storyteller: 'Conteur', drunk: 'ivre', poisoned: 'empoisonné', madness: 'folie', jinx: 'jinx' },
  ko: { storyteller: '이야기꾼', drunk: '취함', poisoned: '중독', madness: '집착', jinx: '징크스' },
  ru: { storyteller: 'Рассказчик', drunk: 'пьяный', poisoned: 'отравлен', madness: 'помешательство', jinx: 'сглаз' },
  pl: { storyteller: 'Bajarz', drunk: 'pijany', poisoned: 'zatruty', madness: 'obsesja', jinx: 'klątwa' },
  th: { storyteller: 'นักเล่าเรื่อง', drunk: 'เมา', poisoned: 'ติดพิษ', madness: 'ความคลั่ง', jinx: 'จิงซ์' },
  vi: { storyteller: 'Người kể chuyện', drunk: 'say rượu', poisoned: 'trúng độc', madness: 'sự điên', jinx: 'ngoại lệ' },
};
let failureCount = 0;
for (const language of languages) {
  const sourcePack = JSON.parse(read(`${root}locales/${language}.json`));
  sourcePack.ui = { ...sourcePack.ui, ...JSON.parse(read(`${root}locales/site-${language}.json`)) };
  const pack = flatten(sourcePack);
  const failures = [], warnings = [];
  for (const key of Object.keys(expected)) {
    if (!(key in pack)) { failures.push(`${key}: missing`); continue; }
    const value = pack[key], original = expected[key];
    if (typeof value !== 'string') { failures.push(`${key}: expected string`); continue; }
    if (language === 'ja' && /\bscripts?\b/i.test(original) && /シフト|スキップ/.test(value)) failures.push(`${key}: script mistranslated as shift or skip`);
    if (!value.trim() && !emptyAllowed(language, key)) failures.push(`${key}: empty`);
    for (const [label, pattern] of patterns) if (signature(value, pattern) !== signature(original, pattern)) failures.push(`${key}: ${label} differ`);
    if (/\[context:|\[object Object\]|\uFFFD|↵/i.test(value)) failures.push(`${key}: output artifact`);
    if (suspiciousScript(language, value)) failures.push(`${key}: unexpected writing system`);
    if (/^[=,+]\S/u.test(value) && !/^[=,+]/u.test(original)) failures.push(`${key}: leading output delimiter`);
    if (/^\s*\d+\s*[|\t:：]\s*/u.test(value) && !/^\s*\d+\s*[|\t:：]/u.test(original)) failures.push(`${key}: leading response numbering`);
    const foreign = value.replace(/哉兮/g, '');
    if (language !== 'ja' && /\p{Script=Han}/u.test(foreign)) warnings.push(`${key}: possible Chinese text: ${value}`);
    if (value.trim() && original.trim() && value.trim() === original.trim() && /[A-Za-z]{3,}/.test(value) && !technical.test(value.trim()) && !/^https?:/i.test(value)) warnings.push(`${key}: unchanged English candidate: ${value}`);
    if (['ja', 'ko', 'ru', 'th'].includes(language)) {
      const inspected = value.replace(/\{[\w]+\}/g, '').replace(/https?:\/\/[^\s]+/g, '').replace(/Blood on the Clocktower/gi, '');
      const words = inspected.match(/[A-Za-z]{3,}/g) || [];
      const suspicious = words.filter(word => !/^(?:API|JSON|HTML|CSS|DPI|PDF|PNG|ZIP|URL|UUID|UTF|Base|RGB|Chrome|Edge|GitHub|Google|Discord|Anthropic|OpenAI|Blood|Clocktower|BOTC|Clock|Tower|NUS|Ravenswood|Bluff|Town|Weedin|Allen|Yohei|Fukami|Merlin|Onion|Sakura|Loric|Outsider|Demon|Ctrl|Shift|Enter|Escape|Microsoft|Firefox|Mac|Windows|JPEG|JPG|WEBP|TTF|OTF|WOFF|SVG|OAuth|Supabase|Ark|DALL|GPT|Claude|Gemini|OpenRouter|DeepSeek|Pixel|Assistant|ChatGPT|MCP|MUI|DNS|HTTPS|HTTP|Wiki|Key|Gist|Raw|Delete|Home|Trouble|Brewing|Sects|Violets|Bad|Moon|Rising|BigOnion|iLovePDF|MyCustomFont)$/i.test(word));
      if (suspicious.length) warnings.push(`${key}: possible mixed-language fragment: ${[...new Set(suspicious)].join(', ')}`);
    }
  }
  for (const key of Object.keys(pack)) if (!(key in expected)) failures.push(`${key}: unexpected key`);
  for (const key of languageSwitchKeys) if (bilingualTerms[language].test(pack[`ui.${key}`] || '')) failures.push(`ui.${key}: obsolete bilingual-only wording`);
  for (const [key, value] of Object.entries(terms[language])) if (pack[`terms.${key}`] !== value) failures.push(`terms.${key}: expected reviewed term ${value}`);
  if (language === 'ja' && /ジーンズ|ドッペル/.test(`${pack['ui.agent.e2']} ${pack['ui.agent.e2Short']}`)) failures.push('agent jinx confused with jeans or Doppel');
  failureCount += failures.length;
  console.log(`${language}: ${Object.keys(pack).length}/${Object.keys(expected).length} keys; ${failures.length} failures; ${warnings.length} review candidates`);
  for (const issue of failures) console.error(`  ERROR ${issue}`);
  for (const warning of (verbose ? warnings : warnings.slice(0, 8))) console.log(`  REVIEW ${warning}`);
  if (!verbose && warnings.length > 8) console.log(`  ... ${warnings.length - 8} more; use --verbose`);
}
// Site additions are also used by Spanish and German. Check them against the same English source.
for (const language of ['de', 'es']) {
  const actual = JSON.parse(read(`${root}locales/site-${language}.json`));
  const siteEnglish = JSON.parse(read(`${root}locales/site-en.json`));
  const issues = [];
  for (const [key, original] of Object.entries(siteEnglish)) {
    const value = actual[key];
    if (typeof value !== 'string' || (!value.trim() && original.trim())) { issues.push(`${key}: missing or empty`); continue; }
    for (const [label, pattern] of patterns) if (signature(value, pattern) !== signature(original, pattern)) issues.push(`${key}: ${label} differ`);
    if (/\[context:|\[object Object\]|\uFFFD|↵/i.test(value) || (/^[=,+]\S/u.test(value) && !/^[=,+]/u.test(original))) issues.push(`${key}: output artifact`);
    if (suspiciousScript(language, value)) issues.push(`${key}: unexpected writing system`);
  }
  for (const key of Object.keys(actual)) if (!(key in siteEnglish)) issues.push(`${key}: unexpected key`);
  const effective = language === 'de' ? de : es;
  for (const key of languageSwitchKeys) if (bilingualTerms[language].test(effective[key] || '')) issues.push(`${key}: obsolete bilingual-only wording`);
  const patch = flatten(JSON.parse(read(`${root}locales/legacy-${language}.json`)));
  for (const [key, value] of Object.entries(patch)) {
    const original = expected[key];
    if (typeof original !== 'string') { issues.push(`${key}: unexpected legacy patch key`); continue; }
    if (typeof value !== 'string' || (!value.trim() && original.trim() && !emptyAllowed(language, key))) { issues.push(`${key}: missing or empty`); continue; }
    for (const [label, pattern] of patterns) if (signature(value, pattern) !== signature(original, pattern)) issues.push(`${key}: ${label} differ`);
    if (suspiciousScript(language, value)) issues.push(`${key}: unexpected writing system`);
  }
  if (language === 'es' && /sinergia/i.test(actual['site.jinx.icon'])) issues.push('site.jinx.icon: jinx confused with synergy');
  failureCount += issues.length;
  console.log(`${language} site: ${Object.keys(actual).length}/${Object.keys(siteEnglish).length} keys; ${issues.length} failures`);
  for (const issue of issues) console.error(`  ERROR ${issue}`);
}
const missingEn = Object.keys(cn).filter(key => !(key in en));
const missingCn = Object.keys(en).filter(key => !(key in cn));
const esFallback = Object.keys(en).filter(key => !(key in es));
const deFallback = Object.keys(en).filter(key => !explicitDe.has(key));
const allowedGermanFallback = new Set(['credits.designers', 'about.nusClub', 'about.weedinAllen', 'about.thxYoheiName', 'about.thxMerlinName', 'imageGen.teams.loric']);
for (const key of deFallback) if (!allowedGermanFallback.has(key)) { console.error(`  ERROR de ${key}: unexpected English fallback`); failureCount++; }
for (const key of missingEn) { console.error(`  ERROR en ${key}: missing key`); failureCount++; }
for (const key of missingCn) { console.error(`  ERROR cn ${key}: missing key`); failureCount++; }
console.log(`Legacy boundary: cn ${Object.keys(cn).length}, en ${Object.keys(en).length}; en has ${missingEn.length} missing key(s) falling back to cn, cn has ${missingCn.length} missing key(s); es ${esFallback.length} keys fall back to en; de ${deFallback.length} keys inherit en before de overrides.`);
console.log('Legacy tables are read directly; this check does not claim to compare their text with a previous revision. English-identical and mixed-language candidates require human review.');
if (failureCount) { console.error(`Locale UI check failed: ${failureCount} issue(s).`); process.exitCode = 1; }
else console.log('Locale UI structural checks passed.');
