import { makeAutoObservable, runInAction } from 'mobx';
import { fontStorage } from '../utils/fontStorage';
import { towerImageStorage } from '../utils/towerImageStorage';
import { DEFAULT_SPECIAL_RULE_CONTENT_SIZE, DEFAULT_SPECIAL_RULE_TITLE_SIZE, SPECIAL_RULE_TYPOGRAPHY_VERSION, upgradeSpecialRuleTypography } from '../utils/specialRuleTypography';
import { defaultHeaderAdjustment, normalizeHeaderAdjustment, normalizeHeaderLayout } from '../utils/headerLayout';
import type { HeaderLayout, HeaderLayoutAdjustment, HeaderLayoutTarget } from '../utils/headerLayout';
import { DEFAULT_A4_SCALE, normalizeA4Scale } from '../utils/a4Layout';
import { CHERRY_CORNER_FLOWERS, isScriptThemeId, SCRIPT_THEME_PRESETS, type ScriptThemeId } from '../theme/scriptThemes';
import { siteText } from '../utils/siteText';
import { normalizeJinxBackgroundColor } from '../utils/jinxBackgrounds';

export const MIN_TITLE_CONTENT_GAP = 0;
export const MAX_TITLE_CONTENT_GAP = 240;
export const DEFAULT_TITLE_FONT_SIZE_MD = '6rem';
export const REFERENCE_HEADER_TITLE_SCALE = 0.8125;

// Keep the complete 0–240px setting useful while placing its old default at 18px.
export const referenceHeaderGap = (value: number) => Math.round(value <= 72 ? value / 4 : 18 + (value - 72) * 222 / 168);
export const configuredReferenceHeaderGap = (value: number) => value <= 18 ? value * 4 : 72 + (value - 18) * 168 / 222;

// Custom font interface

// Tower image interface
export interface TowerImage {
  id: string;
  url: string;
  x: number;
  y: number;
  scale: number;
  opacity: number;
  isDefault: boolean;
}

export const AVAILABLE_TOWERS: TowerImage[] = [
  { id: 'back_tower', url: '/imgs/images/background/back_tower.webp', x: 0, y: 0, scale: 0.8, opacity: 0.4, isDefault: true },
  { id: 'back_tower2', url: '/imgs/images/background/back_tower2.webp', x: 36, y: 0, scale: 1.0, opacity: 0.8, isDefault: true },
  { id: 'back_town', url: '/imgs/images/background/back_town.webp', x: 100, y: 0, scale: 1.0, opacity: 0.45, isDefault: true },
];
export const DEFAULT_TOWERS: TowerImage[] = AVAILABLE_TOWERS.filter(image => image.id !== 'back_tower2');
const CURRENT_LAYOUT_VERSION = 1;
const CURRENT_CREDIT_DEFAULTS_VERSION = 2;
const CURRENT_TOWER_DEFAULTS_VERSION = 2;
const CURRENT_PAGE_DEFAULTS_VERSION = 2;

export interface CustomFont {
  id: string;
  name: string;
  fontFamily: string;  // CSS font-family name
  dataUrl: string;     // base64-encoded font file
}

export interface UIConfig {
  // Browser-only preference for A4 image export, not part of a script.
  a4ExportScale: number;
  // Night Order background
  nightOrderBackground: 'purple' | 'yellow' | 'green' | 'pink';
  nightOrderBackgroundMode: 'official' | 'custom';
  customNightOrderBackground: string; // base64

  // Main background
  mainBackground: 'classic' | 'v2' | 'pink';
  mainBackgroundMode: 'official' | 'custom';
  customMainBackground: string; // base64

  // Theme (overrides individual settings)
  theme: ScriptThemeId;
  jinxColorsByTheme?: Partial<Record<ScriptThemeId, string>>;

  // Corner flower decoration
  cornerFlower: 'default' | 'cherry-blossom';

  // Two-page mode
  enableTwoPageMode: boolean;

  // Storyteller night order sheet
  enableStorytellerNightOrderSheet: boolean;
  storytellerNightSheet: {
  iconSize: number,
  textSize: number,
  spacing: number,
  groupGap: number,
  reminderFontSize: number,
  titleContentSpacing: number,
}

  // Title area height
  titleHeightMd: number;
  // Extra height distributed within the title area.
  titleContentGap: number;
  headerLayout: HeaderLayout;
  normalHeaderStyle: 'reference' | 'legacy';
  layoutVersion: number;
  creditDefaultsVersion: number;
  towerLayoutVersion: number;
  showDesignCredit: boolean;
  showAuthorCredit: boolean | null; // null automatically shows an avatar only when supplied
  pageDefaultsVersion: number;
  legacyCenteredAuthorLineTargets: HeaderLayoutTarget[];

