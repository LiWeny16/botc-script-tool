import type { Language } from './languages';
import { localePacks } from './i18n/localePacks';

export const A4_PREVIEW_TEXT = {
  cn: { previous: '上一页', next: '下一页', zoomOut: '缩小预览', zoomIn: '放大预览', fitPage: '适合页面', fitWidth: '适合宽度', hint: 'Ctrl / ⌘ + 滚轮缩放，拖拽平移；预览缩放不会改变导出内容。' },
  en: { previous: 'Previous page', next: 'Next page', zoomOut: 'Zoom out', zoomIn: 'Zoom in', fitPage: 'Fit page', fitWidth: 'Fit width', hint: 'Ctrl / ⌘ + scroll to zoom; drag to pan. Preview zoom does not change the export.' },
  es: localePacks.es.a4PreviewText,
  de: localePacks.de.a4PreviewText,
  ja: localePacks.ja.a4PreviewText,
  fr: localePacks.fr.a4PreviewText,
  ko: localePacks.ko.a4PreviewText,
  ru: localePacks.ru.a4PreviewText,
  pl: localePacks.pl.a4PreviewText,
  th: localePacks.th.a4PreviewText,
  vi: localePacks.vi.a4PreviewText,
} satisfies Record<Language, Record<string, string>>;
