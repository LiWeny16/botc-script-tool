// 中英文角色ID映射表
// 用于解决官方中英文导出JSON时ID不一致的问题
import type { Language } from '../../utils/languages';

// 中文ID -> 英文ID 的映射
export const CN_TO_EN_ID_MAP: Record<string, string> = {
  // 中文使用下划线，英文连在一起的情况
  'fortune_teller': 'fortuneteller',
  'scarlet_woman': 'scarletwoman', 
  'tea_lady': 'tealady',
  'snake_charmer': 'snakecharmer',
  'town_crier': 'towncrier',
  'evil_twin': 'eviltwin',
  'bone_collector': 'bonecollector',
  'bounty_hunter': 'bountyhunter',
  'cult_leader': 'cultleader',
  'poppy_grower': 'poppygrower',
  'devils_advocate': 'devilsadvocate',
  'pit-hag': 'pithag',
  'fang_gu': 'fanggu',
  'no_dashii': 'nodashii',
  'lil_monsta': 'lilmonsta',
  'al-hadikhia': 'alhadikhia',
  'lord_of_typhon': 'lordoftyphon',
  'high_priestess': 'highpriestess',
  'village_idiot': 'villageidiot',
  'plague_doctor': 'plaguedoctor',
  'organ_grinder': 'organgrinder',
  'spirit_of_ivory': 'spiritofivory',
  // The project keeps historical local ids for these official extras.
  'hells_librarian': 'hellslibrarian',
  'gardener_loric': 'gardener',
  'bigwig_loric': 'bigwig',
  'godofug_loric': 'godofug',
  'Hindu_loric': 'hindu',
  'knaves_loric': 'knaves',
  'pope_loric': 'pope',
  'tor_loric': 'tor',
  'ventriloquist_loric': 'ventriloquist',
  'Zenomancer_loric': 'zenomancer',
};

// 英文ID -> 中文ID 的映射（反向映射）
export const EN_TO_CN_ID_MAP: Record<string, string> = {};
Object.entries(CN_TO_EN_ID_MAP).forEach(([cnId, enId]) => {
  EN_TO_CN_ID_MAP[enId] = cnId;
});

// 统一化角色ID的函数
export function normalizeCharacterId(id: string, targetLanguage: Language): string {
  if (targetLanguage === 'cn') {
    // 转换为中文ID
    return EN_TO_CN_ID_MAP[id] || id;
  } else {
    // 英文和西语都使用官方英文ID规范
    return CN_TO_EN_ID_MAP[id] || id;
  }
}

/**
 * 转为与 `roles.json` / `Character.id` / `getCharacterDictionary` 键一致的官方紧凑英文 id。
 * 任意传入：`poppy_grower`、`poppygrower`、`pit-hag` → 与数据源对齐的键。
 */
export function toOfficialEnCharacterId(id: string): string {
  return normalizeCharacterId(id, 'en');
}

/**
 * 转为中文规范 id（下划线/连字符形式），与 `ZH_CORE_CHARACTERS` 键、jinx 表键、图标路径段一致。
 */
export function toZhCanonicalCharacterId(id: string): string {
  // Historical jinx sources use dayangren for 打更人. Preserve the actual script ID.
  if (id === 'dayangren') return 'dagengren';
  return normalizeCharacterId(id, 'cn');
}

// 检查两个ID是否指向同一个角色
export function isSameCharacter(id1: string, id2: string): boolean {
  const normalizedId1En = normalizeCharacterId(id1, 'en');
  const normalizedId2En = normalizeCharacterId(id2, 'en');
  return normalizedId1En === normalizedId2En;
}
