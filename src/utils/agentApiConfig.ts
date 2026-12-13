import { supabase } from '../lib/supabase';

export function requestError(error: unknown, key: string) {
  const message = error instanceof Error ? error.message : String(error);
  return (key ? message.replaceAll(key, '•••') : message).replace(/(?:sk-|AIza|AQ\.)[\w.-]+/g, '•••').slice(0, 320);
}

export interface AgentApiConfig {
  format: 'openai' | 'anthropic';
  apiKey: string;
  baseURL: string;
  model: string;
}

// ── Provider Presets ──

export interface ProviderPreset {
  id: string;
  name: string;
  icon: string;
  format: AgentApiConfig['format'];
  baseURL: string;
  models: string[];
}

export const PROVIDER_PRESETS: ProviderPreset[] = [
  {
    id: 'deepseek',
    name: 'DeepSeek',
    icon: '/imgs/icons/brands/deepseek-color.svg',
    format: 'openai',
    baseURL: 'https://api.deepseek.com',
    models: ['deepseek-flash', 'deepseek-v4-pro'],
  },
  {
    id: 'openai',
    name: 'OpenAI',
    icon: '/imgs/icons/brands/chatgpt-color.svg',
    format: 'openai',
    baseURL: 'https://api.openai.com/v1',
    models: ['gpt-6.1-terra', 'gpt-6-luna', 'gpt-6.2-sol', 'gpt-6.3-astra', 'gpt-5.5', 'gpt-5.4-mini'],
  },
  {
    id: 'anthropic',
    name: 'Claude',
    icon: '/imgs/icons/brands/anthropic-color.svg',
    format: 'anthropic',
    baseURL: 'https://api.anthropic.com/v1',
    models: ['claude-sonnet-5-5', 'claude-haiku-5-5', 'claude-opus-5-5', 'claude-fable-5-2', 'claude-sonnet-4-6'],
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    icon: '/imgs/icons/brands/gemini-color.svg',
    format: 'openai',
    baseURL: 'https://generativelanguage.googleapis.com/v1beta',
    models: ['gemini-4-hydrogen', 'gemini-4-neon', 'gemini-4-carbon', 'gemini-3.8-flash', 'gemini-3.5-flash-lite'],
  },
];

// ── Vision Support ──

// Official API hosts choose the native transport. Other gateways keep their configured protocol.
export function apiProtocol(config: AgentApiConfig) {
  const host = new URL(config.baseURL).hostname;
  if (host === 'api.deepseek.com') return 'deepseek';
  if (host === 'generativelanguage.googleapis.com') return 'gemini';
  if (host === 'api.anthropic.com') return 'anthropic';
  if (host === 'api.openai.com') return 'responses';
  return config.format === 'anthropic' ? 'anthropic' : 'chat';
}

export function modelSupportsVision(model: string): boolean {
  return /^(deepseek-(v4-flash(-vision-exp)?|flash)|gpt-[456]|o[34]|claude-|gemini-)|vision/i.test(model.trim());
}

export const DEFAULT_MAX_TOKENS = 8192;
export const DEFAULT_TEMPERATURE = 0.2;

export function readGenerationSettings() {
  const read = (key: string, fallback: number, min: number, max: number) => {
    try {
      const value = Number(localStorage.getItem(key) ?? fallback);
      return Number.isFinite(value) && value >= min && value <= max ? value : fallback;
    } catch { return fallback; }
  };
  return {
    temperature: read('botc-agent-temperature', DEFAULT_TEMPERATURE, 0, 2),
    maxTokens: Math.round(read('botc-agent-max-tokens', DEFAULT_MAX_TOKENS, 512, 16384)),
  };
}

// ── Per-Provider Storage ──

const PROVIDER_KEY_PREFIX = 'botc-agent-provider-';

export type ProviderConfig = AgentApiConfig;

function providerDefaults(id: string): ProviderConfig {
  const preset = PROVIDER_PRESETS.find(p => p.id === id);
  return {
    apiKey: '',
    model: preset?.models[0] ?? '',
    baseURL: preset?.baseURL ?? '',
    format: preset?.format ?? 'openai',
  };
}

