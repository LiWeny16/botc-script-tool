/**
 * Build CanonicalCharacterBase from roles.json + Chinese core + rolesEs.json,
 * then generate per-language Character dictionaries via characterBuilder;
 * expansion packs still retrieve Characters directly by language, consistent with the old logic.
 *
 * @attribution
 *   English roles (roles.json): https://release.botc.app/resources/data/roles.json
 *     (official ability text compared on 2026-11-09; project extras are retained)
 *   Spanish roles (rolesEs.json): https://github.com/bra1n/townsquare
 *   German role text (rolesDe.json): local curated translation
 *   Chinese role text (ZH_CORE_CHARACTERS): https://clocktower.gstonegames.com/
 */

import type { Character } from '../types';
import { isAdditionalLanguage, SUPPORTED_LANGUAGES, type Language } from '../utils/languages';
import rolesData from './sources/roles.json';
import rolesEsData from './sources/rolesEs.json';
import rolesDeData from './sources/rolesDe.json';
import { ZH_CORE_CHARACTERS } from './characters/characters';
import { buildDictionary, type CanonicalCharacterBase, type CharacterLocale } from './characterBuilder';
import { normalizeCharacterId, toOfficialEnCharacterId, toZhCanonicalCharacterId } from './utils/characterIdMapping';
import { getCustomCharacters } from './extras/custom';
import { getFabledCharacters } from './extras/fabled';
import { getLoricCharacters } from './extras/loric';
import { getGameLocale, getGameNames, getLegacyGameSupplement, type GameLocalePack, type LegacyGameLanguage } from './gameLocale';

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

const spanishOverrides = new Map(
  (rolesEsData as Array<{ id: string; name?: string; ability?: string }>).map((r) => [r.id, r]),
);

const germanOverrides = new Map(
  (rolesDeData as Array<Record<string, unknown>>).map((r) => [r.id as string, r]),
);

export function buildCoreCanonicalBases(): CanonicalCharacterBase[] {
  return (rolesData as Record<string, unknown>[]).map((role) => {
    const id = role.id as string;
    const cnId = normalizeCharacterId(id, 'cn');
    // ZH_CORE is a legacy bundle; entries are not guaranteed to satisfy the full Character type
    const zhChar = (ZH_CORE_CHARACTERS as unknown as Record<string, Character | undefined>)[cnId];
    const esRow = spanishOverrides.get(id);
    const deRow = germanOverrides.get(id);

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
        es: esRow
          ? {
              ...(esRow.name !== undefined ? { name: esRow.name } : {}),
              ...(esRow.ability !== undefined ? { ability: esRow.ability } : {}),
            }
          : undefined,
        de: deRow ? partialLocaleFromRole(deRow) : undefined,
      },
    };
  });
}

let coreBasesCache: CanonicalCharacterBase[] | null = null;

function getCoreBases(): CanonicalCharacterBase[] {
  if (!coreBasesCache) coreBasesCache = buildCoreCanonicalBases();
  return coreBasesCache;
}

/** Expansion characters: Spanish UI still uses English text (consistent with old charactersEs) */
function extrasCharacterRecord(language: Language): Record<string, Character> {
  const extraLang: string = language === 'es' ? 'en' : language;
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

/** Original dictionaries before fallback-only supplementation, used when regenerating the supplement. */
export function buildLegacyCharacterBaseline(language: LegacyGameLanguage): Record<string, Character> {
  return { ...buildDictionary(getCoreBases(), language), ...extrasCharacterRecord(language) };
}

const mergedDictCache: Partial<Record<Language, Record<string, Character>>> = {};
const additionalDictCache: Partial<Record<Language, { pack: GameLocalePack | undefined; dictionary: Record<string, Character> }>> = {};

function completeLegacyCharacter(base: Character, english: Character, language: LegacyGameLanguage): Character {
  const supplement = getLegacyGameSupplement(language);
  const result = { ...base };
  const same = (a: string | undefined, b: string | undefined) =>
    !!a && !!b && a.normalize('NFKC').replace(/\s+/g, ' ').trim().toLocaleLowerCase() === b.normalize('NFKC').replace(/\s+/g, ' ').trim().toLocaleLowerCase();
  const resolve = (key: string, current: string | undefined, fallback: string | undefined) => {
    const invalid = !!current && (supplement.unsafe[key] === current || /:[a-z][a-z0-9_-]*:/i.test(current));
    if (current && !invalid && !same(current, fallback)) return current;
    return supplement.values[key] ?? (invalid || !current ? fallback ?? '' : current);
  };
  for (const field of ['name', 'ability', 'firstNightReminder', 'otherNightReminder'] as const) {
    const value = resolve(`role.${base.id}.${field}`, base[field], english[field]);
    if (value !== undefined) result[field] = value;
  }
  for (const field of ['reminders', 'remindersGlobal'] as const) {
    const reference = english[field];
    if (!reference) continue;
    const current = base[field] ?? [];
    const values = Array.from({length: Math.max(reference.length, current.length)}, (_, index) =>
      resolve(`role.${base.id}.${field}.${index}`, current[index], reference[index]) ?? '');
    result[field] = values;
  }
  return result;
}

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
  if (language === 'es' || language === 'de') {
    const english = getMergedCharacterDictionary('en');
    for (const [id, character] of Object.entries(dictionary)) {
      if (english[id]) dictionary[id] = completeLegacyCharacter(character, english[id], language);
    }
  }
  mergedDictCache[language] = dictionary;
  return dictionary;
}

export const CHARACTERS = getMergedCharacterDictionary('cn');
// Keep the legacy exports available without warming unused dictionaries at startup.
export const CHARACTERS_EN = /* @__PURE__ */ getMergedCharacterDictionary('en');
export const CHARACTERS_ES = /* @__PURE__ */ getMergedCharacterDictionary('es');
export const CHARACTERS_DE = /* @__PURE__ */ getMergedCharacterDictionary('de');

// A loaded locale pack replaces its dictionary. Indexing by object identity
// automatically drops the old name index, including any fallback names.
const nameIndexes = new WeakMap<Record<string, Character>, Map<string, string>>();
export function findIdInDictionary(dict: Record<string, Character>, name: string): string | null {
  let index = nameIndexes.get(dict);
  if (!index) {
    index = new Map();
    for (const [id, character] of Object.entries(dict)) {
      // Preserve the previous first-match behavior when names collide.
      if (!index.has(character.name)) index.set(character.name, id);
    }
    nameIndexes.set(dict, index);
  }
  return index.get(name) ?? null;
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
