import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { createServer } from 'vite';

export const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export const read = path => JSON.parse(fs.readFileSync(path, 'utf8'));
export const fields = ['name', 'ability', 'firstNightReminder', 'otherNightReminder'];
export const tokens = ['reminders', 'remindersGlobal'];

// Only read the two independent sources. No generated pack or name index is required.
export async function extract() {
  const server = await createServer({
    configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, logLevel: 'error',
    plugins: [{
      name: 'source-only',
      enforce: 'pre',
      load(id) {
        if (id.endsWith('/src/data/gameLocale.ts')) return 'export const getGameNames = null, getGameLocale = null;';
      },
    }],
  });
  try {
    const { getCharacterDictionary } = await server.ssrLoadModule('/src/data/canonicalCharacters.ts');
    const { ADDITIONAL_LANGUAGES: languages } = await server.ssrLoadModule('/src/utils/languages.ts');
    const { toZhCanonicalCharacterId: norm } = await server.ssrLoadModule('/src/data/utils/characterIdMapping.ts');
    const { getJinxDictionary, getJinxLegacyDictionary } = await server.ssrLoadModule('/src/data/jinx.ts');
    const chars = getCharacterDictionary('en'), cn = getCharacterDictionary('cn');
    const pairs = read('src/data/sources/jinxEn.json');
    const modern = getJinxDictionary('cn'), legacy = getJinxLegacyDictionary('cn');
    const rows = {};
    function add(key, en, zh) {
      if (!en) return;
      if (rows[key]) throw Error('Duplicate key ' + key);
      rows[key] = { en, cn: zh ?? null };
    }
    for (const [id, role] of Object.entries(chars)) {
      for (const f of fields) add('role.' + id + '.' + f, role[f], cn[id]?.[f]);
      for (const f of tokens) role[f]?.forEach((token, n) => add('role.' + id + '.' + f + '.' + n, token, cn[id]?.[f]?.[n]));
    }
    for (const row of pairs) for (const item of row.jinx) {
      const a = norm(row.id), b = norm(item.id);
      for (const f of ['reason', 'reasonLegacy']) {
        const source = f === 'reason' ? modern : legacy;
        add('jinx.' + row.id + '.' + item.id + '.' + f, item[f], source[a]?.[b] ?? source[b]?.[a]);
      }
    }
    const byCanonicalId = new Map(Object.keys(chars).map(id => [norm(id), id]));
    const jinxIds = {};
    for (const row of pairs) for (const id of [row.id, ...row.jinx.map(j => j.id)]) {
      const roleId = byCanonicalId.get(norm(id));
      if (!roleId) throw Error('Jinx references an unknown role: ' + id);
      jinxIds[id] = roleId;
    }
    return { chars, pairs, rows, languages, jinxIds };
  } finally {
    await server.close();
  }
}

// Only IDs from the project dictionary reach this mapper. Loric variants need explicit links.
const compact = id => id.replace(/[-_]/g, '');
const normalize = s => s?.normalize('NFKC').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
export function makeLookup(english, aliases) {
  const tokenIds = new Map(Object.entries(english.reminders).map(([slug, name]) => [normalize(name).toLowerCase(), slug]));
  const map = { ability: 'ability', firstNightReminder: 'first', otherNightReminder: 'other' };
  return (key, en, target) => {
    const [kind, rawId, f, version] = key.split('.');
    const id = aliases[rawId] ?? compact(rawId);
    if (kind === 'jinx') {
      if (version !== 'reason') return;
      const b = aliases[f] ?? compact(f);
      const pair = english.jinxes[id + '-' + b] ? id + '-' + b : b + '-' + id;
      if (normalize(english.jinxes[pair]) === normalize(en)) return target.jinxes[pair];
    } else if (tokens.includes(f)) {
      const slug = tokenIds.get(normalize(en).toLowerCase());
      if (slug) return target.reminders[slug];
    } else if (f === 'name' && english.roles[id]) {
      return target.roles[id]?.name;
    } else if (normalize(english.roles[id]?.[map[f]]) === normalize(en)) {
      return target.roles[id]?.[map[f]];
    }
  };
}
