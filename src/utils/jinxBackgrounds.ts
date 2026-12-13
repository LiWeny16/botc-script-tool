import type { JinxBackground, Script } from '../types';
import { hasCharacterId, matchesCharacterId } from '../data/utils/characterIdentity';
import { toOfficialEnCharacterId } from '../data/utils/characterIdMapping';

export function normalizeJinxBackgroundColor(value: unknown): string | undefined {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value.toUpperCase() : undefined;
}

/** IDs are stable across language aliases; sorting makes the pair direction-independent. */
export function jinxBackgroundPair(id1: unknown, id2: unknown): [string, string] | undefined {
  if (!hasCharacterId(id1) || !hasCharacterId(id2)) return undefined;
  const first = toOfficialEnCharacterId(id1.trim()), second = toOfficialEnCharacterId(id2.trim());
  if (first === second) return undefined;
  return first < second ? [first, second] : [second, first];
}

export function normalizeJinxBackgrounds(value: unknown): JinxBackground[] {
  if (!Array.isArray(value)) return [];
  const pairs = new Map<string, JinxBackground>();
  for (const entry of value) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const pair = jinxBackgroundPair(entry.character1, entry.character2);
    const color = normalizeJinxBackgroundColor(entry.color);
    if (!pair || !color) continue;
    pairs.set(JSON.stringify(pair), { character1: pair[0], character2: pair[1], color });
  }
  return [...pairs.values()];
}

/** Apply only to relationships that actually exist; never create an official/custom rule. */
export function applyJinxBackgrounds(script: Script, value: unknown): void {
  const applied: JinxBackground[] = [];
  for (const background of normalizeJinxBackgrounds(value)) {
    const first = script.all.find(character => matchesCharacterId(character.id, background.character1));
    const second = script.all.find(character => matchesCharacterId(character.id, background.character2));
    if (!first || !second) continue;
    const forward = script.jinx[first.name]?.[second.name];
    const reverse = script.jinx[second.name]?.[first.name];
    if (!forward && !reverse) continue;
    if (forward) forward.backgroundColor = background.color;
    if (reverse) reverse.backgroundColor = background.color;
    applied.push(background);
  }
  script.jinxBackgrounds = applied.length ? applied : undefined;
}
