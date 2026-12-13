import { makeAutoObservable } from 'mobx';
import type { Script, Character, JinxBackground, NightAction } from '../types';
import { isSameCharacter } from '../data/utils/characterIdMapping';
import { findCharacterIndex, hasCharacterId, jsonEntryIds, matchesCharacterId } from '../data/utils/characterIdentity';
import { configStore } from './ConfigStore';
import { isRecord, loadCachedScriptData, normalizeTeamTitles, safeJsonParse, saveCachedScriptData } from '../utils/jsonSafety';
import { deepStripHtml } from '../utils/richTextEditorUtils';
import { NIGHT_ICON_IMAGES, OTHER_NIGHT_ICON_IMAGES } from '../utils/scriptGenerator';
import { siteText } from '../utils/siteText';
import { jinxBackgroundPair, normalizeJinxBackgroundColor, normalizeJinxBackgrounds } from '../utils/jinxBackgrounds';
import { normalizeIconOrnament, normalizeIconOrnaments } from '../utils/iconOrnament';

function appearanceMeta(json: unknown[], create: boolean, script?: Script | null) {
  let meta = json.find((entry): entry is Record<string, unknown> => isRecord(entry) && entry.id === '_meta');
  if (!meta && create) {
    meta = { id: '_meta', name: script?.title || 'Custom Script', author: script?.author || '' };
    json.unshift(meta);
  }
  return meta;
}

function writeIconOrnament(json: unknown[], oldId: unknown, newId: unknown, value: string | undefined, script?: Script | null) {
  const meta = appearanceMeta(json, value !== undefined && hasCharacterId(newId), script);
  if (!meta) return;
  const ornaments = normalizeIconOrnaments(meta.icon_ornaments) ?? Object.create(null) as Record<string, string>;
  for (const key of Object.keys(ornaments)) {
    if (matchesCharacterId(key, oldId) || matchesCharacterId(key, newId)) delete ornaments[key];
  }
  if (hasCharacterId(newId) && value !== undefined) ornaments[newId] = value;
  if (Object.keys(ornaments).length) meta.icon_ornaments = ornaments;
  else delete meta.icon_ornaments;
}

function writeJinxBackgrounds(json: unknown[], backgrounds: JinxBackground[], script?: Script | null) {
  const meta = appearanceMeta(json, backgrounds.length > 0, script);
  if (meta) {
    if (backgrounds.length) meta.jinx_backgrounds = backgrounds;
    else delete meta.jinx_backgrounds;
  }
}

function withoutJinxBackgroundCharacter(backgrounds: unknown, id: string): JinxBackground[] {
  return normalizeJinxBackgrounds(backgrounds).filter(entry => !matchesCharacterId(entry.character1, id) && !matchesCharacterId(entry.character2, id));
}

function renameJinxBackgroundCharacter(backgrounds: unknown, oldId: string, newId: string): JinxBackground[] {
  return normalizeJinxBackgrounds(normalizeJinxBackgrounds(backgrounds).map(entry => ({
    ...entry,
    character1: matchesCharacterId(entry.character1, oldId) ? newId : entry.character1,
    character2: matchesCharacterId(entry.character2, oldId) ? newId : entry.character2,
  })));
}

function renameJinxCharacter(jinx: Script['jinx'], oldName: string, newName: string): Script['jinx'] {
  if (oldName === newName) return jinx;
  const renamed: Script['jinx'] = Object.create(null);
  for (const [name, entries] of Object.entries(jinx)) {
    const nextName = name === oldName ? newName : name;
    renamed[nextName] = Object.assign(Object.create(null), renamed[nextName]);
    for (const [target, info] of Object.entries(entries)) renamed[nextName][target === oldName ? newName : target] = info;
  }
  return renamed;
}

function withoutJinxCharacter(jinx: Script['jinx'], name: string): Script['jinx'] {
  const remaining: Script['jinx'] = Object.create(null);
  for (const [source, entries] of Object.entries(jinx)) {
    if (source === name) continue;
    const targets = Object.entries(entries).filter(([target]) => target !== name);
    if (targets.length) remaining[source] = Object.fromEntries(targets);
  }
  return remaining;
}

class ScriptStore {
  script: Script | null = null;
  originalJson: string = ''; // Raw JSON input from user
  normalizedJson: string = ''; // Complete JSON after official data completion (used for export, sharing, etc.)
  customTitle: string = '';
  customAuthor: string = '';
  
  constructor() {
    makeAutoObservable(this);
    if (typeof window !== 'undefined' && window.location.pathname.endsWith('/export-render.html')) return;
    this.loadFromStorage();
  }

  /** Centralized safe parse of originalJson to array — replaces 12+ try/catch blocks */
  private safeParseOriginalJsonArray(): any[] {
    const parsed = safeJsonParse<unknown>(this.originalJson || '[]');
    if (!parsed.ok) {
      throw new Error(parsed.message);
    }
    if (!Array.isArray(parsed.value)) {
      throw new Error(siteText('jsonOriginalArray'));
    }
    return parsed.value;
  }

  // Set script data
  setScript(script: Script | null) {
    // Before setting, try to parse _meta.name_en from originalJson and store in script (does not affect default title)
    if (script) {
      try {
        const meta = this.safeParseOriginalJsonArray().find((it: any) => it && it.id === '_meta');
        const nameEn = meta && (meta.name_en || meta.nameEn);
        if (typeof nameEn === 'string' && nameEn.trim()) {
          (script as any).titleEn = nameEn.trim();
        }
      } catch {
        // Non-critical: keep going even if originalJson is unparseable
      }
    }
    this.script = script;
    // Also generate normalized JSON
    if (script) {
      this.generateNormalizedJson(script);
    }
    this.saveToStorage();
  }

  // Generate complete normalized JSON from Script object
  private generateNormalizedJson(script: Script) {
    try {
      const jsonArray: any[] = [];
      let originalArray: any[] = [];
      try {
        originalArray = this.safeParseOriginalJsonArray();
      } catch { /* keep empty */ }

      // 1. Add _meta
      const originalMeta = originalArray.find((item: any) => item && typeof item === 'object' && !Array.isArray(item) && item.id === '_meta');
      const meta: any = {
        id: '_meta',
        name: script.title,
        author: script.author || '',
      };
      // These official fields are not edited by this app. Preserve them in
      // the normalized export without restoring other cleared editor fields.
      for (const key of ['firstNight', 'otherNight', 'bootlegger', 'hideTitle', 'almanac', 'background']) {
        if (originalMeta && Object.hasOwn(originalMeta, key)) meta[key] = originalMeta[key];
      }
      const teamTitles = normalizeTeamTitles(Object.hasOwn(script, 'teamTitles') ? script.teamTitles : undefined);
      if (teamTitles) meta.team_titles = teamTitles;
      const jinxBackgrounds = normalizeJinxBackgrounds(script.jinxBackgrounds);
      if (jinxBackgrounds.length) meta.jinx_backgrounds = jinxBackgrounds;
      const iconOrnaments: Record<string, string> = Object.create(null);
      for (const character of script.all) {
        const ornament = normalizeIconOrnament(character.iconOrnament);
        if (hasCharacterId(character.id) && ornament !== undefined) iconOrnaments[character.id] = ornament;
      }
      if (Object.keys(iconOrnaments).length) meta.icon_ornaments = iconOrnaments;
      if (script.footerComponents?.length) meta.footer_components = script.footerComponents;
      if (script.footerDefaultsVersion !== undefined) meta.footer_defaults_version = script.footerDefaultsVersion;
      if (script.footerLayoutVersion !== undefined) meta.footer_layout_version = script.footerLayoutVersion;
      if (script.sideFirstNightTitle) meta.side_first_night_title = script.sideFirstNightTitle;
      if (script.sideOtherNightTitle) meta.side_other_night_title = script.sideOtherNightTitle;
      if (script.authorImage) meta.authorImage = script.authorImage;
      if ((script as any).titleEn) meta.name_en = (script as any).titleEn;
      if (script.titleImage) meta.titleImage = script.titleImage;
      if (script.titleImageSize) meta.titleImageSize = script.titleImageSize;
      if (script.useTitleImage !== undefined) meta.use_title_image = script.useTitleImage;
      if (script.showTitleFlourish !== undefined) meta.show_title_flourish = script.showTitleFlourish;
      if (script.titleFlourishScale !== undefined) meta.title_flourish_scale = script.titleFlourishScale;
      if (script.playerCount) meta.playerCount = script.playerCount;
      if ((script as any).textAlignment && (script as any).textAlignment !== 'center') {
        meta.text_alignment = (script as any).textAlignment;
      }
      if (script.authorAlignment) meta.author_alignment = script.authorAlignment;
      
      // Second page configuration
      if (script.secondPageTitle !== undefined) meta.second_page_title = script.secondPageTitle;
      if (script.storytellerFirstNight !== undefined) meta.storyteller_first_night_title = script.storytellerFirstNight;
      if (script.storytellerOtherNight !== undefined) meta.storyteller_other_night_title = script.storytellerOtherNight;
      if (script.storytellerOtherNightTitleImage) meta.storyteller_other_night_title_image = script.storytellerOtherNightTitleImage;
      if (script.useStorytellerOtherNightTitleImage !== undefined) meta.use_storyteller_other_night_title_image = script.useStorytellerOtherNightTitleImage;
      if(script.storytellerFirstNightTitleImage) meta.storyteller_first_night_title_image = script.storytellerFirstNightTitleImage;
      if(script.useStorytellerFirstNightTitleImage !== undefined) meta.use_storyteller_first_night_title_image = script.useStorytellerFirstNightTitleImage;
      if (script.storytellerFirstNightTitleImageSize) meta.storyteller_first_night_title_image_size = script.storytellerFirstNightTitleImageSize;
      if (script.storytellerOtherNightTitleImageSize) meta.storyteller_other_night_title_image_size = script.storytellerOtherNightTitleImageSize;
      if (script.secondPageTitleText) meta.second_page_title_text = script.secondPageTitleText;
      if (script.secondPageTitleImage) meta.second_page_title_image = script.secondPageTitleImage;
      if (script.secondPageTitleFontSize) meta.second_page_title_font_size = script.secondPageTitleFontSize;
      if (script.secondPageTitleImageSize) meta.second_page_title_image_size = script.secondPageTitleImageSize;
      if (script.useSecondPageTitleImage !== undefined) meta.use_second_page_title_image = script.useSecondPageTitleImage;
      if (script.secondPagePplTable1 !== undefined) meta.second_page_ppl_table1 = script.secondPagePplTable1;
      if (script.secondPagePplTable2 !== undefined) meta.second_page_ppl_table2 = script.secondPagePplTable2;
      if (script.secondPageOrder && script.secondPageOrder.length > 0) {
        meta.second_page_order = script.secondPageOrder.join(' ');
      }
      if (script.columnLeftCount && Object.keys(script.columnLeftCount).length > 0) {
        meta.column_left_count = script.columnLeftCount;
      }

      // Night order icon indexes (NIGHT / MINION INFO / DEMON INFO) — persist drag positions
      const getIconIndexes = (images: string[], source: NightAction[]) => {
        const indexes = images.map(img => source.find(a => a.image === img)?.index);
        return indexes.some(v => v !== undefined) ? indexes : undefined;
      };
      const firstnightIcons = getIconIndexes(NIGHT_ICON_IMAGES, script.firstnight || []);
      if (firstnightIcons) meta.firstnight_icons = firstnightIcons;
      const othernightIcons = getIconIndexes(OTHER_NIGHT_ICON_IMAGES, script.othernight || []);
      if (othernightIcons) meta.othernight_icons = othernightIcons;

      // state and status (extracted from specialRules)
      const stateRules: any[] = [];
      const statusRules: any[] = [];
      
      if (script.specialRules && script.specialRules.length > 0) {
        script.specialRules.forEach(rule => {
          if (rule.sourceType === 'state') {
            stateRules.push({
              stateName: rule.title,
              stateDescription: rule.content,
              ...(rule.footerPage ? { footer_page: rule.footerPage } : {}),
            });
          } else if (rule.sourceType === 'status') {
            statusRules.push({
              name: rule.title,
              skill: rule.content,
              ...(rule.footerPage ? { footer_page: rule.footerPage } : {}),
            });
          }
        });
      }
      
      // Also check secondPageRules
      if (script.secondPageRules && script.secondPageRules.length > 0) {
        script.secondPageRules.forEach(rule => {
          if (rule.sourceType === 'state' && !stateRules.some(s => s.stateName === rule.title)) {
            stateRules.push({
              stateName: rule.title,
              stateDescription: rule.content,
              ...(rule.footerPage ? { footer_page: rule.footerPage } : {}),
            });
          } else if (rule.sourceType === 'status' && !statusRules.some(s => s.name === rule.title)) {
            statusRules.push({
              name: rule.title,
              skill: rule.content,
              ...(rule.footerPage ? { footer_page: rule.footerPage } : {}),
            });
          }
        });
      }

      if (stateRules.length > 0) meta.state = stateRules;
      if (statusRules.length > 0) meta.status = statusRules;

      jsonArray.push(meta);

      // Helper: find original JSON entry for a character ID
      const findOrig = (charId: string) => originalArray?.find((item: any) => {
        if (typeof item === 'string') return isSameCharacter(item, charId);
        if (!item || item.id === '_meta') return false;
        return isSameCharacter(item.id, charId);
      });

      // 2. Add all characters (using script.all to maintain order)
      script.all.forEach(character => {
        const charJson: any = {
          id: character.id,
          name: character.name,
          ability: character.ability,
          team: character.team,
          image: character.image,
        };

        // Add optional fields
        if (character.firstNight) charJson.firstNight = character.firstNight;
        if (character.otherNight) charJson.otherNight = character.otherNight;
        if (character.firstNightReminder) charJson.firstNightReminder = character.firstNightReminder;
        if (character.otherNightReminder) charJson.otherNightReminder = character.otherNightReminder;
        if (character.reminders && character.reminders.length > 0) charJson.reminders = character.reminders;
        if (character.remindersGlobal && character.remindersGlobal.length > 0) charJson.remindersGlobal = character.remindersGlobal;
        if (character.setup) charJson.setup = character.setup;
        const ornament = normalizeIconOrnament(character.iconOrnament);
        if (!hasCharacterId(character.id) && ornament !== undefined) charJson.iconOrnament = ornament;

        // Copy inline jinxes from original JSON (Dante's Code format: jinxes inside character object)
        const origItem = findOrig(character.id);
        if (origItem && typeof origItem === 'object' && origItem.jinxes && Array.isArray(origItem.jinxes) && origItem.jinxes.length > 0) {
          charJson.jinxes = origItem.jinxes;
        }

        jsonArray.push(charJson);
      });

      // 3. Extract jinx rules from originalJson (both legacy team:'a jinxed' and inline)
      try {
        // Legacy format: team === 'a jinxed' entries
        const legacyJinxItems = originalArray.filter((item: any) => {
          const itemObj = typeof item === 'string' ? { id: item } : item;
          return itemObj.team === 'a jinxed';
        });
        legacyJinxItems.forEach((item: any) => jsonArray.push(item));
      } catch (error) {
        console.warn('Failed to extract jinx rules:', error);
      }

      // 4. Add special rules
      if (script.specialRules && script.specialRules.length > 0) {
        script.specialRules.forEach(rule => {
          if (rule.sourceType === 'special_rule') {
            jsonArray.push({
              id: rule.id,
              team: 'special_rule',
              title: rule.title,
              content: rule.content,
              ...(rule.rules?.length ? { rules: rule.rules } : {}),
            });
          }
        });
      }

      const cleanedArray = deepStripHtml(jsonArray);
      this.normalizedJson = JSON.stringify(cleanedArray, null, 2);
      console.log('Normalized JSON generated');
    } catch (error) {
      console.error('Failed to generate normalized JSON:', error);
      // If generation fails, use original JSON as backup
      this.normalizedJson = this.originalJson;
    }
  }

