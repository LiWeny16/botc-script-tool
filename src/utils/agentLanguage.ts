import { translations, type TranslationKey } from './i18n/index';
import { localePacks } from './i18n/localePacks';
import { legacyPacks } from './i18n/legacyPacks';
import { isAdditionalLanguage, type Language } from './languages';

const searchTerms = {
  drunk: 'drunk', poisoned: 'poisoned', madness: 'madness', nightOrder: 'night order',
  jinx: 'jinx', jinxes: 'jinx', vote: 'vote', nominate: 'nomination', nomination: 'nomination',
  execution: 'execution', win: 'win', victory: 'win', setup: 'setup', alive: 'alive',
  death: 'death', dead: 'dead', evil: 'evil', good: 'good', ability: 'ability',
  alignment: 'alignment', poison: 'poison', drunkState: 'drunk', first: 'first night',
  otherNight: 'other night', storyteller: 'storyteller', dies: 'death', killed: 'death',
  false: 'false information',
} as const;

const rules = ['drunk', 'poisoned', 'madness', 'nightOrder', 'jinx', 'jinxes', 'vote',
  'nominate', 'nomination', 'execution', 'win', 'victory', 'setup', 'ability', 'alignment',
  'poison', 'drunkState'] as const;
const editor = ['editor', 'site', 'theme', 'font', 'settings', 'twoPages', 'layout',
  'nightSheet', 'export', 'print'] as const;
const mutations = ['add', 'remove', 'replace', 'rename', 'reorder', 'delete', 'enable', 'disable'] as const;
const normalize = (value: string) => value.normalize('NFC').toLowerCase().trim().replaceAll('’', "'");

/** Use localized words only to route a request, never as evidence of game rules. */
export function localizedAgentRoute(question: string, language: Language) {
  const none = { casual: false, mutation: false, editor: false, rules: false, currentScript: false, query: '' };
  if (!isAdditionalLanguage(language) && language !== 'de' && language !== 'es') return none;
  const text = normalize(question);
  const terms = (isAdditionalLanguage(language) ? localePacks[language] : legacyPacks[language]).terms as Record<string, string>;
  const has = (key: string) => {
    const term = normalize(terms[key] || '');
    if (term.length < 2) return false;
    let pos = text.indexOf(term);
    while (pos >= 0) {
      // CJK and Thai regularly attach particles to words; Latin/Cyrillic need word boundaries.
      const bounded = !['ja', 'ko', 'th'].includes(language)
        && /^[\p{Script=Latin}\p{Script=Cyrillic}]/u.test(term);
      const letter = /[\p{L}\p{M}\p{N}]/u;
      if (!bounded || (!letter.test(text[pos - 1] || '') && !letter.test(text[pos + term.length] || ''))) return true;
      pos = text.indexOf(term, pos + 1);
    }
    return false;
  };
  const suggestion = (key: TranslationKey) => {
    const value = translations[language]?.[key];
    return typeof value === 'string' && normalize(value) === text;
  };
  const s1 = suggestion('agent.s1'), s2 = suggestion('agent.s2'), s3 = suggestion('agent.s3');
  const e1 = suggestion('agent.e1'), e2 = suggestion('agent.e2'), e3 = suggestion('agent.e3');
  const nightSheet = has('nightSheet');
  const ruleQuestion = !e1 && !e3 && (s1 || s2 || s3 || e2 || (!nightSheet && rules.some(has)));
  const routeWords: string[] = Object.entries(searchTerms).filter(([key]) => has(key)).map(([, value]) => value);
  if (s1) routeWords.push('drunk poisoned false information');
  if (s2) routeWords.push('Imp death');
  if (s3) routeWords.push('Mathematician Drunk jinx');
  if (e2) routeWords.push('check jinx');
  return {
    casual: [terms.hello, terms.thanks].some(value => value && normalize(value) === text),
    mutation: mutations.some(has),
    editor: e1 || e2 || e3 || editor.some(has),
    rules: ruleQuestion,
    currentScript: e1 || e2,
    query: [...new Set(routeWords)].join(' '),
  };
}
