import { configStore } from '../stores/ConfigStore';
import { translations } from './i18n/index';
import type { Language } from './languages';

// Existing Chinese and English wording is retained as the fallback while
// the shared locale bundles supply translations for the remaining languages.
export const SITE_TEXT_SOURCE = {
  applicationError: 'Application Error',
  unexpectedError: 'An unexpected error occurred.',
  crashRecoverable: 'An unexpected error occurred. Your data may be recoverable.',
  reloadPage: 'Reload Page',
  resetAndReload: 'Reset All Data & Reload',
  unhandledError: 'Unhandled Error: {message}',
  unhandledRejection: 'Unhandled Promise Rejection: {message}',
  unknownError: 'Unknown error',
  unknownRejection: 'Unknown rejection',
  startupError: 'Startup error: {message}. You can edit and re-generate.',
  invalidCachedData: 'Invalid cached data',
  scriptPreviewFailed: 'Script preview failed to render. Please check the script JSON for invalid data.',
  jsonExpectedType: 'Expected a JSON string, got {type}',
  jsonEmpty: 'JSON input is empty',
  jsonSyntaxAt: 'JSON syntax error at position {position}: {message}',
  jsonSyntax: 'JSON syntax error: {message}',
  jsonTopArray: 'JSON top-level must be an array',
  jsonOriginalArray: 'originalJson must be an array',
  imageKeyMissing: 'API key missing',
  imageConnectFirst: 'Connect a prompt or reference node first',
  imageNoImages: 'No images in API response',
  imageApiError: 'API error {status}: {message}',
  cloudNotLoggedIn: 'Not logged in',
  cloudQuotaExceeded: 'Storage quota exceeded (2MB). Delete old scripts first.',
  fontDefault: 'Jicao + Dumbledor (Default)',
  fontSystemDefault: 'System Default',
  fontCustom: '{name} (Custom)',
  defaultScriptTitle: 'Custom Script',
  toolSearchCharacters: 'search characters',
  toolEditorGuide: 'get editor guide',
  toolGetLayout: 'get layout',
  toolGetConfig: 'get config',
  toolGetNightOrder: 'get night order',
  toolListJinx: 'list jinx',
  toolAddCharacter: 'add character',
  toolRemoveCharacter: 'remove character',
  toolUpdateCharacter: 'update character',
  toolGetScriptJson: 'get script json',
  toolHeaderLayout: 'set header layout',
  toolUpdateTower: 'update tower',
  toolSetConfig: 'set config',
  toolUpdateNightOrder: 'update night order',
  toolAddJinx: 'add custom jinx',
  toolRemoveJinx: 'remove custom jinx',
  toolUpdateJinx: 'update jinx',
  toolAddRule: 'add special rule',
  toolEditRule: 'edit special rule',
  toolRemoveRule: 'remove special rule',
  toolManageSecondPage: 'manage second page',
  toolReorderCharacters: 'reorder characters',
  toolImportJson: 'import json',
} as const;

export type SiteTextKey = keyof typeof SITE_TEXT_SOURCE;

export function siteText(key: SiteTextKey, values: Record<string, string | number> = {}, language: Language = configStore.language): string {
  const table = translations[language] as Record<string, string | undefined>;
  const template = table[`site.${key}`] ?? SITE_TEXT_SOURCE[key];
  return template.replace(/\{(\w+)\}/g, (match, name: string) => values[name] === undefined ? match : String(values[name]));
}