  // Set original JSON
  setOriginalJson(json: string) {
    this.originalJson = json;
    this.saveToStorage();
  }

  // Set custom title
  setCustomTitle(title: string) {
    this.customTitle = title;
    this.saveToStorage();
  }

  // Set custom author
  setCustomAuthor(author: string) {
    this.customAuthor = author;
    this.saveToStorage();
  }

  // Batch update data
  updateScript(data: {
    script?: Script | null;
    originalJson?: string;
    customTitle?: string;
    customAuthor?: string;
  }) {
    if (data.script !== undefined) this.script = data.script;
    if (data.originalJson !== undefined) this.originalJson = data.originalJson;
    if (data.customTitle !== undefined) this.customTitle = data.customTitle;
    if (data.customAuthor !== undefined) this.customAuthor = data.customAuthor;
    if (data.script) this.generateNormalizedJson(data.script);
    this.saveToStorage();
  }

  // Update character info
  updateCharacter(characterId: string, updates: Partial<Character>, targetHint?: Character | null) {
    if (!this.script) return;

    // The id is the identity key for everything else (official dictionary lookup,
    // drag & drop, jinx/night-order matching, JSON round-trip). A rename is allowed,
    // but an empty id or a collision would make every later lookup ambiguous, so such
    // a change is dropped while the rest of the edit is still applied.
    const effectiveUpdates = { ...this.sanitizeCharacterIdChange(characterId, updates) };
    if (Object.hasOwn(effectiveUpdates, 'iconOrnament') && effectiveUpdates.iconOrnament !== undefined) {
      const ornament = normalizeIconOrnament(effectiveUpdates.iconOrnament);
      if (ornament === undefined) delete effectiveUpdates.iconOrnament;
      else effectiveUpdates.iconOrnament = ornament;
    }
    if (!Object.keys(effectiveUpdates).length) return;

    console.log('ScriptStore.updateCharacter called:', {
      characterId,
      updates: effectiveUpdates,
      hasReminders: 'reminders' in effectiveUpdates,
      remindersValue: effectiveUpdates.reminders,
    });

    // Create new script object to avoid directly modifying observable
    const updatedScript = { ...this.script };
    let updated = false;
    let targetCharacter: Character | null = null;
    let foundTeam: string | null = null;
    let targetIdlessOccurrence = 0;

    // Find the character to update (should only exist in one team).
    // `findCharacterIndex` matches the live object first, then the exact id, then the
    // normalized id, and never falls back to `undefined === undefined`.
    for (const team of Object.keys(updatedScript.characters)) {
      const teamCharacters = updatedScript.characters[team];
      if (!hasCharacterId(characterId) && targetHint && targetHint.team !== team) continue;
      let charIndex = findCharacterIndex(teamCharacters, targetHint ?? characterId);
      if (!hasCharacterId(characterId) && targetHint && !teamCharacters.includes(targetHint)) {
        charIndex = teamCharacters.findIndex(item => !hasCharacterId(item.id) && item.name === targetHint.name);
      }
      if (charIndex !== -1) {
        if (targetCharacter) {
          // If a character was already found, duplicate ID detected — this is a problem
          console.warn(`Duplicate character ID found: ${characterId}, exists in both team ${foundTeam} and ${team}`);
          continue; // Skip duplicate character
        }

        targetCharacter = updatedScript.characters[team][charIndex];
        foundTeam = team;
        if (!hasCharacterId(characterId)) {
          targetIdlessOccurrence = teamCharacters.slice(0, charIndex).filter(item =>
            !hasCharacterId(item.id) && item.name === targetCharacter?.name,
          ).length;
        }

        // Create updated character
        const updatedCharacter = {
          ...targetCharacter,
          ...effectiveUpdates,
        };

        // Check if character needs to move to a different team
        if (effectiveUpdates.team && effectiveUpdates.team !== team) {
          // Remove from original team
          updatedScript.characters = {
            ...updatedScript.characters,
            [team]: updatedScript.characters[team].filter((_, index) => index !== charIndex)
          };

          // If original team is empty, delete the team
          if (updatedScript.characters[team].length === 0) {
            const { [team]: removed, ...rest } = updatedScript.characters;
            updatedScript.characters = rest as typeof updatedScript.characters;
          }

          // Add to new team
          if (!updatedScript.characters[effectiveUpdates.team]) {
            updatedScript.characters[effectiveUpdates.team] = [];
          }
          updatedScript.characters = {
            ...updatedScript.characters,
            [effectiveUpdates.team]: [...updatedScript.characters[effectiveUpdates.team], updatedCharacter]
          };
        } else {
          // Update within the same team
          updatedScript.characters = {
            ...updatedScript.characters,
            [team]: updatedScript.characters[team].map((c, index) =>
              index === charIndex ? updatedCharacter : c
            )
          };
        }

        updated = true;
        break; // Exit loop after finding character
      }
    }

    // Update character in all array
    if (targetCharacter && updated) {
      const allIndex = hasCharacterId(characterId)
        ? findCharacterIndex(updatedScript.all, targetHint ?? characterId)
        : updatedScript.all.reduce((found, item, index) => {
          if (found.index !== -1 || hasCharacterId(item.id) || item.name !== targetCharacter?.name || item.team !== targetCharacter?.team) return found;
          return found.count === targetIdlessOccurrence ? { index, count: found.count } : { index: -1, count: found.count + 1 };
        }, { index: -1, count: 0 }).index;
      if (allIndex !== -1) {
        updatedScript.all = [...updatedScript.all];
        updatedScript.all[allIndex] = {
          ...targetCharacter,
          ...effectiveUpdates,
        };
      }
    }

    if (updated) {
      if (targetCharacter && typeof effectiveUpdates.name === 'string') {
        updatedScript.jinx = renameJinxCharacter(updatedScript.jinx, targetCharacter.name, effectiveUpdates.name);
      }
      if (effectiveUpdates.id && hasCharacterId(characterId)) {
        const backgrounds = renameJinxBackgroundCharacter(updatedScript.jinxBackgrounds, characterId, effectiveUpdates.id);
        updatedScript.jinxBackgrounds = backgrounds.length ? backgrounds : undefined;
      }
      this.setScript(updatedScript);
      console.log('ScriptStore - Character updated successfully, preparing JSON sync:', {
        characterId,
        updatedCharacter: updatedScript.all.find(c => isSameCharacter(c.id, characterId)),
      });
      // Use the new precise update method
      this.updateCharacterInJson(characterId, effectiveUpdates, targetCharacter, targetIdlessOccurrence);
      // The normalized export must see rewritten inline jinx references and
      // metadata before an immediate export, not the previous source JSON.
      this.generateNormalizedJson(updatedScript);
      this.saveToStorage();
    } else {
      console.log('Character to update not found:', characterId);
    }
  }

