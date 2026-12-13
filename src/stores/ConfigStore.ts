import { makeAutoObservable, runInAction, when } from 'mobx';
import { DEFAULT_LANGUAGE, isAdditionalLanguage, isSupportedLanguage, type Language } from '../utils/languages';
import type { JinxVersion, JinxVersionMap } from '../data';
import { toZhCanonicalCharacterId } from '../data/utils/characterIdMapping';

export interface AppConfig {
  language: Language;
  officialIdParseMode: boolean; // Whether official ID parse mode is enabled
  hideDuplicateJinx: boolean; // Whether to show jinx on only one character card
  jinxVersion: JinxVersionMap; // Per-character jinx rule version ('legacy'|'modern'), default: modern (empty)
}

const DEFAULT_CONFIG: AppConfig = {
  language: DEFAULT_LANGUAGE,
  officialIdParseMode: false, // Official ID parse mode is disabled by default
  hideDuplicateJinx: true, // Hide duplicate jinx by default
  jinxVersion: {}, // All modern by default (only legacy entries stored)
};

const STORAGE_KEY = 'botc-app-config';

class ConfigStore {
  config: AppConfig = { ...DEFAULT_CONFIG };
  languageLoading: Language | null = null;
  languagePartReady = false;
  languageError: Language | null = null;
  private languageRequestId = 0;

  constructor() {
    makeAutoObservable(this);
    if (typeof window !== 'undefined' && window.location.pathname.endsWith('/export-render.html')) return;
    const savedLanguage = this.loadConfig();
    this.detectLanguageFromUrl(savedLanguage ?? this.detectBrowserLanguage());
    this.setupUrlListener();
  }

  // Load config from localStorage
  loadConfig(): Language | null {
    try {
      const savedConfig = localStorage.getItem(STORAGE_KEY);
      if (savedConfig) {
        const parsed = JSON.parse(savedConfig);
        this.config = {
          ...DEFAULT_CONFIG,
          ...parsed,
          // A new language is committed only after its translations and game data have loaded.
          language: DEFAULT_LANGUAGE,
        };
        return isSupportedLanguage(parsed.language) ? parsed.language : null;
      }
    } catch (error) {
      console.error('Failed to load config from localStorage:', error);
    }
    return null;
  }

