/** Independent Chinese and English dictionaries. Other languages overlay only approved text fields. */

import type { Character } from '../types';
import { isAdditionalLanguage, SUPPORTED_LANGUAGES, type Language } from '../utils/languages';
import rolesData from './sources/roles.json';
import { ZH_CORE_CHARACTERS } from './characters/characters';
import { buildDictionary, type CanonicalCharacterBase, type CharacterLocale } from './characterBuilder';
import { normalizeCharacterId, toOfficialEnCharacterId, toZhCanonicalCharacterId } from './utils/characterIdMapping';
import { getCustomCharacters } from './extras/custom';
import { getFabledCharacters } from './extras/fabled';
import { getLoricCharacters } from './extras/loric';
import { getGameLocale, getGameNames, type GameLocalePack } from './gameLocale';

function partialLocaleFromRole(role: Record<string, unknown>): Partial<CharacterLocale> {
  return {
    name: (role.name as string) || (role.id as string),
    ability: (role.ability as string) || '',
    firstNightReminder: (role.firstNightReminder as string) || '',
    otherNightReminder: (role.otherNightReminder as string) || '',
    reminders: (role.reminders as string[]) || [],
    remindersGlobal: (role.remindersGlobal as string[]) || [],
  };
}

function partialLocaleFromCharacter(c: Character): Partial<CharacterLocale> {
  return {
    name: c.name,
    ability: c.ability,
    firstNightReminder: c.firstNightReminder,
    otherNightReminder: c.otherNightReminder,
    reminders: c.reminders,
    remindersGlobal: c.remindersGlobal,
  };
}

export function buildCoreCanonicalBases(): CanonicalCharacterBase[] {
  return (rolesData as Record<string, unknown>[]).map((role) => {
    const id = role.id as string;
    const cnId = normalizeCharacterId(id, 'cn');
    // ZH_CORE is a legacy bundle; entries are not guaranteed to satisfy the full Character type
    const zhChar = (ZH_CORE_CHARACTERS as unknown as Record<string, Character | undefined>)[cnId];

    return {
      id,
      team: role.team as string,
      image: role.image as string | undefined,
      firstNight: (role.firstNight as number) ?? 0,
      otherNight: (role.otherNight as number) ?? 0,
      setup: (role.setup as boolean) ?? false,
      edition: role.edition as string | undefined,
      author: zhChar?.author,
      teamColor: zhChar?.teamColor,
      locales: {
        en: partialLocaleFromRole(role),
        'cn': zhChar ? partialLocaleFromCharacter(zhChar) : undefined,
      },
    };
  });
}

let coreBasesCache: CanonicalCharacterBase[] | null = null;

function getCoreBases(): CanonicalCharacterBase[] {
  if (!coreBasesCache) coreBasesCache = buildCoreCanonicalBases();
  return coreBasesCache;
}

function extrasCharacterRecord(extraLang: 'cn' | 'en'): Record<string, Character> {
  const toDict = (chars: Character[]) =>
    chars.reduce<Record<string, Character>>((acc, c) => {
      acc[c.id] = c;
      return acc;
    }, {});
  return {
    ...toDict(getCustomCharacters(extraLang)),
    ...toDict(getFabledCharacters(extraLang)),
    ...toDict(getLoricCharacters(extraLang)),
  };
}

const mergedDictCache: Partial<Record<Language, Record<string, Character>>> = {};
const additionalDictCache: Partial<Record<Language, { pack: GameLocalePack | undefined; dictionary: Record<string, Character> }>> = {};

export function getMergedCharacterDictionary(language: Language): Record<string, Character> {
  if (isAdditionalLanguage(language)) {
    const pack = getGameLocale(language);
    const cached = additionalDictCache[language];
    if (cached && cached.pack === pack) return cached.dictionary;

    // Start with exactly the English data, including project extras and all
    // non-text fields. Only replace the generated text fields by stable ID.
    const names = getGameNames(language);
    const dictionary: Record<string, Character> = {};
    for (const [id, base] of Object.entries(getMergedCharacterDictionary('en'))) {
      const local = pack?.characters[id];
      const character: Character = { ...base, name: local?.name ?? names[id] ?? base.name };
      if (local?.ability !== undefined) character.ability = local.ability;
      if (local?.firstNightReminder !== undefined) character.firstNightReminder = local.firstNightReminder;
      if (local?.otherNightReminder !== undefined) character.otherNightReminder = local.otherNightReminder;
      if (local?.reminders && base.reminders) {
        character.reminders = base.reminders.map((value, index) => local.reminders?.[index] ?? value);
      }
      if (local?.remindersGlobal && base.remindersGlobal) {
        character.remindersGlobal = base.remindersGlobal.map((value, index) => local.remindersGlobal?.[index] ?? value);
      }
      dictionary[id] = character;
    }
    additionalDictCache[language] = { pack, dictionary };
    return dictionary;
  }
  if (mergedDictCache[language]) return mergedDictCache[language]!;

  const dictionary = {
    ...buildDictionary(getCoreBases(), language),
    ...extrasCharacterRecord(language),
  };
  mergedDictCache[language] = dictionary;
  return dictionary;
}

export const CHARACTERS = getMergedCharacterDictionary('cn');
// Keep the legacy exports available without warming unused dictionaries at startup.
export const CHARACTERS_EN = /* @__PURE__ */ getMergedCharacterDictionary('en');

// A loaded locale pack replaces its dictionary. Indexing by object identity
// automatically drops the old name index, including any fallback names.
const nameIndexes = new WeakMap<Record<string, Character>, Map<string, string | null>>();
export function findIdInDictionary(dict: Record<string, Character>, name: string): string | null {
  let index = nameIndexes.get(dict);
  if (!index) {
    index = new Map();
    for (const [id, character] of Object.entries(dict)) {
      index.set(character.name, index.has(character.name) ? null : id);
    }
    nameIndexes.set(dict, index);
  }
  return index.get(name) ?? null;
}

/** Name-only imports must not depend on the order of the language registry. */
export function resolveCharacterName(name: string, preferred: Record<string, Character>): string | null {
  const local = findIdInDictionary(preferred, name);
  if (local || nameIndexes.get(preferred)?.has(name)) return local;
  const matches = new Set<string>();
  for (const [, dict] of getAllCharacterDictionaries()) {
    const id = findIdInDictionary(dict, name);
    if (id) matches.add(id);
    else if (nameIndexes.get(dict)?.has(name)) return null;
  }
  return matches.size === 1 ? [...matches][0] : null;
}

/** Get the full character table (including expansions) by UI language; equivalent to {@link getMergedCharacterDictionary} */
export function getCharacterDictionary(language: Language): Record<string, Character> {
  return getMergedCharacterDictionary(language);
}

export function getAllCharacterDictionaries(): Array<[Language, Record<string, Character>]> {
  return SUPPORTED_LANGUAGES.map(language => [language, getMergedCharacterDictionary(language)]);
}

/**
 * Look up an entry from a character dictionary using any id format
 * (official compact English / canonical Chinese id).
 * Dictionary keys match the ids in `roles.json`; internally resolves
 * via {@link toOfficialEnCharacterId} first.
 */
export function getCharacterInDictionary(
  dict: Record<string, Character>,
  rawId: string,
): Character | undefined {
  if (!rawId) return undefined;
  const enKey = toOfficialEnCharacterId(rawId);
  if (dict[enKey]) return dict[enKey];
  if (dict[rawId]) return dict[rawId];
  const zhKey = toZhCanonicalCharacterId(rawId);
  if (zhKey !== rawId && dict[zhKey]) return dict[zhKey];
  return undefined;
}