  /**
   * Predicate for "this entry is the character the user acted on".
   * With an id: exact/normalized id match (covers duplicated + known id aliases).
   * Without an id: object reference, then the unique (name, team) pair — because
   * `undefined === undefined` would otherwise match every id-less character at once.
   */
  private isSameCharacterEntry(candidate: Character, character: Character): boolean {
    if (hasCharacterId(character.id)) return matchesCharacterId(candidate.id, character.id);
    return candidate === character ||
      (candidate.name === character.name && candidate.team === character.team);
  }

  /**
   * Validates a requested character-id change (rename). Returns updates without `id`
   * when the new id is empty, malformed, or already taken by another character.
   */
  private sanitizeCharacterIdChange(characterId: string, updates: Partial<Character>): Partial<Character> {
    if (updates.id === undefined) return updates;

    const requested = typeof updates.id === 'string' ? updates.id.trim() : '';
    const { id: _ignoredId, ...rest } = updates;

    if (requested === characterId) return rest;

    const others = (this.script?.all ?? []).filter(c => c.id !== characterId);
    const collides = !requested || !/^[\w:.-]+$/.test(requested) ||
      others.some(c => String(c.id) === requested || isSameCharacter(String(c.id), requested));

    if (collides) {
      console.warn('Rejected character id change:', { from: characterId, to: updates.id });
      return rest;
    }

    return { ...rest, id: requested };
  }

  // Update night order icon (NIGHT / MINION INFO / DEMON INFO) index directly.
  // These special icons are not characters, so they are stored in the night action array.
  updateNightOrderIconIndex(nightType: 'first' | 'other', image: string, index: number) {
    if (!this.script) return;
    const key = nightType === 'first' ? 'firstnight' : 'othernight';
    const actions = [...this.script[key]].map(a =>
      a.image === image ? { ...a, index } : a
    );
    actions.sort((a, b) => a.index - b.index);
    const updatedScript = {
      ...this.script,
      [key]: actions,
    };
    this.setScript(updatedScript);
    this.updateNightOrderIconsInJson(nightType);
  }

  // Persist night-order icon indexes to _meta so they survive regeneration / reload
  private updateNightOrderIconsInJson(nightType: 'first' | 'other') {
    try {
      const jsonArray = this.safeParseOriginalJsonArray();
      const meta = jsonArray.find((it: any) => it && it.id === '_meta');
      if (!meta) return;

      const key = nightType === 'first' ? 'firstnight' : 'othernight';
      const iconImages = nightType === 'first' ? NIGHT_ICON_IMAGES : OTHER_NIGHT_ICON_IMAGES;
      const field = nightType === 'first' ? 'firstnight_icons' : 'othernight_icons';
      const actions = this.script?.[key] || [];

      meta[field] = iconImages.map(img => {
        const action = actions.find(a => a.image === img);
        return action ? action.index : 0;
      });

      this.setOriginalJson(JSON.stringify(jsonArray, null, 2));
    } catch (error) {
      console.error('Failed to persist night order icon indexes:', error);
    }
  }

  /**
   * Reorder one team from the ordered character objects.
   *
   * Taking the live objects (instead of ids) keeps the operation exact for characters
   * that have no id or share a duplicated/normalized id: ids cannot distinguish them,
   * so routing the new order through ids used to swap or drop the wrong card.
   */
  reorderCharacters(team: string, newOrder: readonly Character[], columnLeftCount?: number) {
    if (!this.script) return;

    const teamCharacters = this.script.characters[team] || [];
    if (newOrder.length !== teamCharacters.length) return;

    const pool = [...teamCharacters];
    const reorderedTeamCharacters: Character[] = [];
    for (const character of newOrder) {
      let index = pool.indexOf(character);
      if (index === -1) index = findCharacterIndex(pool, character?.id);
      if (index === -1) return; // unknown character — leave the script untouched
      reorderedTeamCharacters.push(pool.splice(index, 1)[0]);
    }
    if (pool.length > 0) return;

    const updatedScript: Script = {
      ...this.script,
      characters: {
        ...this.script.characters,
        [team]: reorderedTeamCharacters,
      },
    };

    if (columnLeftCount !== undefined) {
      const nextColumnLeftCount = { ...this.script.columnLeftCount };
      const defaultLeftCount = Math.ceil(reorderedTeamCharacters.length / 2);

      if (columnLeftCount === defaultLeftCount) {
        delete nextColumnLeftCount[team];
      } else {
        nextColumnLeftCount[team] = columnLeftCount;
      }

      updatedScript.columnLeftCount = Object.keys(nextColumnLeftCount).length > 0
        ? nextColumnLeftCount
        : undefined;
    }

    // Rebuild all array to maintain consistency
    const newAllArray: Character[] = [];
    Object.values(updatedScript.characters).forEach(teamCharacters => {
      newAllArray.push(...teamCharacters);
    });
    updatedScript.all = newAllArray;

    this.setScript(updatedScript);
    // Use the new reorder method (preserves original format)
    this.reorderCharactersInJson(updatedScript.all, updatedScript.columnLeftCount);
  }

  // Set per-team left column character count for asymmetric 2-col layout
  setColumnLeftCount(team: string, count: number) {
    if (!this.script) return;
    const updatedScript = {
      ...this.script,
      columnLeftCount: {
        ...this.script.columnLeftCount,
        [team]: count,
      },
    };
    this.setScript(updatedScript);
  }

  // Change only the displayed team heading, without changing character teams.
  setTeamTitle(team: string, title: string): void {
    if (!this.script || typeof team !== 'string' || !team || typeof title !== 'string') return;

    try {
      // An empty input may be an unfinished edit, not a request to replace
      // the current script with an empty array.
      if (!this.originalJson.trim()) throw new Error(siteText('jsonEmpty'));
      const json = this.safeParseOriginalJsonArray();
      const titles: Record<string, string> = normalizeTeamTitles(
        Object.hasOwn(this.script, 'teamTitles') ? this.script.teamTitles : undefined,
      ) ?? Object.create(null);
      const trimmedTitle = title.trim();
      if (trimmedTitle) titles[team] = trimmedTitle;
      else delete titles[team];

      const teamTitles = Object.keys(titles).length ? titles : undefined;
      let meta = json.find((entry: any) => entry && typeof entry === 'object' && !Array.isArray(entry) && entry.id === '_meta');
      if (!meta && teamTitles) {
        meta = { id: '_meta', name: this.script.title?.trim() ? this.script.title : 'Custom Script' };
        json.unshift(meta);
      }
      if (meta) {
        if (teamTitles) meta.team_titles = teamTitles;
        else delete meta.team_titles;
      }

      // Write the source first: setScript regenerates normalized JSON from it.
      this.originalJson = JSON.stringify(json, null, 2);
      this.setScript({ ...this.script, teamTitles });
    } catch (error) {
      // Never replace an invalid, potentially in-progress JSON edit.
      console.error('Failed to save team title:', error);
    }
  }

  // Set author avatar image (base64 data URL)
  setAuthorImage(image: string) {
    if (!this.script) return;
    this.setScript({ ...this.script, authorImage: image });
  }

  // Add character to script
  addCharacter(character: Character) {
    if (!this.script) return false;
    if (character.iconOrnament !== undefined && normalizeIconOrnament(character.iconOrnament) === undefined) {
      character = { ...character, iconOrnament: undefined };
    }

    const updatedScript = { ...this.script };

    // Check if character already exists (an id-less character is never a duplicate)
    const exists = hasCharacterId(character.id) &&
      updatedScript.all.some(c => matchesCharacterId(c.id, character.id));
    if (exists) {
      return false; // Return false to indicate character already exists
    }

    // Add to corresponding team
    if (!updatedScript.characters[character.team]) {
      updatedScript.characters[character.team] = [];
    }
    updatedScript.characters = {
      ...updatedScript.characters,
      [character.team]: [...updatedScript.characters[character.team], character]
    };

    // Add to all array
    updatedScript.all = [...updatedScript.all, character];

    this.setScript(updatedScript);
    // Use the new precise add method
    this.addCharacterToJson(character);
    return true; // Return true to indicate add succeeded
  }

  // Remove character from script
  removeCharacter(character: Character) {
    if (!this.script) return;

    const updatedScript = { ...this.script };

    // Remove from corresponding team
    if (updatedScript.characters[character.team]) {
      updatedScript.characters = {
        ...updatedScript.characters,
        [character.team]: updatedScript.characters[character.team].filter(c => !this.isSameCharacterEntry(c, character))
      };

      // If team is empty, delete the team
      if (updatedScript.characters[character.team].length === 0) {
        const { [character.team]: removed, ...rest } = updatedScript.characters;
        updatedScript.characters = rest as typeof updatedScript.characters;
      }
    }

    // Remove from all array
    updatedScript.all = updatedScript.all.filter(c => !this.isSameCharacterEntry(c, character));
    if (!updatedScript.all.some(c => c.name === character.name)) updatedScript.jinx = withoutJinxCharacter(updatedScript.jinx, character.name);

    if (hasCharacterId(character.id)) {
      const backgrounds = withoutJinxBackgroundCharacter(updatedScript.jinxBackgrounds, character.id);
      updatedScript.jinxBackgrounds = backgrounds.length ? backgrounds : undefined;
    }

    this.setScript(updatedScript);
    // Use the new precise delete method
    this.removeCharacterFromJson(character);
  }

  // Replace character (preserving original position)
  replaceCharacter(oldCharacter: Character, newCharacter: Character) {
    if (!this.script) return false;
    if (newCharacter.iconOrnament !== undefined && normalizeIconOrnament(newCharacter.iconOrnament) === undefined) {
      newCharacter = { ...newCharacter, iconOrnament: undefined };
    }

    const updatedScript = { ...this.script };
    
    // Check if new character already exists (unless it's the one being replaced).
    // A character without an id can never collide.
    const exists = hasCharacterId(newCharacter.id) && updatedScript.all.some(
      c => matchesCharacterId(c.id, newCharacter.id) && !this.isSameCharacterEntry(c, oldCharacter),
    );
    if (exists) {
      return false; // Return false to indicate new character already exists
    }

    // Find old character's index in all array
    const allIndex = findCharacterIndex(updatedScript.all, oldCharacter);
    if (allIndex === -1) {
      return false; // Old character does not exist
    }

    // Replace in all array (preserving position)
    updatedScript.all = [...updatedScript.all];
    updatedScript.all[allIndex] = newCharacter;
    if (hasCharacterId(oldCharacter.id) && !matchesCharacterId(oldCharacter.id, newCharacter.id)) {
      if (!updatedScript.all.some(c => c.name === oldCharacter.name)) updatedScript.jinx = withoutJinxCharacter(updatedScript.jinx, oldCharacter.name);
      const backgrounds = withoutJinxBackgroundCharacter(updatedScript.jinxBackgrounds, oldCharacter.id);
      updatedScript.jinxBackgrounds = backgrounds.length ? backgrounds : undefined;
    } else if (oldCharacter.name !== newCharacter.name) {
      updatedScript.jinx = renameJinxCharacter(updatedScript.jinx, oldCharacter.name, newCharacter.name);
    }

    // Keep the card's slot on same-team replacements, including after a drag.
    let insertionIndex = updatedScript.characters[newCharacter.team]?.length ?? 0;
    // 1. Remove old character from old team
    if (updatedScript.characters[oldCharacter.team]) {
      const oldTeamIndex = findCharacterIndex(updatedScript.characters[oldCharacter.team], oldCharacter);
      if (oldTeamIndex !== -1) {
        if (oldCharacter.team === newCharacter.team) insertionIndex = oldTeamIndex;
        updatedScript.characters = {
          ...updatedScript.characters,
          [oldCharacter.team]: updatedScript.characters[oldCharacter.team].filter(
            c => !this.isSameCharacterEntry(c, oldCharacter),
          ),
        };
        
        // If old team is empty, delete the team
        if (updatedScript.characters[oldCharacter.team].length === 0) {
          const { [oldCharacter.team]: removed, ...rest } = updatedScript.characters;
          updatedScript.characters = rest as typeof updatedScript.characters;
        }
      }
    }

    // 2. Add to new team
    const nextTeam = [...(updatedScript.characters[newCharacter.team] ?? [])];
    nextTeam.splice(insertionIndex, 0, newCharacter);
    updatedScript.characters = {
      ...updatedScript.characters,
      [newCharacter.team]: nextTeam
    };

    this.setScript(updatedScript);
    // Use the new precise replace method
    this.replaceCharacterInJson(oldCharacter, newCharacter);
    return true; // Return true to indicate replace succeeded
  }

