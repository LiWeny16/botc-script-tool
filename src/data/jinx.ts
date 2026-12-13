/**
 * Character jinx relationships — loaded from trilingual JSON sources.
 * Dictionary keys are normalized via {@link toZhCanonicalCharacterId}.
 *
 * @attribution
 *   English jinx data (jinxEn.json):
 *     https://release.botc.app/resources/data/jinxes.json — official current rules,
 *     compared on 2026-11-09; project and legacy pairs are retained separately.
 *   Chinese jinx data (jinxZh.json):
 *     https://clocktower.gstonegames.com/ — 集石 (Gstone) Blood on the Clocktower
 *   Spanish jinx data (jinxEs.json):
 *     https://wiki.bloodontheclocktower.com/Main_Page — Official BOTC Wiki
 */
import { isAdditionalLanguage, type AdditionalLanguage, type Language } from '../utils/languages';
import { toZhCanonicalCharacterId } from './utils/characterIdMapping';
import { getGameLocale, getLegacyGameSupplement, type GameLocalePack, type LegacyGameLanguage } from './gameLocale';
import jinxZhData from './sources/jinxZh.json';
import jinxEnData from './sources/jinxEn.json';
import jinxEsData from './sources/jinxEs.json';
import jinxDeData from './sources/jinxDe.json';

export interface JinxSourceEntry {
  id: string;
  jinx: { id: string; reason: string; reasonLegacy?: string }[];
}

export type JinxVersion = 'legacy' | 'modern';
export type JinxVersionMap = Record<string, JinxVersion>;

/** 将源 JSON 转为 Record<normalizedId, Record<normalizedId, reason>> */
export function parseJinxSource(data: JinxSourceEntry[]): Record<string, Record<string, string>> {
  const dict: Record<string, Record<string, string>> = {};
  for (const entry of data) {
    const outer = toZhCanonicalCharacterId(entry.id);
    if (!dict[outer]) dict[outer] = {};
    for (const j of entry.jinx) {
      const inner = toZhCanonicalCharacterId(j.id);
      dict[outer][inner] = j.reason;
    }
  }
  return dict;
}

/** Legacy 版：有 reasonLegacy 就用它，否则 fallback 到 reason */
export function parseJinxSourceLegacy(data: JinxSourceEntry[]): Record<string, Record<string, string>> {
  const dict: Record<string, Record<string, string>> = {};
  for (const entry of data) {
    const outer = toZhCanonicalCharacterId(entry.id);
    if (!dict[outer]) dict[outer] = {};
    for (const j of entry.jinx) {
      const inner = toZhCanonicalCharacterId(j.id);
      dict[outer][inner] = j.reasonLegacy ?? j.reason;
    }
  }
  return dict;
}

type JinxDictionary = Record<string, Record<string, string>>;
type SourceLanguage = 'cn' | 'en' | LegacyGameLanguage;
const sources = { cn: jinxZhData, en: jinxEnData, es: jinxEsData, de: jinxDeData };
const modernSources: Partial<Record<SourceLanguage, JinxDictionary>> = {};
const legacySources: Partial<Record<SourceLanguage, JinxDictionary>> = {};

// Parse and normalize only the languages and rule versions requested.
function sourceDictionary(language: SourceLanguage, legacy = false): JinxDictionary {
  const cache = legacy ? legacySources : modernSources;
  const parse = legacy ? parseJinxSourceLegacy : parseJinxSource;
  return cache[language] ??= parse(sources[language] as JinxSourceEntry[]);
}

const legacySupplementCache: Partial<Record<LegacyGameLanguage, { modern: JinxDictionary; legacy: JinxDictionary }>> = {};

