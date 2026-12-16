/**
 * Google Analytics 4 integration module.
 *
 * Usage:
 *   import { initWebVitals, trackGenerateScript, ... } from '../utils/analytics';
 *
 *   // In main.tsx (once):
 *   initWebVitals();
 *
 *   // In components:
 *   trackGenerateScript({ characterCount: 12, hasCustomTitle: true });
 */

import { configStore } from '../stores/ConfigStore';
import { getCharacterDictionary } from '../data/canonicalCharacters';
import { toOfficialEnCharacterId } from '../data/utils/characterIdMapping';
import type { Language } from './languages';

function gtag(...args: unknown[]) {
  if (typeof window === 'undefined') return;
  (window as Window & { gtag?: (...values: unknown[]) => void }).gtag?.(...args);
}

function getLanguage(): string {
  try {
    return configStore.language;
  } catch {
    return 'cn';
  }
}

// ---- Web Vitals ----

let _webVitalsInitialized = false;

export function initWebVitals() {
  if (_webVitalsInitialized) return;
  _webVitalsInitialized = true;

  import('web-vitals').then(({ onCLS, onFCP, onINP, onLCP, onTTFB }) => {
    function sendMetric({ name, delta, id, rating }: any) {
      gtag('event', 'web_vitals', {
        event_category: 'Web Vitals',
        event_label: id,
        value: Math.round(name === 'CLS' ? delta * 1000 : delta),
        metric_id: id,
        metric_value: delta,
        metric_rating: rating,
        metric_name: name,
        non_interaction: true,
      });
    }
    onCLS(sendMetric);
    onFCP(sendMetric);
    onINP(sendMetric);
    onLCP(sendMetric);
    onTTFB(sendMetric);
  });
}

// ---- Custom event tracking functions ----

function track(eventName: string, params?: Record<string, unknown>) {
  gtag('event', eventName, { ...params, language: getLanguage() });
}

export function trackGenerateScript(params: { characterCount: number; hasCustomTitle: boolean }) {
  track('generate_script', {
    character_count: params.characterCount,
    has_custom_title: params.hasCustomTitle,
  });
}

export function trackExportJson(params: { exportType: 'original' | 'current_language' | 'id_only' }) {
  track('export_json', { export_type: params.exportType });
}

export function trackExportImage() {
  track('export_image');
}

export function trackExportPdf() {
  track('export_pdf');
}

export function trackLanguageSwitch(params: { from: Language; to: Language }) {
  track('language_switch', { from_language: params.from, to_language: params.to });
}

// Homebrew IDs can contain arbitrary user text. Only send public dictionary keys.
function characterFields(id: string) {
  const key = toOfficialEnCharacterId(id);
  const dictionary = getCharacterDictionary(configStore.language);
  return Object.prototype.hasOwnProperty.call(dictionary, key)
    ? { character_id: key, team: dictionary[key].team }
    : { character_id: 'custom' };
}

export function trackAddCharacter(params: { characterId: string }) {
  track('add_character', characterFields(params.characterId));
}

export function trackRemoveCharacter(params: { characterId: string }) {
  track('remove_character', characterFields(params.characterId));
}

export function trackEditCharacter(params: { characterId: string }) {
  track('edit_character', characterFields(params.characterId));
}

export function trackClearScript() {
  track('clear_script');
}

export function trackUploadJson() {
  track('upload_json');
}

export function trackOpenRepo() {
  track('open_repo');
}

export function trackPreviewScript(source: 'shared' | 'example' | 'catalog' | 'import') {
  track('preview_script', { script_source: source });
}

export function trackShareScript() {
  track('share_script');
}