  // Update title info
  updateTitleInfo(data: {
    title?: string;
    titleImage?: string;
    titleImageSize?: number;
    useTitleImage?: boolean;
    showTitleFlourish?: boolean;
    titleFlourishScale?: number;
    sideFirstNightTitle?: string;
    sideOtherNightTitle?: string;
    author?: string;
    playerCount?: string;
    textAlignment?: 'left' | 'center' | 'right';
    authorAlignment?: 'left' | 'center' | 'right';
    secondPageTitleText?: string;
    secondPageTitleImage?: string;
    secondPageTitleFontSize?: number;
    secondPageTitleImageSize?: number;
    useSecondPageTitleImage?: boolean;  
    storytellerFirstNight?: string;
    storytellerOtherNight?: string;
    storytellerFirstNightTitleImage?: string;
    storytellerOtherNightTitleImage?: string;
    useStorytellerFirstNightTitleImage?: boolean;
    useStorytellerOtherNightTitleImage?: boolean;
    storytellerFirstNightTitleImageSize?: number;
    storytellerOtherNightTitleImageSize?: number;
  }) {
    if (!this.script) return;

    const updatedScript = { ...this.script };
    
    if (data.title !== undefined) updatedScript.title = data.title;
    
    // Handle titleImage: if undefined or empty string, delete the field
    if ('titleImage' in data) {
      if (data.titleImage) {
        updatedScript.titleImage = data.titleImage;
      } else {
        delete updatedScript.titleImage;
      }
    }
    
    if (data.titleImageSize !== undefined) {
      updatedScript.titleImageSize = data.titleImageSize;
    }
    
    if (data.useTitleImage !== undefined) {
      updatedScript.useTitleImage = data.useTitleImage;
    }

    if (data.showTitleFlourish !== undefined) {
      updatedScript.showTitleFlourish = data.showTitleFlourish;
    }
    if (data.titleFlourishScale !== undefined) updatedScript.titleFlourishScale = data.titleFlourishScale;
    if (data.sideFirstNightTitle !== undefined) updatedScript.sideFirstNightTitle = data.sideFirstNightTitle;
    if (data.sideOtherNightTitle !== undefined) updatedScript.sideOtherNightTitle = data.sideOtherNightTitle;

    if (data.author !== undefined) updatedScript.author = data.author;
    if (data.playerCount !== undefined) updatedScript.playerCount = data.playerCount;
    if (data.textAlignment !== undefined) (updatedScript as any).textAlignment = data.textAlignment;
    if (data.authorAlignment !== undefined) (updatedScript as any).authorAlignment = data.authorAlignment;

    if (data.storytellerFirstNight !== undefined) {
      updatedScript.storytellerFirstNight = data.storytellerFirstNight;
    }
    if (data.storytellerOtherNight !== undefined) {
      updatedScript.storytellerOtherNight = data.storytellerOtherNight;
    }
    if (data.storytellerFirstNightTitleImage !== undefined) {
      updatedScript.storytellerFirstNightTitleImage = data.storytellerFirstNightTitleImage;
    }
    if (data.storytellerOtherNightTitleImage !== undefined) {
      updatedScript.storytellerOtherNightTitleImage = data.storytellerOtherNightTitleImage;
    }
    if (data.useStorytellerFirstNightTitleImage !== undefined) {
      updatedScript.useStorytellerFirstNightTitleImage = data.useStorytellerFirstNightTitleImage;
    }
    if (data.useStorytellerOtherNightTitleImage !== undefined) {
      updatedScript.useStorytellerOtherNightTitleImage = data.useStorytellerOtherNightTitleImage;
    }
    if (data.storytellerFirstNightTitleImageSize !== undefined) {
      updatedScript.storytellerFirstNightTitleImageSize = data.storytellerFirstNightTitleImageSize;
    }
    if (data.storytellerOtherNightTitleImageSize !== undefined) {
      updatedScript.storytellerOtherNightTitleImageSize = data.storytellerOtherNightTitleImageSize;
    }

    // Update second page title config
    if (data.secondPageTitleText !== undefined) {
      updatedScript.secondPageTitleText = data.secondPageTitleText;
    }
    if ('secondPageTitleImage' in data) {
      if (data.secondPageTitleImage) {
        updatedScript.secondPageTitleImage = data.secondPageTitleImage;
      } else {
        delete updatedScript.secondPageTitleImage;
      }
    }
    if (data.secondPageTitleFontSize !== undefined) {
      updatedScript.secondPageTitleFontSize = data.secondPageTitleFontSize;
    }
    if (data.secondPageTitleImageSize !== undefined) {
      updatedScript.secondPageTitleImageSize = data.secondPageTitleImageSize;
    }
    if (data.useSecondPageTitleImage !== undefined) {
      updatedScript.useSecondPageTitleImage = data.useSecondPageTitleImage;
    }
    this.setScript(updatedScript);
    this.syncTitleInfoToJson(data);
  }

  // Add second page component
  addSecondPageComponent(componentType: 'title' | 'ppl_table1' | 'ppl_table2') {
    if (!this.script) return;

    const updatedScript = { ...this.script };
    
    switch (componentType) {
      case 'title':
        updatedScript.secondPageTitle = true;
        break;
      case 'ppl_table1':
        updatedScript.secondPagePplTable1 = true;
        break;
      case 'ppl_table2':
        updatedScript.secondPagePplTable2 = true;
        break;
    }

    this.setScript(updatedScript);
    this.syncSecondPageComponentToJson(componentType, true);
  }

  // Remove second page component
  removeSecondPageComponent(componentType: 'title' | 'ppl_table1' | 'ppl_table2') {
    if (!this.script) return;

    const updatedScript = { ...this.script };
    
    switch (componentType) {
      case 'title':
        updatedScript.secondPageTitle = false;
        break;
      case 'ppl_table1':
        updatedScript.secondPagePplTable1 = false;
        break;
      case 'ppl_table2':
        updatedScript.secondPagePplTable2 = false;
        break;
    }

    this.setScript(updatedScript);
    this.syncSecondPageComponentToJson(componentType, false);
  }

  // Update special rule
  setFooterComponents(footerComponents: Script['footerComponents']) {
    if (!this.script) return;
    try {
      const json = this.safeParseOriginalJsonArray();
      let meta = json.find((entry: any) => entry && typeof entry === 'object' && entry.id === '_meta');
      if (!meta) { meta = { id: '_meta' }; json.unshift(meta); }
      if (footerComponents?.length) meta.footer_components = footerComponents;
      else delete meta.footer_components;
      this.originalJson = JSON.stringify(json, null, 2);
      this.setScript({ ...this.script, footerComponents });
    } catch (error) {
      console.error('Failed to save footer components:', error);
    }
  }

  // Update special rule
  updateSpecialRule(rule: any) {
    if (!this.script) return;

    const updatedScript = { ...this.script };

    // Update rule in specialRules
    const firstPageIndex = updatedScript.specialRules.findIndex(r => r.id === rule.id);
    if (firstPageIndex !== -1) {
      updatedScript.specialRules[firstPageIndex] = rule;
    }

    // Update rule in secondPageRules (if exists)
    if (updatedScript.secondPageRules) {
      const secondPageIndex = updatedScript.secondPageRules.findIndex(r => r.id === rule.id);
      if (secondPageIndex !== -1) {
        updatedScript.secondPageRules[secondPageIndex] = rule;
      }
    }

    this.setScript(updatedScript);
    this.syncSpecialRuleUpdateToJson(rule);
  }

  // Delete special rule
  removeSpecialRule(rule: any) {
    if (!this.script) return;

    const updatedScript = { ...this.script };

    // Remove from specialRules
    updatedScript.specialRules = updatedScript.specialRules.filter(r => r.id !== rule.id);

    // Remove from secondPageRules (if exists)
    if (updatedScript.secondPageRules) {
      updatedScript.secondPageRules = updatedScript.secondPageRules.filter(r => r.id !== rule.id).map(r => {
        if ((rule.sourceType === 'state' || rule.sourceType === 'status') && r.sourceType === rule.sourceType
          && typeof r.sourceIndex === 'number' && typeof rule.sourceIndex === 'number' && r.sourceIndex > rule.sourceIndex) {
          const sourceIndex = r.sourceIndex - 1;
          return { ...r, sourceIndex, id: `_meta_${r.sourceType}_${sourceIndex}` };
        }
        return r;
      });
    }

    this.setScript(updatedScript);
    this.syncSpecialRuleToJson(rule);
  }

  // Set colors for existing relationships without changing their rule text or source.
  setJinxBackgrounds(character: Character, updates: Array<{ target: Character; color: string | null }>) {
    if (!this.script || !hasCharacterId(character.id) || !Array.isArray(updates)) return;
    try {
      if (!this.originalJson.trim()) throw new Error(siteText('jsonEmpty'));
      const json = this.safeParseOriginalJsonArray();
      const source = this.script.all.find(item => matchesCharacterId(item.id, character.id));
      if (!source) return;
      const jinx = { ...this.script.jinx };
      let backgrounds = normalizeJinxBackgrounds(this.script.jinxBackgrounds);
      let changed = false;
      for (const update of updates) {
        const target = this.script.all.find(item => matchesCharacterId(item.id, update?.target?.id));
        const pair = target && jinxBackgroundPair(source.id, target.id);
        const color = update?.color === null ? null : normalizeJinxBackgroundColor(update?.color);
        if (!target || !pair || color === undefined || (!jinx[source.name]?.[target.name] && !jinx[target.name]?.[source.name])) continue;
        backgrounds = backgrounds.filter(item => item.character1 !== pair[0] || item.character2 !== pair[1]);
        if (color) backgrounds.push({ character1: pair[0], character2: pair[1], color });
        for (const [from, to] of [[source.name, target.name], [target.name, source.name]]) {
          const rule = jinx[from]?.[to];
          if (!rule) continue;
          const { backgroundColor: _previous, ...rest } = rule;
          jinx[from] = { ...jinx[from], [to]: color ? { ...rest, backgroundColor: color } : rest };
        }
        changed = true;
      }
      if (!changed) return;
      writeJinxBackgrounds(json, backgrounds, this.script);
      this.originalJson = JSON.stringify(json, null, 2);
      this.setScript({ ...this.script, jinx, jinxBackgrounds: backgrounds.length ? backgrounds : undefined });
    } catch (error) {
      console.error('Failed to save jinx backgrounds:', error);
    }
  }

