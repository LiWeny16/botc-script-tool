import { getGameNames, localizedSearchNames } from '../gameLocale';
import { isAdditionalLanguage, type Language } from '../../utils/languages';
import { SCRIPT_REPOSITORY, type ScriptData } from './scriptRepository';

export const categories = ['all', 'official', 'official_mix', 'custom'] as const;
export type Category = typeof categories[number];
export type CatalogItem = ScriptData & {
  nameEn?: string;
  roleCount?: number;
  roles?: string[];
  featuredIds?: string[];
  sourceName: string;
  sourceUrl: string;
  sourceUnverified?: boolean;
  referenceAuthor?: string;
  aliases?: string[];
  cover?: { src: string; blur: string };
  roleArt?: string;
};
export type Catalog = {
  scripts: CatalogItem[];
  roleNames: Record<string, Partial<Record<Language, string>>>;
};

export const fallbackCatalog: Catalog = {
  scripts: SCRIPT_REPOSITORY.map((s, i) => ({
    ...s, nameEn: s.name, name: ['暗流涌动', '梦陨春宵', '黯月初升'][i],
    author: 'Official', description: '', sourceName: 'Blood on the Clocktower Wiki',
    sourceUrl: 'https://wiki.bloodontheclocktower.com/' + encodeURIComponent(s.name.replaceAll(' ', '_')),
  })),
  roleNames: {},
};

let request: Promise<Catalog> | undefined;
export function getCatalog() {
  // Avoid duplicate requests on strict mount and preserve the catalog when returning from a preview.
  if (!request) {
    request = fetch('/scripts/json/manifest.json', { cache: 'no-cache', signal: AbortSignal.timeout(12000) })
      .then(async response => {
        if (!response.ok) throw new Error('Catalog unavailable');
        const data = await response.json();
        if (!Array.isArray(data.scripts) || !data.scripts.length) throw new Error('Empty catalog');
        const scripts = [...data.scripts, ...(data.links ?? [])].filter((s: CatalogItem) =>
          typeof s.name === 'string' && typeof s.id === 'string' && /^https:\/\//.test(s.sourceUrl)
          && (s.jsonUrl?.startsWith('/scripts/json/') || /^https:\/\//.test(s.jsonUrl) || s.jsonUrl === ''));
        if (!scripts.length) throw new Error('Invalid catalog');
        return { scripts, roleNames: data.roleNames ?? {} };
      }).catch(error => {
        request = undefined;
        throw error;
      });
  }
  return request;
}

// Fold accents in Latin titles without dropping marks in Thai or Japanese.
export function normalizeSearch(value: string) {
  return value.normalize('NFKD').toLowerCase().replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .normalize('NFC').replace(/[’'‘]/g, '').replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim();
}

export function indexCatalog(catalog: Catalog, language: Language, official: string, unknown: string) {
  const names = isAdditionalLanguage(language) ? getGameNames(language) : undefined;
  const rank = (script: CatalogItem) => {
    if (script.category === 'official') {
      const order = ['Trouble Brewing', 'Bad Moon Rising', 'Sects & Violets'].indexOf(script.nameEn ?? '');
      return order < 0 ? 3 : order;
    }
    if (script.category === 'custom') return 7;
    if (script.jsonUrl.startsWith('/')) return 5;
    return /[\u3400-\u9fff]/.test(script.name) === (language === 'cn') ? 4 : 6;
  };
  return catalog.scripts.map(script => {
    const title = language !== 'cn' && script.nameEn ? script.nameEn : script.name;
    const author = script.author === 'Official' ? official : script.author || unknown;
    const ids = script.roles ?? script.featuredIds ?? [];
    const roles = ids.map(id => {
      const known = catalog.roleNames[id];
      return names?.[id] || known?.[language] || known?.en || known?.cn || id;
    });
    const aliases = ids.flatMap(id => [id, ...Object.values(catalog.roleNames[id] ?? {}), ...localizedSearchNames(id)]);
    const titles = [script.name, script.name.replaceAll(' ', ''), script.nameEn,
      script.nameEn?.match(/\b[A-Z]/g)?.join(''), ...(script.aliases ?? [])];
    const heading = normalizeSearch(titles.join(' '));
    const text = normalizeSearch([...titles, author, script.referenceAuthor, script.sourceName, script.description, ...roles, ...aliases].join(' '));
    return { ...script, title, author, roleLabels: roles, heading, text, rank: rank(script) };
  }).sort((a, b) => a.rank - b.rank);
}

export type CatalogRow = ReturnType<typeof indexCatalog>[number];

export function searchCatalog(rows: CatalogRow[], query: string) {
  const normalized = normalizeSearch(query);
  if (!normalized) return rows;
  const terms = normalized.split(' ');
  const matches = rows.filter(row => terms.every(term => row.text.includes(term)));
  // A script name outranks a hit in an author, character list or long description.
  return matches.sort((a, b) => Number(b.heading.includes(normalized)) - Number(a.heading.includes(normalized)));
}
