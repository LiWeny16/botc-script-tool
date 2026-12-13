/** Helpers for matching staged translations to the project's English rule text. */
export const compactGameId = id => id.replace(/_loric$/i, '').replace(/[^a-z0-9]/gi, '').toLowerCase();
export const normalizeEnglish = value => typeof value === 'string' ? value.normalize('NFKC')
  .replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim() : '';
export const sameEnglish = (a, b) => !!normalizeEnglish(a) && normalizeEnglish(a) === normalizeEnglish(b);
export const hasGamePlaceholder = value => typeof value === 'string' && /:[a-z][a-z0-9_-]*:/i.test(value);

/**
 * Upstream role names are identified by ID. Rules are safe to reuse only when
 * the corresponding English source still describes the same rule. A token can
 * occur under several role IDs, so it is matched by its English content.
 */
export function createOfficialAlignment(source, initial, jinxes, gameEn) {
  const englishByKey = new Map();
  const existingIds = new Set();
  for (const [character] of initial.chars) {
    const compact = compactGameId(character.id);
    const upstream = gameEn.roles?.[compact];
    if (!upstream) continue;
    existingIds.add(`role.${character.id}.name`);
    for (const [field, officialField] of [
      ['ability', 'ability'], ['firstNightReminder', 'first'], ['otherNightReminder', 'other'],
    ]) {
      englishByKey.set(`role.${character.id}.${field}`, upstream[officialField]);
    }
  }
  const reminders = new Map();
  for (const value of Object.values(gameEn.reminders || {})) {
    const key = normalizeEnglish(value).toLocaleLowerCase();
    if (key) reminders.set(key, value);
  }
  for (const [key, row] of Object.entries(source)) {
    if (row.group === 'token') englishByKey.set(key, reminders.get(normalizeEnglish(row.en).toLocaleLowerCase()));
  }
  for (const row of jinxes) for (const item of row.jinx) {
    const a = compactGameId(row.id), b = compactGameId(item.id);
    const upstream = gameEn.jinxes?.[`${a}-${b}`] ?? gameEn.jinxes?.[`${b}-${a}`];
    for (const field of ['reason', 'reasonLegacy']) englishByKey.set(`jinx.${row.id}.${item.id}.${field}`, upstream);
  }
  return (key, translation) => {
    const row = source[key];
    if (!row || !['names', 'token', 'game', 'jinx'].includes(row.group)) return {ok: true};
    if (hasGamePlaceholder(translation)) return {ok: false, reason: 'upstream placeholder in translation'};
    if (row.group === 'names') return existingIds.has(key)
      ? {ok: true} : {ok: false, reason: 'upstream role ID missing'};
    const upstream = englishByKey.get(key);
    const equal = row.group === 'token'
      ? !!normalizeEnglish(upstream) && normalizeEnglish(upstream).toLocaleLowerCase() === normalizeEnglish(row.en).toLocaleLowerCase()
      : sameEnglish(upstream, row.en);
    return equal ? {ok: true} : {ok: false, reason: upstream ? 'English rule differs' : 'upstream English rule missing', upstream};
  };
}
