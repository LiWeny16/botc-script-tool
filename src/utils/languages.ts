export const ADDITIONAL_LANGUAGES = ['ja', 'fr', 'ko', 'ru', 'pl', 'th', 'vi'] as const;
export type AdditionalLanguage = (typeof ADDITIONAL_LANGUAGES)[number];
export const SUPPORTED_LANGUAGES = ['cn', 'en', 'es', 'de', ...ADDITIONAL_LANGUAGES] as const;

export type Language = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = 'en';

export const LANGUAGE_LABELS: Record<Language, string> = {
  cn: 'Simplified Chinese',
  en: 'English',
  es: 'Español',
  de: 'Deutsch',
  ja: '日本語',
  fr: 'Français',
  ko: '한국어',
  ru: 'Русский',
  pl: 'Polski',
  th: 'ไทย',
  vi: 'Tiếng Việt',
};

export const LANGUAGE_SHORT_LABELS: Record<Language, string> = {
  cn: 'Chinese',
  en: 'English',
  es: 'Español',
  de: 'Deutsch',
  ja: '日本語',
  fr: 'Français',
  ko: '한국어',
  ru: 'Русский',
  pl: 'Polski',
  th: 'ไทย',
  vi: 'Tiếng Việt',
};

// Internal language code → BCP 47 standard code (for HTML lang attribute)
export const LANG_TO_BCP47: Record<Language, string> = {
  cn: 'zh-CN',
  en: 'en',
  es: 'es',
  de: 'de',
  ja: 'ja',
  fr: 'fr',
  ko: 'ko',
  ru: 'ru',
  pl: 'pl',
  th: 'th',
  vi: 'vi',
};

export function isAdditionalLanguage(language: Language): language is AdditionalLanguage {
  return (ADDITIONAL_LANGUAGES as readonly Language[]).includes(language);
}

export function isSupportedLanguage(value: string | null | undefined): value is Language {
  return SUPPORTED_LANGUAGES.includes(value as Language);
}

export function normalizeLanguage(value: unknown): Language {
  return typeof value === 'string' && isSupportedLanguage(value) ? value : DEFAULT_LANGUAGE;
}
