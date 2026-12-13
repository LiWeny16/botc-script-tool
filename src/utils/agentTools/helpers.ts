import type { Language } from '../languages';
import { scriptStore } from '../../stores/ScriptStore';
import { configStore } from '../../stores/ConfigStore';
import { getCharacterDictionary } from '../../data/canonicalCharacters';

export function getLang(): Language {
  return configStore.language;
}

export function getDict() {
  return getCharacterDictionary(getLang());
}

export function scriptSummary() {
  const s = scriptStore.script;
  if (!s) return { loaded: false, message: 'No script loaded' };
  const teams: Record<string, number> = {};
  for (const [team, chars] of Object.entries(s.characters)) {
    teams[team] = chars.length;
  }
  return {
    loaded: true,
    title: s.title,
    author: s.author,
    playerCount: s.playerCount,
    teams,
    // User content, not a source of game rules.
    roster: s.all.map(({ id, name }) => ({ id, name })),
    totalCharacters: s.all.length,
    jinxCount: Object.keys(s.jinx).length,
    hasSpecialRules: (s.specialRules?.length ?? 0) > 0,
  };
}
