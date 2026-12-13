import { tool } from 'ai';
import { z } from 'zod';
import { configStore } from '../../stores/ConfigStore';
import { MIN_A4_SCALE, MAX_A4_SCALE } from '../a4Layout';
import { HEADER_LAYOUT_TARGETS } from '../headerLayout';
import { MIN_TITLE_CONTENT_GAP, MAX_TITLE_CONTENT_GAP, type UIConfig, uiConfigStore } from '../../stores/UIConfigStore';
import { searchKnowledge } from '../agentKnowledge';
import { SCRIPT_THEME_IDS } from '../../theme/scriptThemes';
import { SUPPORTED_LANGUAGES } from '../languages';
import { localizedAgentRoute } from '../agentLanguage';

// ── B: Config & UI ──

export const getConfig = tool({
  description: '获取当前应用配置（语言、ID解析模式、诅咒显示设置）。',
  inputSchema: z.object({}),
  execute: async () => ({
    language: configStore.language,
    supportedLanguages: SUPPORTED_LANGUAGES,
    jinxVersion: configStore.config.jinxVersion,
    officialIdParseMode: configStore.config.officialIdParseMode,
    hideDuplicateJinx: configStore.config.hideDuplicateJinx,
  }),
});

export const setConfig = tool({
  description: '修改应用配置。',
  inputSchema: z.object({
    jinx: z.object({ characterId: z.string(), version: z.enum(['modern', 'legacy']) }).optional(),
    language: z.enum(SUPPORTED_LANGUAGES).optional().describe('语言'),
    officialIdParseMode: z.boolean().optional().describe('官方ID解析模式'),
    hideDuplicateJinx: z.boolean().optional().describe('隐藏重复诅咒文本'),
  }),
  execute: async (updates) => {
    const changes: string[] = [];
    if (updates.jinx) {
      configStore.setJinxVersion(updates.jinx.characterId, updates.jinx.version);
      changes.push('jinxVersion');
    }
    if (updates.language) {
      configStore.setLanguage(updates.language);
      await configStore.whenLanguageReady();
      if (configStore.language !== updates.language) {
        return { changed: changes, error: 'The requested language could not be loaded or was superseded by another selection.' };
      }
      changes.push(`language → ${updates.language}`);
    }
    if (updates.officialIdParseMode !== undefined) { configStore.setOfficialIdParseMode(updates.officialIdParseMode); changes.push(`officialIdParseMode → ${updates.officialIdParseMode}`); }
    if (updates.hideDuplicateJinx !== undefined) { configStore.setHideDuplicateJinx(updates.hideDuplicateJinx); changes.push(`hideDuplicateJinx → ${updates.hideDuplicateJinx}`); }
    return { changed: changes, message: changes.length > 0 ? `Updated: ${changes.join(', ')}` : 'No changes' };
  },
});