  // Add custom jinx relationship
  addCustomJinx(characterA: Character, characterB: Character, description: string) {
    if (!this.script) return;

    const updatedScript = { ...this.script };

    // Update jinx relationship (using character names as keys)
    if (description) {
      for (const [from, to] of [[characterA.name, characterB.name], [characterB.name, characterA.name]]) {
        if (!updatedScript.jinx[from]) updatedScript.jinx[from] = {};
        const backgroundColor = updatedScript.jinx[from][to]?.backgroundColor
          || updatedScript.jinx[to]?.[from]?.backgroundColor;
        updatedScript.jinx[from][to] = { reason: description, display: true, isOfficial: false, ...(backgroundColor ? { backgroundColor } : {}) };
      }
    }

    // Sync JSON first so generateNormalizedJson (called by setScript) sees updated jinxes
    this.syncCustomJinxToJson(characterA, characterB, description, 'add', true);
    this.setScript(updatedScript);
  }

  // Update official jinx rule (modify display state or custom description)
  updateOfficialJinx(
    characterA: Character,
    characterB: Character,
    updates: { display?: boolean; reason?: string }
  ) {
    if (!this.script) return;

    const updatedScript = { ...this.script };

    // Update bidirectional relationship
    if (updatedScript.jinx[characterA.name]?.[characterB.name]) {
      const currentJinx = updatedScript.jinx[characterA.name][characterB.name];
      updatedScript.jinx[characterA.name][characterB.name] = {
        ...currentJinx,
        ...updates,
      };
    }

    if (updatedScript.jinx[characterB.name]?.[characterA.name]) {
      const currentJinx = updatedScript.jinx[characterB.name][characterA.name];
      updatedScript.jinx[characterB.name][characterA.name] = {
        ...currentJinx,
        ...updates,
      };
    }

    // Sync JSON first so generateNormalizedJson (called by setScript) sees updated jinxes
    if (updates.reason !== undefined) {
      this.syncCustomJinxToJson(characterA, characterB, updates.reason, 'add', updates.display);
    } else if (updates.display !== undefined) {
      // Only update display state
      this.syncJinxDisplayToJson(characterA, characterB, updates.display);
    }
    this.setScript(updatedScript);
  }

  // Delete custom jinx relationship
  removeCustomJinx(characterA: Character, characterB: Character) {
    if (!this.script) return;

    this.setJinxBackgrounds(characterA, [{ target: characterB, color: null }]);
    if (!this.script) return;

    const updatedScript = { ...this.script };

    // Remove from jinx relationships
    if (updatedScript.jinx[characterA.name]) {
      delete updatedScript.jinx[characterA.name][characterB.name];
      
      // If this character has no other jinx relationships, delete the key
      if (Object.keys(updatedScript.jinx[characterA.name]).length === 0) {
        delete updatedScript.jinx[characterA.name];
      }
    }

    // Also check reverse relationship
    if (updatedScript.jinx[characterB.name]) {
      delete updatedScript.jinx[characterB.name][characterA.name];
      
      if (Object.keys(updatedScript.jinx[characterB.name]).length === 0) {
        delete updatedScript.jinx[characterB.name];
      }
    }

    // Sync JSON first so generateNormalizedJson (called by setScript) sees updated jinxes
    this.syncCustomJinxToJson(characterA, characterB, '', 'remove', undefined);
    this.setScript(updatedScript);
  }

  // Sync only the jinx rule display state to JSON (inline jinxes format — Dante's Code style)
  private syncJinxDisplayToJson(
    characterA: Character,
    characterB: Character,
    display: boolean
  ) {
    console.log('Starting to sync jinx rule display state to JSON', { characterA: characterA.name, characterB: characterB.name, display });
    try {
      const jsonArray = this.safeParseOriginalJsonArray();

      // Helper: find a character entry and upgrade string→object if needed
      const ensureCharObject = (char: Character): { idx: number; obj: any } | null => {
        const idx = jsonArray.findIndex((item: any) => {
          if (typeof item === 'string') return isSameCharacter(item, char.id);
          if (!item || item.id === '_meta') return false;
          return isSameCharacter(item.id, char.id);
        });
        if (idx < 0) return null;
        if (typeof jsonArray[idx] === 'string') {
          const full = this.script?.all.find(c => isSameCharacter(c.id, char.id));
          jsonArray[idx] = {
            id: full?.id || char.id,
            name: full?.name || char.name,
            ability: full?.ability || '',
            team: full?.team || '',
            image: full?.image || '',
          };
        }
        return { idx, obj: jsonArray[idx] };
      };

      // Check both inline jinxes and legacy format
      const result = ensureCharObject(characterA);

      // Find existing jinx entry (inline jinxes first, then fallback to legacy)
      const findEntry = (): { container: any[]; entryIdx: number } | null => {
        // Check inline jinxes on character object
        if (result && result.obj.jinxes && Array.isArray(result.obj.jinxes)) {
          const ei = result.obj.jinxes.findIndex((j: any) => j && isSameCharacter(j.id, characterB.id));
          if (ei >= 0) return { container: result.obj.jinxes, entryIdx: ei };
        }
        // Fallback: check legacy team: 'a jinxed' entries
        const legacyIdx = jsonArray.findIndex((item: any) => {
          if (typeof item === 'string') return false;
          return item.team === 'a jinxed' && isSameCharacter(item.id, characterA.id)
            && item.jinx && item.jinx.some((j: any) => isSameCharacter(j.id, characterB.id));
        });
        if (legacyIdx >= 0) {
          const legacyItem = jsonArray[legacyIdx];
          const ei = legacyItem.jinx.findIndex((j: any) => isSameCharacter(j.id, characterB.id));
          // Migrate legacy → inline
          if (result) {
            if (!result.obj.jinxes || !Array.isArray(result.obj.jinxes)) {
              result.obj.jinxes = [];
            }
            result.obj.jinxes.push({ ...legacyItem.jinx[ei] });
            legacyItem.jinx.splice(ei, 1);
            if (legacyItem.jinx.length === 0) jsonArray.splice(legacyIdx, 1);
            const newEi = result.obj.jinxes.length - 1;
            return { container: result.obj.jinxes, entryIdx: newEi };
          }
          return { container: legacyItem.jinx, entryIdx: ei };
        }
        return null;
      };

      const found = findEntry();

      if (found) {
        if (display === true && !found.container[found.entryIdx]?.reason) {
          // Display set to true with no custom reason → remove entry (let official default show)
          found.container.splice(found.entryIdx, 1);
          if (found.container === result?.obj?.jinxes && found.container.length === 0) {
            delete result.obj.jinxes;
          }
        } else {
          // Update display state
          found.container[found.entryIdx].display = display;
        }
      } else if (display === false) {
        // Entry doesn't exist and we want to hide → create inline jinxes entry
        if (result) {
          if (!result.obj.jinxes || !Array.isArray(result.obj.jinxes)) {
            result.obj.jinxes = [];
          }
          result.obj.jinxes.push({ id: characterB.id, display: false });
        }
      }
      // If display=true and entry doesn't exist: do nothing (keep official default)

      const jsonString = JSON.stringify(jsonArray, null, 2);
      console.log('Jinx rule display state sync completed');
      this.setOriginalJson(jsonString);
    } catch (error) {
      console.error('Failed to sync jinx rule display state:', error);
    }
  }

  // Sync custom jinx relationship to JSON (inline jinxes format — Dante's Code style)
  private syncCustomJinxToJson(
    characterA: Character,
    characterB: Character,
    description: string,
    action: 'add' | 'remove',
    display?: boolean
  ) {
    console.log('Starting to sync custom jinx to JSON', { characterA: characterA.name, characterB: characterB.name, action });
    try {
      const jsonArray = this.safeParseOriginalJsonArray();

      // Helper: find a character entry index, upgrade string→object if needed
      const ensureCharObject = (char: Character): number => {
        let idx = jsonArray.findIndex((item: any) => {
          if (typeof item === 'string') return isSameCharacter(item, char.id);
          if (!item || item.id === '_meta') return false;
          return isSameCharacter(item.id, char.id);
        });
        if (idx < 0) return -1;
        // Upgrade simple string ID to full object
        if (typeof jsonArray[idx] === 'string') {
          const full = this.script?.all.find(c => isSameCharacter(c.id, char.id));
          jsonArray[idx] = {
            id: full?.id || char.id,
            name: full?.name || char.name,
            ability: full?.ability || '',
            team: full?.team || '',
            image: full?.image || '',
          };
        }
        return idx;
      };

      // Remove legacy team: 'a jinxed' entries for this pair (migration)
      const cleanLegacy = (char: Character, other: Character) => {
        const legacyIdx = jsonArray.findIndex((item: any) => {
          if (typeof item === 'string') return false;
          return item.team === 'a jinxed' && isSameCharacter(item.id, char.id);
        });
        if (legacyIdx >= 0 && jsonArray[legacyIdx].jinx) {
          jsonArray[legacyIdx].jinx = jsonArray[legacyIdx].jinx.filter(
            (j: any) => !isSameCharacter(j.id, other.id)
          );
          if (jsonArray[legacyIdx].jinx.length === 0) {
            jsonArray.splice(legacyIdx, 1);
          }
        }
      };

      // Apply jinx inline on characterA's entry
      const idx = ensureCharObject(characterA);
      if (idx >= 0) {
        const charObj = jsonArray[idx];

        if (action === 'add') {
          if (!charObj.jinxes || !Array.isArray(charObj.jinxes)) {
            charObj.jinxes = [];
          }
          const existIdx = charObj.jinxes.findIndex((j: any) =>
            j && isSameCharacter(j.id, characterB.id)
          );
          const entry: any = { id: characterB.id };
          if (description) entry.reason = description;
          if (display !== undefined) entry.display = display;
          if (existIdx >= 0) {
            charObj.jinxes[existIdx] = entry;
          } else {
            charObj.jinxes.push(entry);
          }
        } else if (action === 'remove') {
          if (charObj.jinxes && Array.isArray(charObj.jinxes)) {
            charObj.jinxes = charObj.jinxes.filter(
              (j: any) => !isSameCharacter(j.id, characterB.id)
            );
            if (charObj.jinxes.length === 0) delete charObj.jinxes;
          }
        }
      }

      // A rule may originally be stored on the other character. Leaving that
      // inline copy would resurrect a removed rule or overwrite an edited one.
      const reverse = jsonArray.find((item: any) => item && typeof item === 'object' && !Array.isArray(item)
        && item.id !== '_meta' && item.team !== 'a jinxed' && item.team !== 'special_rule'
        && matchesCharacterId(item.id, characterB.id));
      if (reverse && Array.isArray(reverse.jinxes)) {
        reverse.jinxes = reverse.jinxes.filter((entry: unknown) => !isRecord(entry) || !matchesCharacterId(entry.id, characterA.id));
        if (!reverse.jinxes.length) delete reverse.jinxes;
      }

      // Clean up any legacy team: 'a jinxed' format entries
      cleanLegacy(characterA, characterB);
      cleanLegacy(characterB, characterA);

      const jsonString = JSON.stringify(jsonArray, null, 2);
      console.log('Custom jinx sync completed');
      this.setOriginalJson(jsonString);
    } catch (error) {
      console.error('Failed to sync custom jinx:', error);
    }
  }

