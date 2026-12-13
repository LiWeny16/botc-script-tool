import { tool } from 'ai';
import { z } from 'zod';
import { configStore } from '../../stores/ConfigStore';
import { uiConfigStore } from '../../stores/UIConfigStore';
import { translations } from '../i18n';

// Read the same localized labels as InputPanel and UISettingsDrawer. Do not
// scrape arbitrary DOM, credentials, imported content or account information.
export function editorGuide() {
  const t = translations[configStore.language];
  const ui = uiConfigStore.config;
  return {
    settingsPath: [t['ui.adjustUI'], t['ui.settings'], t['ui.category.pageLayout']],
    layout: [
      [t['ui.enableTwoPageMode'], t['ui.twoPageModeDesc'], ui.enableTwoPageMode],
      [t['ui.enableStorytellerNightOrderSheet'], t['ui.enableStorytellerNightOrderSheetDesc'], ui.enableStorytellerNightOrderSheet],
    ],
    a4: { imageExportScalePercent: ui.a4ExportScale, range: [25, 85], scope: 'A4 layout guide and image export only. Browser print settings are manual.' },
    settingsSearch: t['ui.searchSettings'],
    sections: [t['ui.category.generalSettings'], t['ui.category.backgroundSettings'], t['ui.category.cardLayout'],
      t['ui.category.storytellerNightSheet'], t['ui.category.iconSize'], t['ui.category.fontSettings']],
    import: [t['input.uploadJson'], t['input.jsonLabel'], t['input.generateScript']],
    exportButtons: [t['input.exportJson'], t['input.exportPDF'], t['input.exportImage']],
    editing: [t['ui.dragHeaderTitle'], t['ui.dragHeaderRule'], t['ui.editNightOrderTitle'],
      t['input.officialIdParseMode'], t['input.officialIdParseModeWarning']],
    actions: 'Double-click a character to edit. Drag to reorder within a team. Night tracks are first and other only. Two-page mode and the storyteller sheet are independent. The user operates file pickers, printing, cloud, account and API settings.',
  };
}

export const getEditorGuide = tool({
  description: 'Actual localized site controls, settings paths, import, export, editing and page toggles. For editor help only.',
  inputSchema: z.object({}),
  execute: async () => editorGuide(),
});