function getCompletedLegacyJinx(language: LegacyGameLanguage): { modern: JinxDictionary; legacy: JinxDictionary } {
  const cached = legacySupplementCache[language];
  if (cached) return cached;
  const supplement = getLegacyGameSupplement(language);
  const existingModern = sourceDictionary(language);
  const existingLegacy = sourceDictionary(language, true);
  const existingRows = sources[language] as JinxSourceEntry[];
  const modern: JinxDictionary = Object.fromEntries(Object.entries(existingModern).map(([id, rows]) => [id, {...rows}]));
  const legacy: JinxDictionary = Object.fromEntries(Object.entries(existingLegacy).map(([id, rows]) => [id, {...rows}]));
  const byPair = new Map<string, JinxSourceEntry['jinx'][number]>();
  for (const row of existingRows) for (const item of row.jinx) {
    byPair.set(`${toZhCanonicalCharacterId(row.id)}\0${toZhCanonicalCharacterId(item.id)}`, item);
  }
  const same = (a: string | undefined, b: string) =>
    !!a && a.normalize('NFKC').replace(/\s+/g, ' ').trim() === b.normalize('NFKC').replace(/\s+/g, ' ').trim();
  for (const row of jinxEnData as JinxSourceEntry[]) for (const item of row.jinx) {
    const a = toZhCanonicalCharacterId(row.id), b = toZhCanonicalCharacterId(item.id);
    const raw = byPair.get(`${a}\0${b}`) ?? byPair.get(`${b}\0${a}`);
    const key = `jinx.${row.id}.${item.id}`;
    const existing = existingModern[a]?.[b] ?? existingModern[b]?.[a];
    const old = existingLegacy[a]?.[b] ?? existingLegacy[b]?.[a];
    const pick = (current: string | undefined, english: string, supplementKey: string, invalid = false) =>
      current && !invalid && supplement.unsafe[supplementKey] !== current && !/:[a-z][a-z0-9_-]*:/i.test(current) && !same(current, english)
        ? current : supplement.values[supplementKey] ?? english;
    modern[a] ??= {};
    legacy[a] ??= {};
    modern[a][b] = pick(existing, item.reason, `${key}.reason`);
    const hasDistinctLegacy = item.reasonLegacy !== undefined;
    // A modern translation is not a translation of a different legacy rule.
    const missingLegacy = hasDistinctLegacy && raw?.reasonLegacy === undefined;
    legacy[a][b] = pick(old, item.reasonLegacy ?? item.reason,
      `${key}.${hasDistinctLegacy ? 'reasonLegacy' : 'reason'}`, missingLegacy);
  }
  return legacySupplementCache[language] = { modern, legacy };
}

const localizedCache: Partial<Record<AdditionalLanguage, {
  pack: GameLocalePack;
  modern: JinxDictionary;
  legacy: JinxDictionary;
}>> = {};

function getLocalizedJinx(language: AdditionalLanguage): { modern: JinxDictionary; legacy: JinxDictionary } {
  const pack = getGameLocale(language);
  if (!pack) return { modern: sourceDictionary('en'), legacy: sourceDictionary('en', true) };
  const cached = localizedCache[language];
  if (cached?.pack === pack) return cached;

  const modern: JinxDictionary = {};
  const legacy: JinxDictionary = {};
  for (const entry of jinxEnData as JinxSourceEntry[]) {
    const outer = toZhCanonicalCharacterId(entry.id);
    modern[outer] ??= {};
    legacy[outer] ??= {};
    for (const item of entry.jinx) {
      const inner = toZhCanonicalCharacterId(item.id);
      const translation = pack.jinx[entry.id]?.[item.id];
      modern[outer][inner] = translation?.reason ?? item.reason;
      legacy[outer][inner] = item.reasonLegacy !== undefined
        ? translation?.reasonLegacy ?? item.reasonLegacy
        : translation?.reason ?? item.reason;
    }
  }
  const result = { pack, modern, legacy };
  localizedCache[language] = result;
  return result;
}

export function getJinxDictionary(language: Language): Record<string, Record<string, string>> {
  if (isAdditionalLanguage(language)) return getLocalizedJinx(language).modern;
  if (language === 'de' || language === 'es') return getCompletedLegacyJinx(language).modern;
  return sourceDictionary(language === 'cn' ? 'cn' : 'en');
}

export function getJinxLegacyDictionary(language: Language): Record<string, Record<string, string>> {
  if (isAdditionalLanguage(language)) return getLocalizedJinx(language).legacy;
  if (language === 'de' || language === 'es') return getCompletedLegacyJinx(language).legacy;
  return sourceDictionary(language === 'cn' ? 'cn' : 'en', true);
}

function normalizedPair(charA: string, charB: string): [string, string] {
  return [toZhCanonicalCharacterId(charA), toZhCanonicalCharacterId(charB)];
}

export function hasJinx(charA: string, charB: string, language: Language = 'cn'): boolean {
  const data = getJinxDictionary(language);
  const [ka, kb] = normalizedPair(charA, charB);
  if (ka in data && kb in data[ka]) return true;
  if (kb in data && ka in data[kb]) return true;
  return false;
}

export function getJinx(
  charA: string,
  charB: string,
  language: Language = 'cn',
  jinxVersion?: JinxVersionMap,
): string {
  const dataModern = getJinxDictionary(language);
  const dataLegacy = jinxVersion ? getJinxLegacyDictionary(language) : null;
  const [ka, kb] = normalizedPair(charA, charB);

  // Either character set to legacy → use legacy text
  const useLegacy = jinxVersion && (
    jinxVersion[ka] === 'legacy' || jinxVersion[kb] === 'legacy'
  );

  // Check ka->kb direction
  if (ka in dataModern && kb in dataModern[ka]) {
    if (useLegacy && dataLegacy && ka in dataLegacy && kb in dataLegacy[ka]) {
      return dataLegacy[ka][kb];
    }
    return dataModern[ka][kb];
  }

  // Check kb->ka direction
  if (kb in dataModern && ka in dataModern[kb]) {
    if (useLegacy && dataLegacy && kb in dataLegacy && ka in dataLegacy[kb]) {
      return dataLegacy[kb][ka];
    }
    return dataModern[kb][ka];
  }

  return '';
}