  // Sync title info to JSON
  private syncTitleInfoToJson(data: {
    title?: string;
    titleImage?: string;
    titleImageSize?: number;
    useTitleImage?: boolean;
    showTitleFlourish?: boolean;
    titleFlourishScale?: number;
    sideFirstNightTitle?: string;
    sideOtherNightTitle?: string;
    author?: string;
    playerCount?: string;
    textAlignment?: 'left' | 'center' | 'right';
    authorAlignment?: 'left' | 'center' | 'right';
    secondPageTitleText?: string;
    secondPageTitleImage?: string;
    secondPageTitleFontSize?: number;
    secondPageTitleImageSize?: number;
    useSecondPageTitleImage?: boolean;
    storytellerFirstNight?: string;
    storytellerOtherNight?: string;
    storytellerOtherNightTitleImage?: string;
    storytellerFirstNightTitleImage?: string;
    useStorytellerFirstNightTitleImage?: boolean;
    useStorytellerOtherNightTitleImage?: boolean;
    storytellerFirstNightTitleImageSize?: number;
    storytellerOtherNightTitleImageSize?: number;
  }) {
    console.log('Starting to sync title info to JSON', data);
    try {
      const jsonArray = this.safeParseOriginalJsonArray();

      // Check if _meta item exists
      let hasMetaItem = false;
      const newJsonArray = jsonArray.map((item: any) => {
        if (item.id === '_meta') {
          hasMetaItem = true;
          const updatedMeta = { ...item };
          
          if (data.title !== undefined) updatedMeta.name = data.title;
          
          // Handle image title: process titleImage field whenever it exists (even undefined)
          if ('titleImage' in data) {
            console.log('Processing titleImage field:', data.titleImage);
            if (data.titleImage) {
              updatedMeta.titleImage = data.titleImage;
              console.log('Set titleImage:', data.titleImage);
            } else {
              delete updatedMeta.titleImage;
              delete updatedMeta.logo;
              console.log('Deleted titleImage and logo fields');
            }
          }
          
          if (data.titleImageSize !== undefined) {
            updatedMeta.titleImageSize = data.titleImageSize;
          }
          if (data.useTitleImage !== undefined) {
            updatedMeta.use_title_image = data.useTitleImage;
          }
          if (data.showTitleFlourish !== undefined) {
            updatedMeta.show_title_flourish = data.showTitleFlourish;
          }
          if (data.titleFlourishScale !== undefined) updatedMeta.title_flourish_scale = data.titleFlourishScale;
          if (data.sideFirstNightTitle !== undefined) updatedMeta.side_first_night_title = data.sideFirstNightTitle;
          if (data.sideOtherNightTitle !== undefined) updatedMeta.side_other_night_title = data.sideOtherNightTitle;
          if (data.author !== undefined) updatedMeta.author = data.author;
          if (data.playerCount !== undefined) {
            if (data.playerCount) {
              updatedMeta.playerCount = data.playerCount;
            } else {
              delete updatedMeta.playerCount;
            }
          }
          if (data.textAlignment !== undefined) {
            if (data.textAlignment && data.textAlignment !== 'center') {
              updatedMeta.text_alignment = data.textAlignment;
            } else {
              delete updatedMeta.text_alignment;
            }
          }
          if (data.authorAlignment !== undefined) {
            if (data.authorAlignment) {
              updatedMeta.author_alignment = data.authorAlignment;
            } else {
              delete updatedMeta.author_alignment;
            }
          }
          
          // Sync second page title config
          if (data.secondPageTitleText !== undefined) {
            updatedMeta.second_page_title_text = data.secondPageTitleText;
          }
          if (data.storytellerFirstNight !== undefined) {
            updatedMeta.storyteller_first_night_title = data.storytellerFirstNight;
          }
          if (data.storytellerOtherNight !== undefined) {
            updatedMeta.storyteller_other_night_title = data.storytellerOtherNight;
          }
          if (data.storytellerFirstNightTitleImage !== undefined) {
            updatedMeta.storyteller_first_night_title_image = data.storytellerFirstNightTitleImage;
          }
          if (data.storytellerOtherNightTitleImage !== undefined) {
            updatedMeta.storyteller_other_night_title_image = data.storytellerOtherNightTitleImage;
          }
          if (data.useStorytellerFirstNightTitleImage !== undefined) {
            updatedMeta.use_storyteller_first_night_title_image = data.useStorytellerFirstNightTitleImage;
          }
          if (data.useStorytellerOtherNightTitleImage !== undefined) {
            updatedMeta.use_storyteller_other_night_title_image = data.useStorytellerOtherNightTitleImage;
          }
          if (data.storytellerFirstNightTitleImageSize !== undefined) {
            updatedMeta.storyteller_first_night_title_image_size = data.storytellerFirstNightTitleImageSize;
          }
          if (data.storytellerOtherNightTitleImageSize !== undefined) {
            updatedMeta.storyteller_other_night_title_image_size = data.storytellerOtherNightTitleImageSize;
          }
          if ('secondPageTitleImage' in data) {
            if (data.secondPageTitleImage) {
              updatedMeta.second_page_title_image = data.secondPageTitleImage;
            } else {
              delete updatedMeta.second_page_title_image;
            }
          }
          if (data.secondPageTitleFontSize !== undefined) {
            updatedMeta.second_page_title_font_size = data.secondPageTitleFontSize;
          }
          if (data.secondPageTitleImageSize !== undefined) {
            updatedMeta.second_page_title_image_size = data.secondPageTitleImageSize;
          }
          if (data.useSecondPageTitleImage !== undefined) {
            updatedMeta.use_second_page_title_image = data.useSecondPageTitleImage;
          }
          
          console.log('Updated _meta:', updatedMeta);
          return updatedMeta;
        }
        return item;
      });

      // If no _meta item, create a new one and insert at the beginning
      if (!hasMetaItem) {
        console.log('_meta item not found, creating new _meta');
        const newMeta: any = {
          id: '_meta',
          name: data.title || 'Custom Your Script!',
          author: data.author || '',
        };
        
        if (data.titleImage) {
          newMeta.titleImage = data.titleImage;
        }
        if (data.titleImageSize !== undefined) {
          newMeta.titleImageSize = data.titleImageSize;
        }
        if (data.useTitleImage !== undefined) {
          newMeta.use_title_image = data.useTitleImage;
        }
        if (data.showTitleFlourish !== undefined) {
          newMeta.show_title_flourish = data.showTitleFlourish;
        }
        if (data.titleFlourishScale !== undefined) newMeta.title_flourish_scale = data.titleFlourishScale;
        if (data.sideFirstNightTitle !== undefined) newMeta.side_first_night_title = data.sideFirstNightTitle;
        if (data.sideOtherNightTitle !== undefined) newMeta.side_other_night_title = data.sideOtherNightTitle;
        if (data.playerCount) {
          newMeta.playerCount = data.playerCount;
        }
        if (data.textAlignment && data.textAlignment !== 'center') {
          newMeta.text_alignment = data.textAlignment;
        }
        if (data.authorAlignment) {
          newMeta.author_alignment = data.authorAlignment;
        }
        if (data.secondPageTitleText) {
          newMeta.second_page_title_text = data.secondPageTitleText;
        }
        if (data.storytellerFirstNight) {
          newMeta.storyteller_first_night_title = data.storytellerFirstNight;
        } 
        if (data.storytellerOtherNight) {
          newMeta.storyteller_other_night_title = data.storytellerOtherNight;
        }
        if (data.storytellerFirstNightTitleImageSize !== undefined) {
          newMeta.storyteller_first_night_title_image_size = data.storytellerFirstNightTitleImageSize;
        }
        if (data.storytellerOtherNightTitleImageSize !== undefined) {
          newMeta.storyteller_other_night_title_image_size = data.storytellerOtherNightTitleImageSize;
        }
        if (data.storytellerFirstNightTitleImage) {
          newMeta.storyteller_first_night_title_image = data.storytellerFirstNightTitleImage;
        }
        if (data.storytellerOtherNightTitleImage) {
          newMeta.storyteller_other_night_title_image = data.storytellerOtherNightTitleImage;
        }
        if (data.useStorytellerFirstNightTitleImage !== undefined) {
          newMeta.use_storyteller_first_night_title_image = data.useStorytellerFirstNightTitleImage;
        }
        if (data.useStorytellerOtherNightTitleImage !== undefined) {
          newMeta.use_storyteller_other_night_title_image = data.useStorytellerOtherNightTitleImage;
        }
        if (data.secondPageTitleImage) {
          newMeta.second_page_title_image = data.secondPageTitleImage;
        }
        if (data.secondPageTitleFontSize !== undefined) {
          newMeta.second_page_title_font_size = data.secondPageTitleFontSize;
        }
        if (data.secondPageTitleImageSize !== undefined) {
          newMeta.second_page_title_image_size = data.secondPageTitleImageSize;
        }
        if (data.useSecondPageTitleImage !== undefined) {
          newMeta.use_second_page_title_image = data.useSecondPageTitleImage;
        }
        
        newJsonArray.unshift(newMeta);
        console.log('Newly created _meta:', newMeta);
      }

      const jsonString = JSON.stringify(newJsonArray, null, 2);
      console.log('Title info sync completed');
      this.setOriginalJson(jsonString);
    } catch (error) {
      console.error('Failed to sync title info:', error);
    }
  }

  // Update second page component order
  updateSecondPageOrder(order: string[]) {
    if (!this.script) return;

    const updatedScript = { ...this.script };
    updatedScript.secondPageOrder = order;

    this.setScript(updatedScript);
    this.syncSecondPageOrderToJson(order);
  }

  // Sync second page component order to JSON
  private syncSecondPageOrderToJson(order: string[]) {
    console.log('Starting to sync second page component order to JSON', order);
    try {
      const jsonArray = this.safeParseOriginalJsonArray();

      // Check if _meta item exists
      let hasMetaItem = false;
      const newJsonArray = jsonArray.map((item: any) => {
        if (item.id === '_meta') {
          hasMetaItem = true;
          const updatedMeta = { ...item };
          updatedMeta.second_page_order = order.join(' ');
          return updatedMeta;
        }
        return item;
      });

      // If no _meta item, create a new one and insert at the beginning
      if (!hasMetaItem) {
        const newMeta: any = {
          id: '_meta',
          name: 'Custom Your Script!',
          author: '',
          second_page_order: order.join(' '),
        };
        newJsonArray.unshift(newMeta);
      }

      const jsonString = JSON.stringify(newJsonArray, null, 2);
      console.log('Second page component order sync completed');
      this.setOriginalJson(jsonString);
    } catch (error) {
      console.error('Failed to sync second page component order:', error);
    }
  }

