import { tool } from 'ai';
import { z } from 'zod';
import { scriptStore } from '../../stores/ScriptStore';
import { getCharacterInDictionary } from '../../data/canonicalCharacters';
import type { Character } from '../../types';
import { isSameCharacter } from '../../data/utils/characterIdMapping';
import { getDict, getLang } from './helpers';
import { lookupCharacters } from '../agentKnowledge';
import { isAdditionalLanguage, SUPPORTED_LANGUAGES } from '../languages';

export const searchCharacters = tool({
  description: 'Find characters by full name or ID. Returns editor IDs plus verified ability excerpts from the official wikis. Retry with the full name if missing.',
  inputSchema: z.object({ query: z.string(), lang: z.enum(SUPPORTED_LANGUAGES).optional() }),
  execute: async ({ query, lang }) => {
    const language = lang ?? getLang();
    if (isAdditionalLanguage(language)) {
      try {
        const { preloadGameLocale } = await import('../../data/gameLocale');
        await preloadGameLocale(language);
      } catch {
        return { characters: [], sources: [], error: 'Could not load the requested character names.' };
      }
    }
    const characters = await lookupCharacters(query, language);
    return { characters: characters.map(({ id, name }) => ({ id, name })), sources: characters.flatMap(c => c.sources) };
  },
});

export const addCharacter = tool({
  description: '添加角色到当前剧本。使用角色ID（紧凑英文格式）。',
  inputSchema: z.object({
    character_id: z.string().describe('角色ID'),
  }),
  execute: async ({ character_id }) => {
    const dict = getDict();
    const c = getCharacterInDictionary(dict, character_id);
    if (!c) return { error: `Character not found: ${character_id}` };
    const ok = scriptStore.addCharacter(c);
    if (!ok) return { error: `Character already exists: ${character_id}` };
    const team = scriptStore.script?.characters[c.team]?.length ?? 0;
    return { added: `${c.name} (${c.team})`, team: c.team, teamCount: team, total: scriptStore.script?.all.length };
  },
});

export const removeCharacter = tool({
  description: '从当前剧本移除角色。',
  inputSchema: z.object({
    character_id: z.string().describe('角色ID'),
  }),
  execute: async ({ character_id }) => {
    const s = scriptStore.script;
    if (!s) return { error: 'No script loaded' };
    const c = s.all.find(ch => isSameCharacter(ch.id, character_id));
    if (!c) return { error: `Character not in script: ${character_id}` };
    scriptStore.removeCharacter(c);
    return { removed: `${c.name} (${c.team})`, team: c.team, total: scriptStore.script?.all.length };
  },
});

export const replaceCharacter = tool({
  description: '替换一个角色，总数不变。同队保留位置，跨队移到新队末尾。',
  inputSchema: z.object({
    old_id: z.string().describe('要移除的角色ID'),
    new_id: z.string().describe('要添加的角色ID'),
  }),
  execute: async ({ old_id, new_id }) => {
    const s = scriptStore.script;
    if (!s) return { error: 'No script loaded' };
    const old = s.all.find(ch => isSameCharacter(ch.id, old_id));
    if (!old) return { error: `Character not in script: ${old_id}` };
    const dict = getDict();
    const newChar = getCharacterInDictionary(dict, new_id);
    if (!newChar) return { error: `Character not found: ${new_id}` };
    const ok = scriptStore.replaceCharacter(old, newChar);
    if (!ok) return { error: `Replace failed — ${new_id} may already exist` };
    return {
      removed: old.name, added: newChar.name, team: newChar.team, playerCountUnchanged: true,
      total: scriptStore.script?.all.length,
      placement: old.team === newChar.team ? 'Original slot' : 'Moved to end of new group. Do not claim same display position.',
    };
  },
});