  // Night order top spacing
  nightOrderTopSpacingAuto: boolean;  // AUTO centering
  nightOrderTopSpacing: number;       // manual px (used when AUTO is off)
  nightOrderOffsets: { first: number; other: number };

  // Title font size
  titleFontSize: {
    xs: string;
    sm: string;
    md: string;
  };
  titleLineHeight: number;

  // Font settings
  fonts: {
    // Script title font
    scriptTitle: string;
    // Team divider font
    teamDivider: string;
    // Character card title (character name) font
    characterName: string;
    // Character ability font
    characterAbility: string;
    // Jinx text font
    jinxText: string;
    // Page 1 special rule title font
    stateRuleTitle: string;
    // Page 1 special rule content font
    stateRuleContent: string;
    // Page 2 special rule title font
    specialRuleTitle: string;
    // Page 2 special rule content font
    specialRuleContent: string;
  };

  // Page 1 special rule font size
  specialRuleTitleFontSize: string;
  specialRuleContentFontSize: string;
  specialRuleTypographyVersion: number;

  // Custom font list
  customFonts: CustomFont[];

  // Tower images
  towerImages: TowerImage[];
  towerImagesInitialized: boolean;
  townSilhouetteRestored: boolean;

  // Character card configuration
  characterCard: {
    // Card configuration
    cardPaddingX: number; // Horizontal padding
    cardPaddingY: number; // Vertical padding
    cardBorderRadius: number;
    cardGap: number;

    // Character avatar configuration
    avatarWidthMd: number;
    avatarHeightMd: number;
    avatarBorderRadius: number;

    // Fabled character icon configuration
    fabledIconWidthMd: number;
    fabledIconHeightMd: number;
    fabledIconBorderRadius: number;

    // Text area configuration
    textAreaGap: number;

    // Character name configuration
    nameFontSizeMd: string;
    nameFontWeight: string;
    nameLineHeight: number;

    // Character description configuration
    descriptionFontSizeMd: string;
    descriptionLineHeight: number;

    // Jinx rule configuration
    jinxGap: number;
    jinxPadding: number;
    jinxBorderRadius: number;
    jinxIconGap: number;

    // Jinx rule icon
    jinxIconWidthMd: number;
    jinxIconHeightMd: number;
    jinxIconBorderRadius: number;

    // Jinx text
    jinxTextFontSizeMd: string;
    jinxTextLineHeight: number;

    // Icon-only jinx position (when hideDuplicateJinx is on)
    iconOnlyJinxPosition: 'below-description' | 'next-to-name';
  };

}

const DEFAULT_UI_CONFIG: UIConfig = {
  a4ExportScale: DEFAULT_A4_SCALE,
  nightOrderBackground: 'green',
  nightOrderBackgroundMode: 'official',
  customNightOrderBackground: '',




  mainBackground: 'classic',
  mainBackgroundMode: 'official',
  customMainBackground: '',

  theme: 'none',
  cornerFlower: 'default',
  enableTwoPageMode: false,
  enableStorytellerNightOrderSheet: true,
  storytellerNightSheet: {
    iconSize: 1.6,
    textSize: 1.02,
    groupGap: 1,
    spacing: 1,
    reminderFontSize: 1,
    titleContentSpacing: 18,
  },

  titleHeightMd: 100,
  titleContentGap: 72,
  headerLayout: normalizeHeaderLayout(),
  normalHeaderStyle: 'reference',
  layoutVersion: CURRENT_LAYOUT_VERSION,
  creditDefaultsVersion: CURRENT_CREDIT_DEFAULTS_VERSION,
  towerLayoutVersion: CURRENT_TOWER_DEFAULTS_VERSION,
  showDesignCredit: true,
  showAuthorCredit: null,
  pageDefaultsVersion: CURRENT_PAGE_DEFAULTS_VERSION,
  legacyCenteredAuthorLineTargets: [],

  nightOrderTopSpacingAuto: true,
  nightOrderTopSpacing: 20,   // vh, default 20vh
  nightOrderOffsets: { first: 0, other: 0 },

  titleFontSize: {
    xs: '1.2rem',
    sm: '1.6rem',
    md: DEFAULT_TITLE_FONT_SIZE_MD,
  },
  titleLineHeight: 1.05,

  // Font settings - default to existing fonts
  fonts: {
    scriptTitle: 'jicao, Dumbledor, serif',
    teamDivider: 'jicao, Dumbledor, serif',
    characterName: 'jicao, Dumbledor, serif',
    characterAbility: '"Source Han Serif", "Source Han Serif SC", "Noto Serif CJK SC", "思源宋体", "Microsoft YaHei", "PingFang SC", serif',
    jinxText: 'jicao, Dumbledor, serif',
    stateRuleTitle: 'jicao, Dumbledor, serif',
    stateRuleContent: 'jicao, Dumbledor, serif',
    specialRuleTitle: 'jicao, Dumbledor, serif',
    specialRuleContent: 'jicao, Dumbledor, serif',
  },

  // Page 1 special rule font size
  specialRuleTitleFontSize: DEFAULT_SPECIAL_RULE_TITLE_SIZE,
  specialRuleContentFontSize: DEFAULT_SPECIAL_RULE_CONTENT_SIZE,
  specialRuleTypographyVersion: SPECIAL_RULE_TYPOGRAPHY_VERSION,

  // Custom font list
  customFonts: [],

  towerImages: [...DEFAULT_TOWERS],
  towerImagesInitialized: false,
  townSilhouetteRestored: false,

  characterCard: {
    cardPaddingX: 0.5,
    cardPaddingY: 0.1,
    cardBorderRadius: 1,
    cardGap: 1,

    avatarWidthMd: 99,
    avatarHeightMd: 79,
    avatarBorderRadius: 1,

    fabledIconWidthMd: 74,
    fabledIconHeightMd: 74,
    fabledIconBorderRadius: 1,

    textAreaGap: 0.3,

    nameFontSizeMd: '1.2rem',
    nameFontWeight: 'bold',
    nameLineHeight: 1.2,

    descriptionFontSizeMd: '0.9rem',
    descriptionLineHeight: 1.5,

    jinxGap: 0.3,
    jinxPadding: 0.3,
    jinxBorderRadius: 0.5,
    jinxIconGap: 0.5,

    jinxIconWidthMd: 45,
    jinxIconHeightMd: 45,
    jinxIconBorderRadius: 1,

    jinxTextFontSizeMd: '0.77rem',
    jinxTextLineHeight: 1.4,

    iconOnlyJinxPosition: 'next-to-name',
  },
};

