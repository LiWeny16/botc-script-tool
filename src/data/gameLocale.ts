import { isAdditionalLanguage, type AdditionalLanguage, type Language } from '../utils/languages';
import type { CharacterLocale } from './characterBuilder';
import oldNames from './locales/game-aliases.json';
import namesData from './locales/game-names.json';

export interface GameLocalePack {
  characters: Record<string, Partial<CharacterLocale>>;
  jinx: Record<string, Record<string, { reason?: string; reasonLegacy?: string }>>;
}

const names = namesData as Record<AdditionalLanguage, Record<string, string>>;
const loaders: Record<AdditionalLanguage, () => Promise<GameLocalePack>> = {
  de: () => import('./locales/game-de.json').then(module => module.default as GameLocalePack),
  es: () => import('./locales/game-es.json').then(module => module.default as GameLocalePack),
  ja: () => import('./locales/game-ja.json').then(module => module.default as GameLocalePack),
  fr: () => import('./locales/game-fr.json').then(module => module.default as GameLocalePack),
  ko: () => import('./locales/game-ko.json').then(module => module.default as GameLocalePack),
  ru: () => import('./locales/game-ru.json').then(module => module.default as GameLocalePack),
  pl: () => import('./locales/game-pl.json').then(module => module.default as GameLocalePack),
  th: () => import('./locales/game-th.json').then(module => module.default as GameLocalePack),
  vi: () => import('./locales/game-vi.json').then(module => module.default as GameLocalePack),
};

const loaded: Partial<Record<AdditionalLanguage, GameLocalePack>> = {};
const pending: Partial<Record<AdditionalLanguage, Promise<void>>> = {};

/** Load a full game pack once; failures remain retryable and concurrent callers share one request. */
export function preloadGameLocale(language: Language): Promise<void> {
  if (!isAdditionalLanguage(language) || loaded[language]) return Promise.resolve();
  if (!pending[language]) {
    pending[language] = loaders[language]()
      .then(pack => { loaded[language] = pack; })
      .finally(() => { delete pending[language]; });
  }
  return pending[language]!;
}

export function getGameLocale(language: Language): GameLocalePack | undefined {
  return isAdditionalLanguage(language) ? loaded[language] : undefined;
}

/** Names are kept separate so cross-language lookup does not load all full rule packs. */
export function getGameNames(language: AdditionalLanguage): Record<string, string> {
  return names[language];
}

// Historical names are for discovery only. They can refer to a different role today.
const searchIndex = new Map<string, Set<string>>();
for (const language of Object.keys(names) as AdditionalLanguage[]) {
  const aliases: Record<string, string[]> = oldNames[language];
  for (const [id, name] of Object.entries(names[language])) {
    const terms = searchIndex.get(id) ?? new Set<string>();
    terms.add(name);
    for (const alias of aliases[id] ?? []) terms.add(alias);
    searchIndex.set(id, terms);
  }
}
export function localizedSearchNames(id: string): string[] {
  return Array.from(searchIndex.get(id) ?? []);
}