export const updateCharacter = tool({
  description:
    '编辑剧本中已有角色的字段（名称、能力、队伍、图片、夜序、提醒标记等）。' +
    '对标 UI 中双击角色卡片打开的编辑对话框。修改后角色在原位置保持不变。',
  inputSchema: z.object({
    character_id: z.string().describe('角色ID（紧凑英文格式，如 "imp", "fortuneteller"）'),
    name: z.string().optional().describe('新名称'),
    ability: z.string().optional().describe('新能力描述'),
    team: z.enum(['townsfolk', 'outsider', 'minion', 'demon', 'traveler', 'fabled']).optional().describe('新队伍'),
    image: z.string().optional().describe('新图片URL'),
    firstNight: z.number().optional().describe('首夜序号（0=不在首夜行动）'),
    otherNight: z.number().optional().describe('其他夜序号（0=不在其他夜行动）'),
    firstNightReminder: z.string().optional().describe('首夜说书人提醒文本'),
    otherNightReminder: z.string().optional().describe('其他夜说书人提醒文本'),
    reminders: z.array(z.string()).optional().describe('标准提醒标记列表'),
    remindersGlobal: z.array(z.string()).optional().describe('全局提醒标记列表'),
    setup: z.boolean().optional().describe('是否初始设置角色'),
  }),
  execute: async ({ character_id, ...updates }) => {
    const s = scriptStore.script;
    if (!s) return { error: 'No script loaded' };
    const c = s.all.find(ch => isSameCharacter(ch.id, character_id));
    if (!c) return { error: `Character not in script: ${character_id}` };

    // Filter out undefined fields
    const filtered: Partial<Character> = {};
    for (const [k, v] of Object.entries(updates)) {
      if (v !== undefined) filtered[k as keyof typeof updates] = v as never;
    }
    if (Object.keys(filtered).length === 0) return { error: 'No fields to update' };

    scriptStore.updateCharacter(c.id, filtered, c);
    return {
      updated: c.name,
      fields: Object.keys(filtered),
      message: `Updated ${c.name}: ${Object.keys(filtered).join(', ')}`,
    };
  },
});

// ── Reorder ──

export const reorderCharacters = tool({
  description: '重新排序某队伍中的角色（改变角色在剧本展示中的前后顺序）。对标 UI 中的拖拽排序。',
  inputSchema: z.object({
    team: z.enum(['townsfolk', 'outsider', 'minion', 'demon', 'traveler', 'fabled']).describe('目标队伍'),
    character_ids: z.array(z.string()).describe('按新顺序排列的角色ID列表（必须包含该队伍所有角色，只改顺序不增删）'),
  }),
  execute: async ({ team, character_ids }) => {
    const s = scriptStore.script;
    if (!s) return { error: 'No script loaded' };
    const teamChars = s.characters[team];
    if (!teamChars) return { error: `Team "${team}" has no characters in script` };

    // Validate that all IDs are in the team
    const missing = character_ids.filter(id => !teamChars.find(c => isSameCharacter(c.id, id)));
    if (missing.length > 0) return { error: `IDs not in team ${team}: ${missing.join(', ')}` };
    // Validate no IDs are missing from the list
    const extra = teamChars.filter(c => !character_ids.find(id => isSameCharacter(c.id, id)));
    if (extra.length > 0) return { error: `Missing character IDs from list: ${extra.map(c => `${c.name}(${c.id})`).join(', ')}` };

    // Resolve ids to the live character objects (the store reorders by identity, which
    // keeps characters without an id — or with duplicated ids — in the right slots).
    const ordered: typeof teamChars = [];
    const pool = [...teamChars];
    for (const id of character_ids) {
      let index = pool.findIndex(c => c.id === id);
      if (index === -1) index = pool.findIndex(c => isSameCharacter(c.id, id));
      if (index === -1) return { error: `IDs not in team ${team}: ${id}` };
      ordered.push(pool.splice(index, 1)[0]);
    }
    scriptStore.reorderCharacters(team, ordered);
    const newOrder = scriptStore.script?.characters[team].map(c => c.name);
    return { team, newOrder, message: `Reordered ${team}: ${newOrder?.join(', ')}` };
  },
});