  // Save config to localStorage
  saveConfig() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.config));
    } catch (error) {
      console.error('Failed to save config to localStorage:', error);
    }
  }

  // Set up URL listener (listen for hash changes)
  setupUrlListener() {
    window.addEventListener('hashchange', () => {
      this.detectLanguageFromUrl();
    });
    window.addEventListener('popstate', () => {
      this.detectLanguageFromUrl();
    });
  }

  // Detect browser language and match to supported language
  detectBrowserLanguage(): Language {
    const browserLang = (navigator.language || (navigator as any).userLanguage || '').toLowerCase();
    const primary = browserLang.split(/[-_]/)[0];
    if (primary === 'zh') return 'cn';
    return isSupportedLanguage(primary) ? primary : DEFAULT_LANGUAGE;
  }

  // Detect and set language from URL
  detectLanguageFromUrl(fallback: Language = this.config.language) {
    const searchParams = new URLSearchParams(window.location.search);
    const searchLang = searchParams.get('lang');
    if (searchParams.has('lang')) {
      searchParams.delete('lang');
      const search = searchParams.toString();
      window.history.replaceState(window.history.state, '', window.location.pathname + (search ? `?${search}` : '') + window.location.hash);
    }

    const hash = window.location.hash;
    const questionMarkIndex = hash.indexOf('?');
    const hashLang = questionMarkIndex === -1 ? null : new URLSearchParams(hash.substring(questionMarkIndex + 1)).get('lang');
    const language = isSupportedLanguage(searchLang) ? searchLang : isSupportedLanguage(hashLang) ? hashLang : fallback;
    this.setLanguage(language);
  }

  // Update language param in URL
  updateUrlLanguage(lang: Language) {
    const hash = window.location.hash;
    const questionMarkIndex = hash.indexOf('?');
    let hashPath = hash || '#/';
    let params = new URLSearchParams();

    if (questionMarkIndex !== -1) {
      hashPath = hash.substring(0, questionMarkIndex);
      params = new URLSearchParams(hash.substring(questionMarkIndex + 1));
    }

    params.set('lang', lang);
    if (hashPath === '#') hashPath = '#/';
    const newHash = `${hashPath}?${params.toString()}`;
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search + newHash);
  }

  // Set language
  setLanguage(language: Language) {
    const requestId = ++this.languageRequestId;
    this.languageError = null;
    this.languagePartReady = false;
    const commit = () => {
      this.config.language = language;
      this.languageLoading = null;
      this.saveConfig();
      this.updateUrlLanguage(language);
    };

    if (!isAdditionalLanguage(language)) {
      commit();
      return;
    }

    this.languageLoading = language;
    const partReady = () => {
      if (requestId === this.languageRequestId && this.languageLoading === language) {
        runInAction(() => { this.languagePartReady = true; });
      }
    };
    // A stalled dynamic import must not keep the initial mount or a switch waiting forever.
    let timer = 0;
    const deadline = new Promise<never>((_, reject) => {
      timer = window.setTimeout(() => reject(new Error('Language load timed out')), 15000);
    });
    const packs = Promise.all([
      import('../data/gameLocale').then(({ preloadGameLocale }) => preloadGameLocale(language)).then(partReady),
      import('../utils/i18n/index').then(({ preloadUiLocale }) => preloadUiLocale(language)).then(partReady),
    ]);
    void Promise.race([packs, deadline])
      .finally(() => window.clearTimeout(timer))
      .then(() => {
        if (requestId !== this.languageRequestId) return;
        runInAction(commit);
      })
      .catch((error: unknown) => {
        if (requestId !== this.languageRequestId) return;
        console.error('Failed to load language data:', error);
        runInAction(() => {
          this.languageLoading = null;
          this.languageError = language;
          this.saveConfig();
          this.updateUrlLanguage(this.config.language);
        });
      });
  }

  whenLanguageReady(): Promise<void> {
    return when(() => this.languageLoading === null);
  }

  clearLanguageError() {
    this.languageError = null;
  }

  // Set official ID parse mode
  setOfficialIdParseMode(enabled: boolean) {
    this.config.officialIdParseMode = enabled;
    this.saveConfig();
  }

  // Set hide duplicate jinx mode
  setHideDuplicateJinx(enabled: boolean) {
    this.config.hideDuplicateJinx = enabled;
    this.saveConfig();
  }

  // Get jinx version for a character (defaults to 'modern')
  getJinxVersion(characterId: string): JinxVersion {
    const normalizedId = toZhCanonicalCharacterId(characterId);
    return this.config.jinxVersion[normalizedId] ?? 'modern';
  }

  // Set jinx version for a character (modern removes from map to keep it sparse)
  setJinxVersion(characterId: string, version: JinxVersion) {
    const normalizedId = toZhCanonicalCharacterId(characterId);
    const newMap = { ...this.config.jinxVersion };
    if (version === 'modern') {
      delete newMap[normalizedId];
    } else {
      newMap[normalizedId] = version;
    }
    this.config.jinxVersion = newMap;
    this.saveConfig();
  }

  // Reset to default settings
  resetToDefault() {
    ++this.languageRequestId;
    this.languageLoading = null;
    this.languageError = null;
    this.config = { ...DEFAULT_CONFIG };
    // Remove config from localStorage instead of saving defaults
    try {
      localStorage.removeItem(STORAGE_KEY);
      console.log('Deleted localStorage key:', STORAGE_KEY);
    } catch (error) {
      console.error('Failed to delete config:', error);
    }
    this.updateUrlLanguage(DEFAULT_CONFIG.language);
  }

  // Get current language
  get language() {
    return this.config.language;
  }
}

// Create singleton
export const configStore = new ConfigStore();