  // Sync second page component config to JSON
  private syncSecondPageComponentToJson(
    componentType: 'title' | 'ppl_table1' | 'ppl_table2',
    enabled: boolean
  ) {
    console.log('Starting to sync second page component config to JSON', { componentType, enabled });
    try {
      const jsonArray = this.safeParseOriginalJsonArray();

      // Check if _meta item exists
      let hasMetaItem = false;
      const newJsonArray = jsonArray.map((item: any) => {
        if (item.id === '_meta') {
          hasMetaItem = true;
          const updatedMeta = { ...item };
          
          // Update the corresponding config item
          switch (componentType) {
            case 'title':
              updatedMeta.second_page_title = enabled;
              break;
            case 'ppl_table1':
              updatedMeta.second_page_ppl_table1 = enabled;
              break;
            case 'ppl_table2':
              updatedMeta.second_page_ppl_table2 = enabled;
              break;
          }
          
          return updatedMeta;
        }
        return item;
      });

      // If no _meta item, create a new one and insert at the beginning
      if (!hasMetaItem) {
        const newMeta: any = {
          id: '_meta',
          name: 'Custom Your Script!',
          author: '',
        };

        // Set the corresponding config item
        switch (componentType) {
          case 'title':
            newMeta.second_page_title = enabled;
            break;
          case 'ppl_table1':
            newMeta.second_page_ppl_table1 = enabled;
            break;
          case 'ppl_table2':
            newMeta.second_page_ppl_table2 = enabled;
            break;
        }
        
        newJsonArray.unshift(newMeta);
      }

      const jsonString = JSON.stringify(newJsonArray, null, 2);
      console.log('Second page component config sync completed');
      this.setOriginalJson(jsonString);
    } catch (error) {
      console.error('Failed to sync second page component config:', error);
    }
  }

  // Sync special rule update to JSON
  private syncSpecialRuleUpdateToJson(updatedRule: any) {
    console.log('Starting to sync special rule update to JSON', updatedRule);
    try {
      const jsonArray = this.safeParseOriginalJsonArray();

      let newJsonArray: any[] = [];

      if (updatedRule.sourceType === 'state' || updatedRule.sourceType === 'status') {
        // Handle state/status type
        newJsonArray = jsonArray.map((item: any) => {
          if (item.id === '_meta') {
            const updatedMeta = { ...item };
            
            if (updatedRule.sourceType === 'state' && updatedMeta.state) {
              updatedMeta.state = updatedMeta.state.map((state: any, index: number) => {
                if (index === updatedRule.sourceIndex) {
                  return {
                    ...state,
                    stateName: updatedRule.title,
                    stateDescription: updatedRule.content,
                  };
                }
                return state;
              });
            }
            
            if (updatedRule.sourceType === 'status' && updatedMeta.status) {
              updatedMeta.status = updatedMeta.status.map((status: any, index: number) => {
                if (index === updatedRule.sourceIndex) {
                  return {
                    ...status,
                    name: updatedRule.title,
                    skill: updatedRule.content,
                  };
                }
                return status;
              });
            }
            
            return updatedMeta;
          }
          return item;
        });
      } else if (updatedRule.sourceType === 'special_rule') {
        // Handle special_rule type
        newJsonArray = jsonArray.map((item: any) => {
          if (item.id === updatedRule.id) {
            return {
              ...item,
              title: updatedRule.title,
              content: updatedRule.content,
            };
          }
          return item;
        });
      } else {
        // Unknown type, keep as-is
        newJsonArray = jsonArray;
      }

      const jsonString = JSON.stringify(newJsonArray, null, 2);
      console.log('Special rule update sync completed');
      this.setOriginalJson(jsonString);
    } catch (error) {
      console.error('Failed to sync special rule update:', error);
    }
  }

  // Sync special rule deletion to JSON
  private syncSpecialRuleToJson(deletedRule: any) {
    console.log('Starting to sync special rule deletion to JSON', deletedRule);
    try {
      const jsonArray = this.safeParseOriginalJsonArray();

      let newJsonArray: any[] = [];

      if (deletedRule.sourceType === 'state' || deletedRule.sourceType === 'status') {
        // Handle state/status type
        newJsonArray = jsonArray.map((item: any) => {
          if (item.id === '_meta') {
            const updatedMeta = { ...item };

            if (deletedRule.sourceType === 'state' && updatedMeta.state) {
              // Delete state at the corresponding index
              updatedMeta.state = updatedMeta.state.filter(
                (_: any, index: number) => index !== deletedRule.sourceIndex
              );
              // If state array is empty, delete the field
              if (updatedMeta.state.length === 0) {
                delete updatedMeta.state;
              }
            }
            
            if (deletedRule.sourceType === 'status' && updatedMeta.status) {
              // Delete status at the corresponding index
              updatedMeta.status = updatedMeta.status.filter(
                (_: any, index: number) => index !== deletedRule.sourceIndex
              );
              // If status array is empty, delete the field
              if (updatedMeta.status.length === 0) {
                delete updatedMeta.status;
              }
            }
            
            return updatedMeta;
          }
          return item;
        });
      } else if (deletedRule.sourceType === 'special_rule') {
        // Handle special_rule type - delete the entire object
        newJsonArray = jsonArray.filter((item: any) => item.id !== deletedRule.id);
      } else {
        // Unknown type, keep as-is
        newJsonArray = jsonArray;
      }

      const jsonString = JSON.stringify(newJsonArray, null, 2);
      console.log('Special rule deletion sync completed, updating originalJson');
      this.setOriginalJson(jsonString);
    } catch (error) {
      console.error('Failed to sync special rule deletion:', error);
    }
  }

  // ===== New precise JSON update methods =====

  // Update a single character's JSON (only modify that character, preserving original format)
  private updateCharacterInJson(characterId: string, updates: Partial<Character>, targetCharacter?: Character | null, targetIdlessOccurrence = 0) {
    console.log('updateCharacterInJson:', { characterId, updates });
    try {
      const jsonArray = this.safeParseOriginalJsonArray();
      const nextId = updates.id ?? characterId;
      const ornamentChanged = Object.hasOwn(updates, 'iconOrnament');
      const idChanged = updates.id !== undefined && updates.id !== characterId;
      const writeOrnamentMeta = hasCharacterId(nextId) && (ornamentChanged || idChanged);
      const itemUpdates = { ...updates };
      if (writeOrnamentMeta) delete itemUpdates.iconOrnament;
      
      let updated = false;
      let matchedIdlessItems = 0;
      const newJsonArray = jsonArray.map((item: any) => {
        const itemObj = typeof item === 'string' ? { id: item } : (item || {});
        const itemId = itemObj.id;
        const hasItemId = hasCharacterId(itemId);

        const matchesById = matchesCharacterId(itemId, characterId);
        // A JSON entry with no id can still be the edited character: claim the first
        // one whose name matches, so giving an id-less character an id round-trips.
        const isIdlessCandidate = !hasItemId && !hasCharacterId(characterId) && !!targetCharacter?.name &&
          itemObj.name === targetCharacter.name && itemObj.team === targetCharacter.team;
        const matchesIdlessByName = isIdlessCandidate && matchedIdlessItems++ === targetIdlessOccurrence;

        if (
          (matchesById || matchesIdlessByName) &&
          itemId !== '_meta' &&
          itemObj.team !== 'a jinxed' &&
          itemObj.team !== 'special_rule'
        ) {
          updated = true;
          
          // If simple format (only ID string)
          if (typeof item === 'string') {
            if (Object.keys(itemUpdates).length === 0) return item;
            // In official ID mode, keep simple format (don't save custom info to JSON),
            // but a rename still has to be written back.
            if (configStore.config.officialIdParseMode) {
              // Official ID mode: keep simple format, don't modify JSON
              console.log('Official ID mode: keeping simple format, not saving custom data to JSON');
              return itemUpdates.id ? itemUpdates.id : item;
            } else {
              // Normal mode: upgrade to full format, preserving all character fields (avoid losing name/ability/team)
              console.log('Normal mode: upgrading to full format, adding custom fields');
              const fullCharacter = targetCharacter ?? this.script?.all.find(c => isSameCharacter(c.id, characterId));
              const base = fullCharacter
                ? { id: characterId, name: fullCharacter.name, ability: fullCharacter.ability, team: fullCharacter.team, image: fullCharacter.image }
                : { id: characterId };
              return {
                ...base,
                ...itemUpdates,
              };
            }
          } else {
            const sourceItem = writeOrnamentMeta && Object.hasOwn(item, 'iconOrnament') ? { ...item } : item;
            if (sourceItem !== item) delete sourceItem.iconOrnament;
            // Full format: only update modified fields
            // In official ID mode, remove night order customizations (use official data)
            if (configStore.config.officialIdParseMode) {
              const updatedItem = { ...sourceItem };
              // Remove night order fields, let them be fetched from official library
              if ('firstNight' in itemUpdates || 'otherNight' in itemUpdates) {
                delete updatedItem.firstNight;
                delete updatedItem.otherNight;
                console.log('Official ID mode: removing night order customization, using official data');
              }
              // Apply other non-night-order updates
              const nonNightUpdates = Object.keys(itemUpdates)
                .filter(key => key !== 'firstNight' && key !== 'otherNight')
                .reduce((acc, key) => ({ ...acc, [key]: (itemUpdates as any)[key] }), {} as Partial<Character>);
              return {
                ...updatedItem,
                ...nonNightUpdates,
              };
            } else {
              // Normal mode: update normally
              return {
                ...sourceItem,
                ...itemUpdates,
              };
            }
          }
        }
        return item;
      });
      
      if (updated) {
        if (writeOrnamentMeta) {
          const value = ornamentChanged ? updates.iconOrnament : targetCharacter?.iconOrnament;
          writeIconOrnament(newJsonArray, characterId, nextId, normalizeIconOrnament(value), this.script);
        }
        if (updates.id && hasCharacterId(characterId)) {
          // Keep custom rule references and color pairs attached to the renamed id.
          for (const item of newJsonArray) {
            if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
            if (item.team === 'a jinxed' && matchesCharacterId(item.id, characterId)) item.id = updates.id;
            for (const key of ['jinxes', 'jinx']) {
              if (!Array.isArray(item[key])) continue;
              item[key] = item[key].map((entry: any) => entry && matchesCharacterId(entry.id, characterId)
                ? { ...entry, id: updates.id } : entry);
            }
          }
          const meta = appearanceMeta(newJsonArray, false);
          if (meta) writeJinxBackgrounds(newJsonArray, renameJinxBackgroundCharacter(meta.jinx_backgrounds, characterId, updates.id));
        }
        this.setOriginalJson(JSON.stringify(newJsonArray, null, 2));
        console.log('Character JSON updated');
      } else {
        console.warn('Character to update not found:', characterId);
      }
    } catch (error) {
      console.error('Failed to update character JSON:', error);
    }
  }
  
