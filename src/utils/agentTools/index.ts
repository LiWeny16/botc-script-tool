import { getEditorGuide } from './editorGuide';
import {
  searchCharacters,
  addCharacter,
  removeCharacter,
  replaceCharacter,
  updateCharacter,
  reorderCharacters,
} from './characterTools';

import {
  getConfig, getLayout, headerLayout, updateTower,
  setConfig,
  getUiConfig,
  setUiConfig,
  setTheme,
  resetUiConfig,
  searchKnowledgeTool,
} from './configTools';

import {
  getScriptSummary,
  getScriptJson,
  updateTitleInfo,
  addSpecialRule,
  editSpecialRule,
  removeSpecialRule,
  manageSecondPage,
  getNightOrder,
  updateNightOrder,
  importJson,
  exportJson,
} from './scriptTools';

import {
  addCustomJinx,
  removeCustomJinx,
  updateJinx,
  listJinx,
} from './jinxTools';

export const READ_TOOLS = {
  search_characters: searchCharacters,
  search_knowledge: searchKnowledgeTool,
  get_script_summary: getScriptSummary,
  get_editor_guide: getEditorGuide,
  get_layout: getLayout,
  get_config: getConfig,
  get_ui_config: getUiConfig,
  get_night_order: getNightOrder,
  list_jinx: listJinx,
};

export const ALL_TOOLS = {
  ...READ_TOOLS,
  // A: Character CRUD
  add_character: addCharacter,
  remove_character: removeCharacter,
  replace_character: replaceCharacter,
  update_character: updateCharacter,
  // A2: Script metadata
  get_script_json: getScriptJson,
  update_title_info: updateTitleInfo,
  // B: Config & UI
  set_header_layout: headerLayout,
  update_tower: updateTower,
  set_config: setConfig,
  set_ui_config: setUiConfig,
  set_theme: setTheme,
  reset_ui_config: resetUiConfig,
  // D: Night Order
  update_night_order: updateNightOrder,
  // E: Jinx Management
  add_custom_jinx: addCustomJinx,
  remove_custom_jinx: removeCustomJinx,
  update_jinx: updateJinx,
  // F: Special Rules
  add_special_rule: addSpecialRule,
  edit_special_rule: editSpecialRule,
  remove_special_rule: removeSpecialRule,
  // G: Second Page & Reorder
  manage_second_page: manageSecondPage,
  reorder_characters: reorderCharacters,
  // H: Import/Export
  import_json: importJson,
  export_json: exportJson,
};

export type AgentToolName = keyof typeof ALL_TOOLS;
