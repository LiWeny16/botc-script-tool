import { matchesCharacterId } from '../data/utils/characterIdentity';

export const BUILTIN_ICON_ORNAMENTS = ['none', 'odyssey', 'laurel', 'celestial', 'rose', 'cloud'] as const;
export const ODYSSEY_AUTHOR = '太一';
export const MAX_ICON_ORNAMENT_BYTES = 2 * 1024 * 1024;

/** Accept only the built-in choices or a size-limited raster image data URL. */
export function normalizeIconOrnament(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  if ((BUILTIN_ICON_ORNAMENTS as readonly string[]).includes(value)) return value;

  const match = /^data:image\/(png|jpeg|webp);base64,/.exec(value);
  if (!match) return undefined;
  const data = value.slice(match[0].length);
  const maxEncodedLength = Math.ceil(MAX_ICON_ORNAMENT_BYTES / 3) * 4;
  if (!data || data.length > maxEncodedLength || data.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return undefined;

  const padding = data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0;
  if ((data.length / 4) * 3 - padding > MAX_ICON_ORNAMENT_BYTES) return undefined;

  try {
    const prefix = atob(data.slice(0, 16));
    // Check the final quartet as well, including its padding.
    atob(data.slice(-4));
    if (match[1] === 'png' && prefix.startsWith('\x89PNG\r\n\x1a\n')) return value;
    if (match[1] === 'jpeg' && prefix.startsWith('\xff\xd8\xff')) return value;
    if (match[1] === 'webp' && prefix.startsWith('RIFF') && prefix.slice(8, 12) === 'WEBP') return value;
  } catch {
    return undefined;
  }
  return undefined;
}

/** Normalize the optional _meta map without trusting inherited properties. */
export function normalizeIconOrnaments(value: unknown): Record<string, string> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const result: Record<string, string> = Object.create(null);
  for (const [id, raw] of Object.entries(value)) {
    const ornament = normalizeIconOrnament(raw);
    if (id && ornament !== undefined) result[id] = ornament;
  }
  return Object.keys(result).length ? result : undefined;
}

/** Prefer an exact ID and fall back to equivalent official ID aliases. */
export function iconOrnamentForId(ornaments: Record<string, string> | undefined, id: unknown): string | undefined {
  if (!ornaments || typeof id !== 'string' || !id) return undefined;
  if (Object.hasOwn(ornaments, id)) return ornaments[id];
  const alias = Object.keys(ornaments).find(key => matchesCharacterId(key, id));
  return alias === undefined ? undefined : ornaments[alias];
}