  // Add character to JSON
  private addCharacterToJson(character: Character) {
    console.log('addCharacterToJson:', character.id);
    try {
      const jsonArray = this.safeParseOriginalJsonArray();

      // Check if already exists (a character without an id can never collide)
      const exists = hasCharacterId(character.id) && jsonArray.some((item: any) => {
        const id = typeof item === 'string' ? item : (item || {}).id;
        return matchesCharacterId(id, character.id);
      });

      if (exists) {
        console.warn('Character already exists, skipping add:', character.id);
        return;
      }

      // Find insertion position (before jinxed and special_rule)
      let insertIndex = jsonArray.length;
      for (let i = jsonArray.length - 1; i >= 0; i--) {
        const item = jsonArray[i];
        const itemObj = typeof item === 'string' ? { id: item } : item;
        if (itemObj.team === 'a jinxed' || itemObj.team === 'special_rule') {
          insertIndex = i;
        } else {
          break;
        }
      }
      
      // Official ID mode: only add ID (a character without one needs the object form)
      if (configStore.config.officialIdParseMode && hasCharacterId(character.id)) {
        jsonArray.splice(insertIndex, 0, character.id);
      } else {
        // Normal mode: add full info
        const newItem: any = {
          id: character.id,
          name: character.name,
          ability: character.ability,
          team: character.team,
          image: character.image,
        };
        
        // Optional fields
        if (character.firstNight) newItem.firstNight = character.firstNight;
        if (character.otherNight) newItem.otherNight = character.otherNight;
        if (character.firstNightReminder) newItem.firstNightReminder = character.firstNightReminder;
        if (character.otherNightReminder) newItem.otherNightReminder = character.otherNightReminder;
        if (character.reminders && character.reminders.length > 0) newItem.reminders = character.reminders;
        if (character.remindersGlobal && character.remindersGlobal.length > 0) newItem.remindersGlobal = character.remindersGlobal;
        if (character.setup) newItem.setup = character.setup;
        if (!hasCharacterId(character.id) && character.iconOrnament !== undefined) newItem.iconOrnament = character.iconOrnament;
        
        jsonArray.splice(insertIndex, 0, newItem);
      }
      if (hasCharacterId(character.id)) {
        writeIconOrnament(jsonArray, undefined, character.id, normalizeIconOrnament(character.iconOrnament), this.script);
      }
      
      this.setOriginalJson(JSON.stringify(jsonArray, null, 2));
      console.log('Character added to JSON');
    } catch (error) {
      console.error('Failed to add character to JSON:', error);
    }
  }

  // Remove character from JSON
  private removeCharacterFromJson(character: Character) {
    console.log('removeCharacterFromJson:', character.id);
    try {
      const jsonArray = this.safeParseOriginalJsonArray();
      const hasId = hasCharacterId(character.id);
      let removedOnce = false;

      const newJsonArray = jsonArray.filter((item: any) => {
        const itemObj = typeof item === 'string' ? { id: item } : (item || {});

        if (hasId) return !matchesCharacterId(itemObj.id, character.id);

        // No id to match on: remove exactly one entry — the one with the same name.
        if (removedOnce) return true;
        if (character.name && itemObj.name === character.name) {
          removedOnce = true;
          return false;
        }
        return true;
      });

      if (hasId) {
        const meta = appearanceMeta(newJsonArray, false);
        if (meta) writeJinxBackgrounds(newJsonArray, withoutJinxBackgroundCharacter(meta.jinx_backgrounds, character.id));
        writeIconOrnament(newJsonArray, character.id, undefined, undefined, this.script);
      }
      
      this.setOriginalJson(JSON.stringify(newJsonArray, null, 2));
      console.log('Character removed from JSON');
    } catch (error) {
      console.error('Failed to remove character from JSON:', error);
    }
  }
  
  // Replace character in JSON (preserving format and position)
  private replaceCharacterInJson(oldCharacter: Character, newCharacter: Character) {
    console.log('replaceCharacterInJson:', { oldId: oldCharacter.id, newId: newCharacter.id });
    try {
      const jsonArray = this.safeParseOriginalJsonArray();

      const entryIds = jsonEntryIds(jsonArray);
      let index = findCharacterIndex(entryIds, oldCharacter);
      const matchedById = index !== -1;
      if (!matchedById && !hasCharacterId(oldCharacter.id)) {
        index = jsonArray.findIndex((item: any) => (item || {}).name === oldCharacter.name);
      }

      if (index === -1) {
        console.warn('Character to replace not found:', oldCharacter.id);
        return;
      }
      
      const oldItem = jsonArray[index];
      const wasSimple = typeof oldItem === 'string';
      
      // Official ID mode and original was simple format: keep simple format
      if (wasSimple && configStore.config.officialIdParseMode && hasCharacterId(newCharacter.id)) {
        jsonArray[index] = newCharacter.id;
      } else {
        // Otherwise use full format
        const newItem: any = {
          id: newCharacter.id,
          name: newCharacter.name,
          ability: newCharacter.ability,
          team: newCharacter.team,
          image: newCharacter.image,
        };
        
        // Optional fields
        if (newCharacter.firstNight) newItem.firstNight = newCharacter.firstNight;
        if (newCharacter.otherNight) newItem.otherNight = newCharacter.otherNight;
        if (newCharacter.firstNightReminder) newItem.firstNightReminder = newCharacter.firstNightReminder;
        if (newCharacter.otherNightReminder) newItem.otherNightReminder = newCharacter.otherNightReminder;
        if (newCharacter.reminders && newCharacter.reminders.length > 0) newItem.reminders = newCharacter.reminders;
        if (newCharacter.remindersGlobal && newCharacter.remindersGlobal.length > 0) newItem.remindersGlobal = newCharacter.remindersGlobal;
        if (newCharacter.setup) newItem.setup = newCharacter.setup;
        if (!hasCharacterId(newCharacter.id) && newCharacter.iconOrnament !== undefined) newItem.iconOrnament = newCharacter.iconOrnament;
        
        jsonArray[index] = newItem;
      }

      if (hasCharacterId(oldCharacter.id) && !matchesCharacterId(oldCharacter.id, newCharacter.id)) {
        const meta = appearanceMeta(jsonArray, false);
        if (meta) writeJinxBackgrounds(jsonArray, withoutJinxBackgroundCharacter(meta.jinx_backgrounds, oldCharacter.id));
      }
      writeIconOrnament(jsonArray, oldCharacter.id, newCharacter.id, normalizeIconOrnament(newCharacter.iconOrnament), this.script);
      
      this.setOriginalJson(JSON.stringify(jsonArray, null, 2));
      console.log('Character replaced');
    } catch (error) {
      console.error('Failed to replace character:', error);
    }
  }

  // Reorder characters (preserving original format, only changing order)
  private reorderCharactersInJson(orderedCharacters: readonly Character[], columnLeftCount?: Record<string, number>) {
    console.log('reorderCharactersInJson:', orderedCharacters.map(c => c.id));
    try {
      const jsonArray = this.safeParseOriginalJsonArray();
      
      // Categorize: meta, characters, jinxed, special_rule.
      // Character entries stay a list (not a Map keyed by id) so entries without an id,
      // or with the same id, can never collapse into each other.
      let metaItem: any = null;
      const characterItems: any[] = [];
      const jinxedItems: any[] = [];
      const specialRuleItems: any[] = [];
      
      jsonArray.forEach((item: any) => {
        const itemObj = typeof item === 'string' ? { id: item } : (item || {});
        
        if (itemObj.id === '_meta') {
          metaItem = item;
        } else if (itemObj.team === 'a jinxed') {
          jinxedItems.push(item);
        } else if (itemObj.team === 'special_rule') {
          specialRuleItems.push(item);
        } else {
          characterItems.push(item); // Preserve original format
        }
      });
      
      // Rebuild array: meta -> characters (in new order) -> jinxed -> special_rule
      const newJsonArray: any[] = [];
      
      const hasColumnLayout = !!columnLeftCount && Object.keys(columnLeftCount).length > 0;
      if (metaItem && typeof metaItem === 'object') {
        metaItem = { ...metaItem };
        if (hasColumnLayout) {
          metaItem.column_left_count = columnLeftCount;
        } else {
          delete metaItem.column_left_count;
        }
      } else if (!metaItem && hasColumnLayout) {
        metaItem = {
          id: '_meta',
          name: this.script?.title || 'Custom Script',
          author: this.script?.author || '',
          column_left_count: columnLeftCount,
        };
      }

      if (metaItem) newJsonArray.push(metaItem);

      // Match entries one by one: exact id -> normalized id -> (for characters without an
      // id) the same name -> any remaining entry. Each entry is used at most once and
      // nothing is ever dropped, so reordering can't lose a hand-written character.
      const entryIds = jsonEntryIds(characterItems);
      const used = new Set<number>();
      const orderedItems: any[] = [];

      const take = (index: number) => {
        if (index === -1 || used.has(index)) return false;
        used.add(index);
        orderedItems.push(characterItems[index]);
        return true;
      };

      for (const character of orderedCharacters) {
        if (!hasCharacterId(character.id)) {
          const byName = characterItems.findIndex((item: any, index) => {
            if (used.has(index)) return false;
            const itemObj = typeof item === 'string' ? { id: item } : (item || {});
            return !hasCharacterId(itemObj.id) && itemObj.name === character.name;
          });
          if (take(byName)) continue;
          if (take(characterItems.findIndex((_item, index) => !used.has(index) && !hasCharacterId(entryIds[index].id)))) continue;
        } else {
          const byIdentity = findCharacterIndex(
            entryIds.map((entry, index) => (used.has(index) ? { id: undefined } : entry)),
            character,
          );
          if (take(byIdentity)) continue;
        }

        // Never drop an entry: fall back to the next unmatched character entry.
        take(characterItems.findIndex((_item, index) => !used.has(index)));
      }

      characterItems.forEach((item, index) => {
        if (!used.has(index)) orderedItems.push(item);
      });

      newJsonArray.push(...orderedItems);
      newJsonArray.push(...jinxedItems);
      newJsonArray.push(...specialRuleItems);
      
      this.setOriginalJson(JSON.stringify(newJsonArray, null, 2));
      console.log('Character order updated');
    } catch (error) {
      console.error('Failed to reorder:', error);
    }
  }

  // Old global sync method (kept as backup, no longer actively used)
  private syncScriptToJson_DEPRECATED(updatedScript: Script) {
    console.warn('Using deprecated syncScriptToJson method');
    // Keep original code as backup...
  }

  // Clear all data
  clear() {
    this.script = null;
    this.originalJson = '';
    this.normalizedJson = '';
    this.customTitle = '';
    this.customAuthor = '';
    // Remove script data from localStorage
    try {
      localStorage.removeItem('botc-script-data');
      console.log('Deleted localStorage key: botc-script-data');
    } catch (error) {
      console.warn('Failed to delete script data:', error);
    }
  }

  // Save to localStorage
  private saveToStorage() {
    saveCachedScriptData({
      originalJson: this.originalJson,
      normalizedJson: this.normalizedJson,
      customTitle: this.customTitle,
      customAuthor: this.customAuthor,
    });
  }

  // Load from localStorage
  private loadFromStorage() {
    const data = loadCachedScriptData();
    if (!data) return;

    // Never restore potentially-corrupt cached script object.
    // Always re-parse from originalJson on next generateScript call.
    this.script = null;
    this.originalJson = data.originalJson;
    this.normalizedJson = data.normalizedJson;
    this.customTitle = data.customTitle;
    this.customAuthor = data.customAuthor;
  }

  // Check if there is stored data
  get hasStoredData(): boolean {
    return !!this.originalJson;
  }

  // Get default example.json data
  async loadDefaultExample(): Promise<string> {
    try {
      const response = await fetch('/scripts/自定义剧本/example.json', { signal: AbortSignal.timeout(8000) });
      if (response.ok) {
        const data = await response.json();
        return JSON.stringify(data, null, 2);
      }
    } catch (error) {
      console.warn('Failed to load default example:', error);
    }

    // If loading fails, return a basic example
    return JSON.stringify([
      {"id":"_meta","author":"Onion","name":"Custom Your Script!"},
      "noble","shugenja","pixie","highpriestess","villageidiot",
      "mathematician","oracle","savant","philosopher","huntsman",
      "artist","cannibal","ravenkeeper","recluse","klutz",
      "mutant","damsel","poisoner","cerenovus","marionette",
      "boffin","nodashii","imp","ojo","fanggu"
    ], null, 2);
  }
}

export const scriptStore = new ScriptStore();