export function getProviderConfig(providerId: string): ProviderConfig {
  try {
    const raw = localStorage.getItem(PROVIDER_KEY_PREFIX + providerId);
    if (raw) {
      const defaults = providerDefaults(providerId);
      const cfg: ProviderConfig = { ...defaults, ...JSON.parse(raw) };
      cfg.apiKey = cfg.apiKey.trim();
      cfg.baseURL = cfg.baseURL.trim().replace(/\/+$/, '') || defaults.baseURL;
      cfg.model = cfg.model.trim() || defaults.model;
      if (providerId === 'gemini' && cfg.baseURL === defaults.baseURL + '/openai') cfg.baseURL = defaults.baseURL;
      if (cfg.baseURL === defaults.baseURL) {
        if (providerId === 'deepseek' && /^deepseek-v4-flash(-vision-exp)?$/.test(cfg.model)) cfg.model = 'deepseek-flash';
        if (providerId === 'gemini' && /^gemini-(2\.5-|3\.1-pro-preview|3-flash$|4-argon$)/.test(cfg.model)) cfg.model = defaults.model;
        if (providerId === 'gemini' && cfg.model === 'gemini-3.5-flash') cfg.model = 'gemini-3.6-flash';
      }
      return cfg;
    }
  } catch { /* */ }
  return providerDefaults(providerId);
}

export function saveProviderConfig(providerId: string, config: Partial<ProviderConfig>): boolean {
  const current = getProviderConfig(providerId);
  const merged = { ...current, ...config };
  try { localStorage.setItem(PROVIDER_KEY_PREFIX + providerId, JSON.stringify(merged)); return true; } catch { return false; }
}

// ── Selected Provider ──

const SELECTED_PROVIDER_KEY = 'botc-agent-selected-provider';

export function getSelectedProvider(): string {
  try { return localStorage.getItem(SELECTED_PROVIDER_KEY) || 'deepseek'; } catch { return 'deepseek'; }
}

export function saveSelectedProvider(providerId: string): void {
  try { localStorage.setItem(SELECTED_PROVIDER_KEY, providerId); } catch { /* */ }
}

// ── Active Config (combines provider + selection) ──

export function getActiveApiConfig(): AgentApiConfig {
  return getProviderConfig(getSelectedProvider());
}

export function saveActiveApiConfig(config: Partial<AgentApiConfig>): void {
  const providerId = getSelectedProvider();
  saveProviderConfig(providerId, config);
}

// ── Legacy Compat: load old single-key config into DeepSeek provider ──

const LEGACY_KEY = 'botc-agent-api-config';

export function migrateLegacyConfig(): void {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    if (!raw) return;
    const legacy = JSON.parse(raw) as AgentApiConfig;
    if (!legacy.apiKey || localStorage.getItem('botc-agent-migrated')) return;
    const byModel = (model: string) => {
      if (/^claude-/.test(model)) return 'anthropic';
      if (/^gemini-/.test(model)) return 'gemini';
      if (/^(gpt-|o\d)/.test(model)) return 'openai';
      return 'deepseek';
    };
    const preset = PROVIDER_PRESETS.find(p => legacy.baseURL
      ? new URL(legacy.baseURL).hostname === new URL(p.baseURL).hostname
      : p.id === byModel(legacy.model));
    const id = preset?.id ?? (legacy.baseURL ? 'custom' : 'deepseek');
    if (!getProviderConfig(id).apiKey) {
      if (!saveProviderConfig(id, {
        apiKey: legacy.apiKey, model: legacy.model || preset?.models[0] || '',
        baseURL: legacy.baseURL || preset?.baseURL || '',
        format: preset?.format || legacy.format || 'openai',
      })) return;
      if (!localStorage.getItem(SELECTED_PROVIDER_KEY)) saveSelectedProvider(id);
    }
    localStorage.setItem('botc-agent-migrated', '1');
  } catch { /* */ }
}

// ── Cloud Sync ──

export async function saveApiConfigToCloud(config: AgentApiConfig): Promise<boolean> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  const { error } = await supabase
    .from('user_api_keys')
    .upsert({
      user_id: user.id,
      provider_format: config.format,
      base_url: config.baseURL || null,
      api_key_encrypted: config.apiKey,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });

  return !error;
}

export async function loadApiConfigFromCloud(): Promise<Partial<AgentApiConfig> | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('user_api_keys')
    .select('provider_format, base_url, api_key_encrypted')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error || !data) return null;

  return {
    format: (data.provider_format as AgentApiConfig['format']) || 'openai',
    apiKey: data.api_key_encrypted || '',
    baseURL: data.base_url || '',
  };
}