const length = z.string().regex(/^(?:[0-9]|[12][0-9]|30)(?:\.\d{1,3})?(?:rem|em|px)$/);
const spacing = z.number().min(0).max(5);
const dimensions = z.number().min(1).max(250);
const font = z.string().trim().min(1).max(240).regex(/^[\p{L}\p{M}\d ,"'_-]+$/u);
const line = z.number().min(0.5).max(4);
const fields = {
  backgrounds: z.object({
    mainBackground: z.enum(['classic', 'v2', 'pink']), nightOrderBackground: z.enum(['purple', 'yellow', 'green', 'pink']),
    mainBackgroundMode: z.enum(['official', 'custom']), nightOrderBackgroundMode: z.enum(['official', 'custom']),
  }),
  theme: z.object({ theme: z.enum(SCRIPT_THEME_IDS), cornerFlower: z.enum(['default', 'cherry-blossom']),
    enableTwoPageMode: z.boolean(), enableStorytellerNightOrderSheet: z.boolean() }),
  layout: z.object({
    enableTwoPageMode: z.boolean(), enableStorytellerNightOrderSheet: z.boolean(),
    a4ExportScale: z.number().int().min(MIN_A4_SCALE).max(MAX_A4_SCALE),
    titleContentGap: z.number().int().min(MIN_TITLE_CONTENT_GAP).max(MAX_TITLE_CONTENT_GAP),
    titleHeightMd: z.number().min(30).max(250), titleLineHeight: line,
    showDesignCredit: z.boolean(), showAuthorCredit: z.boolean().nullable(),
    nightOrderTopSpacingAuto: z.boolean(), nightOrderTopSpacing: z.number().min(0).max(100),
    specialRuleTitleFontSize: length, specialRuleContentFontSize: length,
  }),
  card: z.object({
    cardPaddingX: spacing, cardPaddingY: spacing, cardGap: spacing, cardBorderRadius: spacing,
    avatarWidthMd: dimensions.min(50).max(150), avatarHeightMd: dimensions.min(40).max(120),
    avatarBorderRadius: z.number().min(0).max(10), fabledIconWidthMd: dimensions.min(20).max(100),
    fabledIconHeightMd: dimensions.min(20).max(100), fabledIconBorderRadius: spacing,
    textAreaGap: spacing.max(2), nameFontSizeMd: length, nameFontWeight: z.string().regex(/^(normal|bold|[1-9]00)$/),
    nameLineHeight: line, descriptionFontSizeMd: length, descriptionLineHeight: line,
    jinxGap: spacing, jinxPadding: spacing, jinxBorderRadius: spacing, jinxIconGap: spacing,
    jinxIconWidthMd: dimensions.min(20).max(80), jinxIconHeightMd: dimensions.min(20).max(80),
    jinxIconBorderRadius: spacing, jinxTextFontSizeMd: length, jinxTextLineHeight: line,
    iconOnlyJinxPosition: z.enum(['below-description', 'next-to-name']),
  }),
  fonts: z.object({ scriptTitle: font, teamDivider: font, characterName: font, characterAbility: font,
    jinxText: font, stateRuleTitle: font, stateRuleContent: font, specialRuleTitle: font, specialRuleContent: font }),
  storytellerNightSheet: z.object({ iconSize: line, textSize: line.max(2), spacing, groupGap: spacing, reminderFontSize: line,
    titleContentSpacing: z.number().min(-200).max(200) }),
  titleFontSize: z.object({ xs: length, sm: length, md: length }),
  nightOrderOffsets: z.object({ first: z.number().min(-2000).max(2000), other: z.number().min(-2000).max(2000) }),
};
const sections = z.enum(['layout', 'theme', 'backgrounds', 'card', 'fonts', 'storytellerNightSheet', 'titleFontSize', 'nightOrderOffsets']);

function readSection(section: z.infer<typeof sections>) {
  const cfg = uiConfigStore.config;
  if (section === 'card') return cfg.characterCard;
  if (section === 'theme' || section === 'layout' || section === 'backgrounds') {
    const keys = Object.keys(fields[section].shape) as (keyof UIConfig)[];
    return Object.fromEntries(keys.map(key => [key, cfg[key]]));
  }
  return cfg[section];
}

export const getUiConfig = tool({
  description: 'Inspect current editor settings and exact keys before changing a section. No image or font file data.',
  inputSchema: z.object({ section: sections.optional() }),
  execute: async ({ section }) => section ? readSection(section) : {
    sections: sections.options, themes: SCRIPT_THEME_IDS, ...readSection('theme'), ...readSection('layout'),
    ...readSection('backgrounds'), fontFamilies: uiConfigStore.config.customFonts.map(f => f.fontFamily),
  },
});

export const setUiConfig = tool({
  description: 'Patch only requested keys from get_ui_config. layout: enableTwoPageMode, enableStorytellerNightOrderSheet, a4ExportScale (25–85). Use booleans, numbers and CSS font sizes as shown.',
  inputSchema: z.object({ section: sections, updates: z.record(z.string(), z.unknown()) }),
  execute: async ({ section, updates }) => {
    const parsed = fields[section].partial().strict().safeParse(updates);
    if (!parsed.success) return { error: parsed.error.issues.map(i => [i.path, i.message]), current: readSection(section) };
    const patch = parsed.data;
    if (!Object.keys(patch).length) return { error: 'Empty update' };
    const cfg = uiConfigStore.config;
    if (section === 'backgrounds' && ((updates.mainBackgroundMode === 'custom' && !cfg.customMainBackground)
      || (updates.nightOrderBackgroundMode === 'custom' && !cfg.customNightOrderBackground))) {
      return { error: 'Upload the custom background in the editor first.' };
    }
    if (section === 'theme' || section === 'layout' || section === 'backgrounds') uiConfigStore.updateConfig(patch as Partial<UIConfig>);
    else {
      const key = section === 'card' ? 'characterCard' : section;
      uiConfigStore.updateConfig({ [key]: { ...cfg[key], ...patch } });
    }
    const current = readSection(section);
    return { updated: Object.fromEntries(Object.keys(patch).map(k => [k, Reflect.get(current, k)])) };
  },
});

export const headerLayout = tool({
  description: 'Adjust one header element in pixels. Scale is 0.6–1.5.',
  inputSchema: z.object({ target: z.enum(HEADER_LAYOUT_TARGETS), x: z.number().optional(), y: z.number().optional(),
    widthDelta: z.number().optional(), minHeight: z.number().optional(), scale: z.number().min(0.6).max(1.5).optional() }),
  execute: async ({ target, ...patch }) => {
    uiConfigStore.setHeaderLayout(target, patch);
    return uiConfigStore.config.headerLayout[target];
  },
});

export const getLayout = tool({
  description: 'Inspect header positions and tower image IDs, sizes and positions.',
  inputSchema: z.object({}),
  execute: async () => ({
    header: uiConfigStore.config.headerLayout,
    towers: uiConfigStore.config.towerImages.map(({ id, x, y, scale, opacity }) => ({ id, x, y, scale, opacity })),
  }),
});

export const updateTower = tool({
  description: 'Adjust an existing tower image by ID. Positions are percentages.',
  inputSchema: z.object({ id: z.string(), x: z.number().min(0).max(100).optional(), y: z.number().min(0).max(100).optional(),
    scale: z.number().min(0.1).max(5).optional(), opacity: z.number().min(0).max(1).optional() }),
  execute: async ({ id, ...patch }) => {
    if (!uiConfigStore.config.towerImages.some(t => t.id === id)) return { error: 'Unknown tower' };
    await uiConfigStore.updateTowerImage(id, patch);
    return { id, ...patch };
  },
});

export const setTheme = tool({
  description: 'Apply a script theme preset. Use "none" for Default, "sakura" for Sakura, or "christmas" for Christmas.',
  inputSchema: z.object({
    theme: z.enum(SCRIPT_THEME_IDS).describe('Theme ID'),
  }),
  execute: async ({ theme }) => {
    uiConfigStore.updateConfig({ theme });
    return { theme, message: `Theme set to "${theme}"` };
  },
});

export const resetUiConfig = tool({
  description: 'Full UI reset deletes uploaded fonts and images. Only on explicit full reset request.',
  inputSchema: z.object({}),
  execute: async () => {
    await uiConfigStore.resetToDefault();
    return { reset: 'all', message: 'All UI config (fonts, backgrounds, card, theme) reset to defaults' };
  },
});

// ── C: Knowledge Base ──

export const searchKnowledgeTool = tool({
  description: 'Search official Chinese and English wikis. Use a short Chinese or English rule term, or both full character names with 相克 / jinx or 夜序 / night order. Empty results mean unverified.',
  inputSchema: z.object({ query: z.string() }),
  execute: async ({ query }) => {
    const localized = localizedAgentRoute(query, configStore.language);
    const search = [query, localized.query].filter(Boolean).join(' ');
    return { sources: await searchKnowledge(search, 10, configStore.language) };
  },
});
