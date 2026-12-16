// Offline UI locale contract and diagnostics. Run: node scripts/test-locale-ui.mjs [--verbose]
import { cn, en, expected, uiPack } from '../localization/ui-source.mjs';
const languages = ['de', 'es', 'ja', 'fr', 'ko', 'ru', 'pl', 'th', 'vi'];
const verbose = process.argv.includes('--verbose');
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
  de: { storyteller: 'Erzähler', jinx: 'Jinx', drunk: 'betrunken', poisoned: 'vergiftet' },
  es: { storyteller: 'Narrador', jinx: 'jinx', drunk: 'borracho', poisoned: 'envenenado' },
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
  const pack = uiPack(language);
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
  if (language === 'es' && /sinergia/i.test(pack['ui.site.jinx.icon'])) failures.push('site.jinx.icon: jinx confused with synergy');
  failureCount += failures.length;
  console.log(`${language}: ${Object.keys(pack).length}/${Object.keys(expected).length} keys; ${failures.length} failures; ${warnings.length} review candidates`);
  for (const issue of failures) console.error(`  ERROR ${issue}`);
  for (const warning of (verbose ? warnings : warnings.slice(0, 8))) console.log(`  REVIEW ${warning}`);
  if (!verbose && warnings.length > 8) console.log(`  ... ${warnings.length - 8} more; use --verbose`);
}
const missingEn = Object.keys(cn).filter(key => !(key in en));
const missingCn = Object.keys(en).filter(key => !(key in cn));
for (const key of missingEn) { console.error(`  ERROR en ${key}: missing key`); failureCount++; }
for (const key of missingCn) { console.error(`  ERROR cn ${key}: missing key`); failureCount++; }
if (failureCount) { console.error(`Locale UI check failed: ${failureCount} issue(s).`); process.exitCode = 1; }
else console.log('Locale UI structural checks passed.');
