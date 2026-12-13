import de from './locales/legacy-de.json';
import es from './locales/legacy-es.json';

// Sparse supplements include reviewed corrections; all other legacy text remains authoritative.
interface LegacyLocalePatch {
  ui: Record<string, string>;
  footerText: Record<string, string>;
  templates: Record<string, Record<string, string>>;
  editor: Record<string, string>;
  terms: Record<string, string>;
}

export const legacyPacks: Record<'de' | 'es', LegacyLocalePatch> = { de, es };