const STORAGE_KEY = 'botc-ui-config';

class UIConfigStore {
  config: UIConfig = DEFAULT_UI_CONFIG;
  headerAlignmentGuides: { vertical: number | null; horizontal: number | null } = { vertical: null, horizontal: null };

  constructor() {
    makeAutoObservable(this);
    // The isolated export renderer receives a snapshot from its parent. It
    // must not migrate, load asynchronously, or write the user's settings.
    if (typeof window !== 'undefined' && window.location.pathname.endsWith('/export-render.html')) return;
    this.loadConfig();
    this.loadCustomFontsFromIndexedDB(); // Load custom fonts from IndexedDB
    this.loadTowerImagesFromIndexedDB(); // Load tower images from IndexedDB
  }

  // Load config from localStorage
  loadConfig() {
    try {
      const savedConfig = localStorage.getItem(STORAGE_KEY);
      if (savedConfig) {
        const parsed = JSON.parse(savedConfig);
        // Do not load customFonts from localStorage, use IndexedDB instead
        const { customFonts, towerImages, ...restConfig } = parsed;
        const upgradeLayout = !Number.isFinite(restConfig.layoutVersion) || restConfig.layoutVersion < CURRENT_LAYOUT_VERSION;
        const upgradeCredits = !Number.isFinite(restConfig.creditDefaultsVersion) || restConfig.creditDefaultsVersion < CURRENT_CREDIT_DEFAULTS_VERSION;
        const upgradePageDefaults = !Number.isFinite(restConfig.pageDefaultsVersion) || restConfig.pageDefaultsVersion < CURRENT_PAGE_DEFAULTS_VERSION;
        const upgradeNormalHeader = restConfig.normalHeaderStyle !== 'reference' && restConfig.normalHeaderStyle !== 'legacy';
        const previousCreditY = restConfig.creditDefaultsVersion === 1 ? 16 : restConfig.creditDefaultsVersion >= 2 ? 24 : 0;
        const customNormalLayout = !upgradeLayout && (['title', 'design', 'author', 'authorLine'] as const).some(target => {
          const previous = normalizeHeaderAdjustment({ y: target === 'design' || target === 'author' ? previousCreditY : 0, ...restConfig.headerLayout?.[target] });
          return previous.x !== 0 || previous.y !== (target === 'design' || target === 'author' ? previousCreditY : 0)
            || previous.widthDelta !== 0 || previous.minHeight !== 0 || previous.scale !== 1;
        });
        const customNormalSettings = (Number.isFinite(restConfig.titleContentGap) && restConfig.titleContentGap !== 72)
          || (Number.isFinite(restConfig.titleHeightMd) && restConfig.titleHeightMd !== 100)
          || (restConfig.titleFontSize?.md && restConfig.titleFontSize.md !== '6rem'
            && !(upgradeLayout && restConfig.titleFontSize.md === '4.5rem'));
        const normalHeaderStyle = upgradeNormalHeader ? (customNormalLayout || customNormalSettings ? 'legacy' : 'reference') : restConfig.normalHeaderStyle;
        const referenceHeader = normalHeaderStyle === 'reference';
        const headerLayout = normalizeHeaderLayout(upgradeLayout ? undefined : restConfig.headerLayout, referenceHeader);
        if (upgradeNormalHeader && referenceHeader && !upgradeLayout) {
          for (const target of ['title', 'design', 'author', 'authorLine'] as const) headerLayout[target] = defaultHeaderAdjustment(target);
        }
        const migrateAuthorOrigins = !Number.isFinite(restConfig.pageDefaultsVersion) || restConfig.pageDefaultsVersion < 1;
        const legacyCenteredAuthorLineTargets: HeaderLayoutTarget[] = migrateAuthorOrigins
          ? (upgradeLayout ? [] : (['authorLine', 'authorLineMobile'] as const).filter(target => headerLayout[target].x !== 0))
          : (Array.isArray(restConfig.legacyCenteredAuthorLineTargets) ? restConfig.legacyCenteredAuthorLineTargets.filter((target: unknown) => target === 'authorLine' || target === 'authorLineMobile') : []);
        if (upgradeCredits && !upgradeLayout) {
          const previousDefaultY = restConfig.creditDefaultsVersion === 1 ? 16 : 0;
          for (const target of ['design', 'author'] as const) {
            const old = normalizeHeaderAdjustment(restConfig.headerLayout?.[target]);
            if (old.x === 0 && old.y === previousDefaultY && old.widthDelta === 0 && old.minHeight === 0 && old.scale === 1) {
              headerLayout[target] = defaultHeaderAdjustment(target, referenceHeader);
            }
          }
        }
        this.config = {
          ...DEFAULT_UI_CONFIG,
          ...restConfig,
          theme: isScriptThemeId(restConfig.theme) ? restConfig.theme : DEFAULT_UI_CONFIG.theme,
          a4ExportScale: normalizeA4Scale(restConfig.a4ExportScale),
          // Upgrade the old defaults once; preserve deliberately adjusted sizes.
          ...upgradeSpecialRuleTypography(restConfig),
          layoutVersion: CURRENT_LAYOUT_VERSION,
          normalHeaderStyle,
          creditDefaultsVersion: CURRENT_CREDIT_DEFAULTS_VERSION,
          pageDefaultsVersion: CURRENT_PAGE_DEFAULTS_VERSION,
          legacyCenteredAuthorLineTargets,
          towerLayoutVersion: upgradeLayout ? 0 : (restConfig.towerLayoutVersion ?? CURRENT_LAYOUT_VERSION),
          headerLayout,
          titleContentGap: !upgradeLayout && Number.isFinite(restConfig.titleContentGap)
            ? Math.max(MIN_TITLE_CONTENT_GAP, Math.min(MAX_TITLE_CONTENT_GAP, Math.round(restConfig.titleContentGap * 1000) / 1000))
            : DEFAULT_UI_CONFIG.titleContentGap,
          titleFontSize: { ...DEFAULT_UI_CONFIG.titleFontSize, ...restConfig.titleFontSize,
            ...(upgradeLayout && restConfig.titleFontSize?.md === '4.5rem' ? { md: DEFAULT_TITLE_FONT_SIZE_MD } : {}) },
          ...(upgradeLayout ? { nightOrderTopSpacingAuto: true, nightOrderTopSpacing: DEFAULT_UI_CONFIG.nightOrderTopSpacing } : {}),
          nightOrderOffsets: upgradeLayout ? { first: 0, other: 0 } : { ...DEFAULT_UI_CONFIG.nightOrderOffsets, ...restConfig.nightOrderOffsets },
          titleLineHeight: Number.isFinite(restConfig.titleLineHeight)
            ? Math.max(0.8, Math.min(1.8, restConfig.titleLineHeight))
            : DEFAULT_UI_CONFIG.titleLineHeight,
          storytellerNightSheet: {
            ...DEFAULT_UI_CONFIG.storytellerNightSheet,
            ...(restConfig.storytellerNightSheet || {}),
          },
          characterCard: {
            ...DEFAULT_UI_CONFIG.characterCard,
            ...(restConfig.characterCard || {}),
            ...(upgradePageDefaults && (restConfig.characterCard?.cardPaddingY === 0.5 || restConfig.characterCard?.cardPaddingY === undefined
              || (restConfig.pageDefaultsVersion === 1 && restConfig.characterCard?.cardPaddingY === 0.2))
              ? { cardPaddingY: DEFAULT_UI_CONFIG.characterCard.cardPaddingY } : {}),
          },
        };
        if (upgradeLayout || upgradeCredits || upgradePageDefaults || upgradeNormalHeader) this.saveConfig();

        // If localStorage has old font data, migrate to IndexedDB
        if (customFonts && Array.isArray(customFonts) && customFonts.length > 0) {
          this.migrateFontsToIndexedDB(customFonts);
        }
      } else {
        // IndexedDB can outlive localStorage; inspect and upgrade any old decorations once.
        this.config = { ...DEFAULT_UI_CONFIG, towerLayoutVersion: 0 };
      }
    } catch (error) {
      console.error('Failed to load UI config from localStorage:', error);
    }
  }

