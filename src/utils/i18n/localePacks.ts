import type { AdditionalLanguage } from '../languages';
import * as es from './locales/es.json';
import * as de from './locales/de.json';
import * as ja from './locales/ja.json';
import * as fr from './locales/fr.json';
import * as ko from './locales/ko.json';
import * as ru from './locales/ru.json';
import * as pl from './locales/pl.json';
import * as th from './locales/th.json';
import * as vi from './locales/vi.json';

// These small sections are used synchronously, including for other languages' rule
// templates and search terms. Keep ui separate so it can load on demand.
// Explicit property access lets the bundler drop each JSON module's ui export.
type LocaleCore = Omit<typeof ja, 'default' | 'ui'>;
export const localePacks: Record<AdditionalLanguage, LocaleCore> = {
  es: {
    A4LivePreview: es.A4LivePreview, A4LayoutGuide: es.A4LayoutGuide, A4ScaleControl: es.A4ScaleControl,
    ImageExportDialog: es.ImageExportDialog, ExplanationEditorDialog: es.ExplanationEditorDialog,
    a4PreviewText: es.a4PreviewText, footerText: es.footerText, officialStateCopy: es.officialStateCopy,
    templates: es.templates, editor: es.editor, terms: es.terms,
  },
  de: {
    A4LivePreview: de.A4LivePreview, A4LayoutGuide: de.A4LayoutGuide, A4ScaleControl: de.A4ScaleControl,
    ImageExportDialog: de.ImageExportDialog, ExplanationEditorDialog: de.ExplanationEditorDialog,
    a4PreviewText: de.a4PreviewText, footerText: de.footerText, officialStateCopy: de.officialStateCopy,
    templates: de.templates, editor: de.editor, terms: de.terms,
  },
  ja: {
    A4LivePreview: ja.A4LivePreview, A4LayoutGuide: ja.A4LayoutGuide, A4ScaleControl: ja.A4ScaleControl,
    ImageExportDialog: ja.ImageExportDialog, ExplanationEditorDialog: ja.ExplanationEditorDialog,
    a4PreviewText: ja.a4PreviewText, footerText: ja.footerText, officialStateCopy: ja.officialStateCopy,
    templates: ja.templates, editor: ja.editor, terms: ja.terms,
  },
  fr: {
    A4LivePreview: fr.A4LivePreview, A4LayoutGuide: fr.A4LayoutGuide, A4ScaleControl: fr.A4ScaleControl,
    ImageExportDialog: fr.ImageExportDialog, ExplanationEditorDialog: fr.ExplanationEditorDialog,
    a4PreviewText: fr.a4PreviewText, footerText: fr.footerText, officialStateCopy: fr.officialStateCopy,
    templates: fr.templates, editor: fr.editor, terms: fr.terms,
  },
  ko: {
    A4LivePreview: ko.A4LivePreview, A4LayoutGuide: ko.A4LayoutGuide, A4ScaleControl: ko.A4ScaleControl,
    ImageExportDialog: ko.ImageExportDialog, ExplanationEditorDialog: ko.ExplanationEditorDialog,
    a4PreviewText: ko.a4PreviewText, footerText: ko.footerText, officialStateCopy: ko.officialStateCopy,
    templates: ko.templates, editor: ko.editor, terms: ko.terms,
  },
  ru: {
    A4LivePreview: ru.A4LivePreview, A4LayoutGuide: ru.A4LayoutGuide, A4ScaleControl: ru.A4ScaleControl,
    ImageExportDialog: ru.ImageExportDialog, ExplanationEditorDialog: ru.ExplanationEditorDialog,
    a4PreviewText: ru.a4PreviewText, footerText: ru.footerText, officialStateCopy: ru.officialStateCopy,
    templates: ru.templates, editor: ru.editor, terms: ru.terms,
  },
  pl: {
    A4LivePreview: pl.A4LivePreview, A4LayoutGuide: pl.A4LayoutGuide, A4ScaleControl: pl.A4ScaleControl,
    ImageExportDialog: pl.ImageExportDialog, ExplanationEditorDialog: pl.ExplanationEditorDialog,
    a4PreviewText: pl.a4PreviewText, footerText: pl.footerText, officialStateCopy: pl.officialStateCopy,
    templates: pl.templates, editor: pl.editor, terms: pl.terms,
  },
  th: {
    A4LivePreview: th.A4LivePreview, A4LayoutGuide: th.A4LayoutGuide, A4ScaleControl: th.A4ScaleControl,
    ImageExportDialog: th.ImageExportDialog, ExplanationEditorDialog: th.ExplanationEditorDialog,
    a4PreviewText: th.a4PreviewText, footerText: th.footerText, officialStateCopy: th.officialStateCopy,
    templates: th.templates, editor: th.editor, terms: th.terms,
  },
  vi: {
    A4LivePreview: vi.A4LivePreview, A4LayoutGuide: vi.A4LayoutGuide, A4ScaleControl: vi.A4ScaleControl,
    ImageExportDialog: vi.ImageExportDialog, ExplanationEditorDialog: vi.ExplanationEditorDialog,
    a4PreviewText: vi.a4PreviewText, footerText: vi.footerText, officialStateCopy: vi.officialStateCopy,
    templates: vi.templates, editor: vi.editor, terms: vi.terms,
  },
};