  // Migrate old font data to IndexedDB
  private async migrateFontsToIndexedDB(fonts: CustomFont[]) {
    console.log(`Migrating ${fonts.length} fonts from localStorage to IndexedDB...`);
    try {
      for (const font of fonts) {
        await fontStorage.saveFont({
          ...font,
          createdAt: Date.now(),
        });
      }

      // Update in-memory config
      this.config.customFonts = fonts;

      // Re-save config (excluding customFonts)
      this.saveConfig();

      console.log('Font migration completed successfully');
    } catch (error) {
      console.error('Failed to migrate fonts:', error);
    }
  }

  // Save config to localStorage
  saveConfig() {
    try {
      // Save config without customFonts (they are stored in IndexedDB)
      const { customFonts, towerImages, ...configToSave } = this.config;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(configToSave));
    } catch (error) {
      console.error('Failed to save UI config to localStorage:', error);
    }
  }

  // Update config
  updateConfig(updates: Partial<UIConfig>) {
    this.config = { ...this.config, ...updates };
    this.saveConfig();
  }

  setTitleContentGap(value: number, options: { persist?: boolean } = {}) {
    const safeValue = Number.isFinite(value)
      ? Math.round(Math.max(MIN_TITLE_CONTENT_GAP, Math.min(MAX_TITLE_CONTENT_GAP, value)) * 1000) / 1000
      : DEFAULT_UI_CONFIG.titleContentGap;
    this.config = { ...this.config, titleContentGap: safeValue };
    if (options.persist !== false) this.saveConfig();
  }

  setHeaderLayout(target: HeaderLayoutTarget, updates: Partial<HeaderLayoutAdjustment>, options: { persist?: boolean; resetAnchor?: boolean } = {}) {
    this.config = {
      ...this.config,
      headerLayout: {
        ...this.config.headerLayout,
        [target]: normalizeHeaderAdjustment({ ...this.config.headerLayout[target], ...updates }),
      },
      ...(options.resetAnchor ? { legacyCenteredAuthorLineTargets: this.config.legacyCenteredAuthorLineTargets.filter(item => item !== target) } : {}),
    };
    if (options.persist !== false) this.saveConfig();
  }

  setHeaderAlignmentGuides(guides: { vertical: number | null; horizontal: number | null }) {
    this.headerAlignmentGuides = guides;
  }

  // Update character card config
  updateCharacterCardConfig(updates: Partial<UIConfig['characterCard']>) {
    this.config.characterCard = { ...this.config.characterCard, ...updates };
    this.saveConfig();
  }

  // Update font config
  updateFontConfig(updates: Partial<UIConfig['fonts']>) {
    this.config.fonts = { ...this.config.fonts, ...updates };
    this.saveConfig();
  }
  updateStorytellerNightSheetConfig(updates: Partial<UIConfig['storytellerNightSheet']>) {
    this.config.storytellerNightSheet = {
      ...this.config.storytellerNightSheet,
      ...updates,
    };
    this.saveConfig();
  }

  setSpecialRuleTitleFontSize(value: number, options: { persist?: boolean } = {}) {
    const { persist = true } = options;
    const size = `${Number(value.toFixed(2))}rem`;
    this.config.specialRuleTitleFontSize = size;
    if (persist) {
      this.saveConfig();
    }
  }

  setSpecialRuleContentFontSize(value: number, options: { persist?: boolean } = {}) {
    const { persist = true } = options;
    const size = `${Number(value.toFixed(2))}rem`;
    this.config.specialRuleContentFontSize = size;
    if (persist) {
      this.saveConfig();
    }
  }

  // Add custom font
  async addCustomFont(font: CustomFont) {
    // Save to IndexedDB
    try {
      await fontStorage.saveFont({
        ...font,
        createdAt: Date.now(),
      });

      // Update in-memory config
      this.config.customFonts = [...this.config.customFonts, font];

      // Load font to page
      this.loadSingleFont(font);

      console.log('Font saved to IndexedDB successfully:', font.name);
    } catch (error) {
      console.error('Failed to save font to IndexedDB:', error);
      throw error;
    }
  }

  // Remove custom font
  async removeCustomFont(fontId: string) {
    // Delete from IndexedDB
    try {
      await fontStorage.deleteFont(fontId);

      // Update in-memory config
      this.config.customFonts = this.config.customFonts.filter(f => f.id !== fontId);

      // Remove loaded font style
      const styleId = `custom-font-${fontId}`;
      const existingStyle = document.getElementById(styleId);
      if (existingStyle) {
        existingStyle.remove();
      }

      console.log('Font removed from IndexedDB successfully:', fontId);
    } catch (error) {
      console.error('Failed to remove font from IndexedDB:', error);
      throw error;
    }
  }

  // Load all custom fonts from IndexedDB
  async loadCustomFontsFromIndexedDB() {
    try {
      const fonts = await fontStorage.getAllFonts();

      // Convert to CustomFont format
      this.config.customFonts = fonts.map(font => ({
        id: font.id,
        name: font.name,
        fontFamily: font.fontFamily,
        dataUrl: font.dataUrl,
      }));

      // Load all fonts to page
      this.loadCustomFonts();

      console.log(`Loaded ${fonts.length} custom fonts from IndexedDB`);
    } catch (error) {
      console.error('Failed to load fonts from IndexedDB:', error);
      // If IndexedDB loading fails, continue with empty array
      this.config.customFonts = [];
    }
  }

  // Load single font to page
  loadSingleFont(font: CustomFont) {
    const styleId = `custom-font-${font.id}`;
    // Skip if already loaded
    if (document.getElementById(styleId)) {
      return;
    }

    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      @font-face {
        font-family: '${font.fontFamily}';
        src: url('${font.dataUrl}');
      }
    `;
    document.head.appendChild(style);
  }

  // Load all custom fonts to page
  loadCustomFonts() {
    this.config.customFonts.forEach(font => {
      this.loadSingleFont(font);
    });
  }

  // Reset to defaults
  async resetToDefault() {
    // 1. Reset config
    this.config = { ...DEFAULT_UI_CONFIG };

    // 2. Clean up all custom fonts (from IndexedDB)
    try {
      const fontIds = this.config.customFonts.map(f => f.id);
      for (const fontId of fontIds) {
        await fontStorage.deleteFont(fontId);

        // Remove loaded font style
        const styleId = `custom-font-${fontId}`;
        const existingStyle = document.getElementById(styleId);
        if (existingStyle) {
          existingStyle.remove();
        }
      }
      console.log('All custom fonts cleaned from IndexedDB');
    } catch (error) {
      console.error('Failed to clean up custom fonts:', error);
    }

    // 3. Clear custom font list
    this.config.customFonts = [];

    // 4. Clean up all tower images from IndexedDB
    try {
      await towerImageStorage.clearAllImages();
      console.log('All tower images cleaned from IndexedDB');
    } catch (error) {
      console.error('Failed to clean up tower images:', error);
    }

    // 5. Delete localStorage config instead of saving defaults
    try {
      localStorage.removeItem(STORAGE_KEY);
      console.log('Deleted localStorage key:', STORAGE_KEY);
    } catch (error) {
      console.error('Failed to delete UI config:', error);
    }
  }

  // Getters
  
  // Load tower images from IndexedDB
  async loadTowerImagesFromIndexedDB() {
    try {
      const images = await towerImageStorage.getAllImages();
      if (images.length > 0 || this.config.towerImagesInitialized) {
        runInAction(() => {
          this.config.towerImages = images.map(img => ({
            id: img.id,
            url: img.url,
            x: img.x,
            y: img.y,
            scale: img.scale,
            opacity: img.opacity,
            isDefault: img.isDefault,
          }));
        });
      }
      if (this.config.towerLayoutVersion < CURRENT_LAYOUT_VERSION) {
        const migrated: TowerImage[] = [];
        for (const image of this.config.towerImages) {
          if (image.id === 'back_tower2' && image.isDefault) {
            await towerImageStorage.deleteImage(image.id);
            continue;
          }
          const original = DEFAULT_TOWERS.find(item => item.id === image.id && image.isDefault);
          const next = original ? { ...image, x: original.x, y: original.y, scale: original.scale } : image;
          migrated.push(next);
          if (original && images.some(item => item.id === image.id)) await towerImageStorage.saveImage({ ...next, createdAt: Date.now() });
        }
        runInAction(() => { this.config.towerImages = migrated; this.config.towerLayoutVersion = CURRENT_LAYOUT_VERSION; });
        this.saveConfig();
      }
      if (this.config.towerLayoutVersion < CURRENT_TOWER_DEFAULTS_VERSION) {
        const migrated = this.config.towerImages.map(image => {
          if (!image.isDefault) return image;
          if (image.id === 'back_tower' && image.scale === 1) return { ...image, scale: 0.8 };
          if (image.id === 'back_town' && image.opacity === 0.8) return { ...image, opacity: 0.45 };
          return image;
        });
        for (const image of migrated) {
          if (images.some(item => item.id === image.id)) await towerImageStorage.saveImage({ ...image, createdAt: Date.now() });
        }
        runInAction(() => { this.config.towerImages = migrated; this.config.towerLayoutVersion = CURRENT_TOWER_DEFAULTS_VERSION; });
        this.saveConfig();
      }
      if (!this.config.townSilhouetteRestored) {
        const town = DEFAULT_TOWERS.find(image => image.id === 'back_town')!;
        if (!this.config.towerImages.some(image => image.id === town.id)) {
          await towerImageStorage.saveImage({ ...town, createdAt: Date.now() });
          runInAction(() => { this.config.towerImages = [...this.config.towerImages, town]; });
        }
        runInAction(() => { this.config.townSilhouetteRestored = true; });
        this.saveConfig();
      }
      console.log('Loaded', images.length, 'tower images from IndexedDB');
    } catch (error) {
      console.error('Failed to load tower images from IndexedDB:', error);
      // Keep defaults if loading fails
    }
  }

  private async initializeTowerImagesForEditing() {
    if (this.config.towerImagesInitialized) return;
    for (const image of this.config.towerImages) {
      await towerImageStorage.saveImage({ ...image, createdAt: Date.now() });
    }
    runInAction(() => { this.config.towerImagesInitialized = true; });
    this.saveConfig();
  }

  // Add tower image
  async addTowerImage(image: TowerImage) {
    try {
      if (this.config.towerImages.some(existing => existing.id === image.id)) return;
      await this.initializeTowerImagesForEditing();
      await towerImageStorage.saveImage({
        ...image,
        createdAt: Date.now(),
      });
      runInAction(() => {
        if (!this.config.towerImages.some(existing => existing.id === image.id)) this.config.towerImages = [...this.config.towerImages, image];
        this.config.towerImagesInitialized = true;
      });
      this.saveConfig();
      console.log('Tower image saved to IndexedDB:', image.id);
    } catch (error) {
      console.error('Failed to save tower image:', error);
      throw error;
    }
  }

  // Remove tower image
  async removeTowerImage(id: string) {
    try {
      await this.initializeTowerImagesForEditing();
      await towerImageStorage.deleteImage(id);
      runInAction(() => { this.config.towerImages = this.config.towerImages.filter(img => img.id !== id); this.config.towerImagesInitialized = true; });
      this.saveConfig();
      console.log('Tower image removed:', id);
    } catch (error) {
      console.error('Failed to remove tower image:', error);
      throw error;
    }
  }

  // Update tower image
  async updateTowerImage(id: string, updates: Partial<TowerImage>) {
    await this.initializeTowerImagesForEditing();
    const index = this.config.towerImages.findIndex(img => img.id === id);
    if (index === -1) {
      console.warn('Tower image not found:', id);
      return;
    }
    const updated = { ...this.config.towerImages[index], ...updates };
    runInAction(() => { this.config.towerImages[index] = updated; this.config.towerImagesInitialized = true; });
    this.saveConfig();
    // Persist url-bearing images to IndexedDB
    if (updated.url) {
      try {
        await towerImageStorage.saveImage({
          ...updated,
          createdAt: Date.now(),
        });
      } catch (error) {
        console.error('Failed to update tower image in IndexedDB:', error);
      }
    }
    console.log('Tower image updated:', id);
  }

  // Reset tower images to defaults
  async resetTowerImages() {
    try {
      await towerImageStorage.clearAllImages();
      runInAction(() => { this.config.towerImages = [...DEFAULT_TOWERS]; this.config.towerImagesInitialized = true; this.config.townSilhouetteRestored = true; });
      this.saveConfig();
      // Re-save defaults to IndexedDB
      for (const img of DEFAULT_TOWERS) {
        await towerImageStorage.saveImage({
          ...img,
          createdAt: Date.now(),
        });
      }
      console.log('Tower images reset to defaults');
    } catch (error) {
      console.error('Failed to reset tower images:', error);
      runInAction(() => { this.config.towerImages = [...DEFAULT_TOWERS]; });
    }
  }

  // Getter for active tower images
  get activeTowerImages() {
    return this.config.towerImages;
  }

  get themePreset() {
    const { theme } = this.config;
    return theme === 'none' ? undefined : SCRIPT_THEME_PRESETS[theme];
  }

  get jinxColorOverride() {
    return normalizeJinxBackgroundColor(this.config.jinxColorsByTheme?.[this.config.theme]);
  }

  get jinxPresetColor() {
    return this.themePreset?.jinxBackground ?? '#EDE4D5';
  }

  setJinxColorOverride(color: string | null) {
    const colors = { ...this.config.jinxColorsByTheme };
    if (color === null) delete colors[this.config.theme];
    else {
      const normalized = normalizeJinxBackgroundColor(color);
      if (!normalized) return;
      colors[this.config.theme] = normalized;
    }
    this.updateConfig({ jinxColorsByTheme: colors });
  }

  get titleFlourishUrl() {
    return this.themePreset?.titleFlourish ?? '/imgs/images/sources/pattern.webp';
  }

  get nightOrderBackgroundUrl() {
    if (this.themePreset) return this.themePreset.nightOrderBackground;
    // If custom mode with custom background, use custom background
    if (this.config.nightOrderBackgroundMode === 'custom' && this.config.customNightOrderBackground) {
      return this.config.customNightOrderBackground;
    }
    
    // Otherwise use official background
    switch (this.config.nightOrderBackground) {
      case 'purple':
        return '/imgs/images/night_order/order_back_purple.jpg';
      case 'yellow':
        return '/imgs/images/night_order/order_back_yellow2.jpg';
      case 'green':
        return '/imgs/images/night_order/order_back_green.jpg';
      case 'pink':
        return '/imgs/images/night_order/order_back_pink.jpg';
      default:
        return '/imgs/images/night_order/order_back_green.jpg';
    }
  }

  get mainBackgroundUrl() {
    if (this.themePreset) return this.themePreset.mainBackground;
    // If custom mode with custom background, use custom background
    if (this.config.mainBackgroundMode === 'custom' && this.config.customMainBackground) {
      return this.config.customMainBackground;
    }

    // Otherwise use official background
    switch (this.config.mainBackground) {
      case 'v2':
        return '/imgs/images/background/back_v2.jpg';
      case 'pink':
        return '/imgs/images/background/back_pink.jpg';
      case 'classic':
      default:
        return '/imgs/images/background/back_classic.jpg';
    }
  }

  get cornerFlowers() {
    return this.themePreset?.cornerFlowers ?? (this.config.cornerFlower === 'cherry-blossom' ? CHERRY_CORNER_FLOWERS : null);
  }

  get titleHeight() {
    return this.config.titleHeightMd;
  }

  get titleFontSizeXs() {
    return this.config.titleFontSize.xs;
  }

  get titleFontSizeSm() {
    return this.config.titleFontSize.sm;
  }

  get titleFontSizeMd() {
    return this.config.titleFontSize.md;
  }

  // Font config getters
  get scriptTitleFont() {
    return this.config.fonts.scriptTitle;
  }

  get teamDividerFont() {
    return this.config.fonts.teamDivider;
  }

  get characterNameFont() {
    return this.config.fonts.characterName;
  }

  get characterAbilityFont() {
    return this.config.fonts.characterAbility;
  }

  get jinxTextFont() {
    return this.config.fonts.jinxText;
  }

  get stateRuleTitleFont() {
    return this.config.fonts.stateRuleTitle;
  }

  get stateRuleContentFont() {
    return this.config.fonts.stateRuleContent;
  }

  get specialRuleTitleFont() {
    return this.config.fonts.specialRuleTitle;
  }

  get specialRuleContentFont() {
    return this.config.fonts.specialRuleContent;
  }

  get specialRuleTitleFontSize() {
    return this.config.specialRuleTitleFontSize;
  }

  get specialRuleContentFontSize() {
    return this.config.specialRuleContentFontSize;
  }

  // Get all available fonts (built-in + custom)
  get availableFonts() {
    const builtInFonts = [
      { value: 'jicao, Dumbledor, serif', label: siteText('fontDefault') },
      { value: '"Source Han Serif", "Source Han Serif SC", "Noto Serif CJK SC", "思源宋体", "Microsoft YaHei", "PingFang SC", serif', label: '思源宋体 (Source Han Serif)' },
      { value: '"Segoe UI", "Microsoft YaHei", "PingFang SC", sans-serif', label: siteText('fontSystemDefault') },
      { value: 'sans-serif', label: 'Sans-serif' },
      { value: 'monospace', label: 'Monospace' },
    ];

    const customFontOptions = this.config.customFonts.map(font => ({
      value: font.fontFamily,
      label: siteText('fontCustom', { name: font.name }),
    }));

    return [...builtInFonts, ...customFontOptions];
  }
}

// Create singleton
export const uiConfigStore = new UIConfigStore();
