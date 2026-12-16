// Read-only. Never replace a translation, lock, or upstream input during a network check.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { hash, read } from './source.mjs';

const lock = read('localization/sources.lock.json');
const repo = 'ThePandemoniumInstitute/botc-translations';
async function request(url) {
  const { stdout } = await promisify(execFile)('curl', [
    '-fsSL', '--max-time', '45', '--retry', '2', url,
  ], { maxBuffer: 4_000_000, windowsHide: true });
  return JSON.parse(stdout);
}
const { sha, commit } = await request('https://api.github.com/repos/' + repo + '/commits/main');
console.log('TPI main', sha, commit.committer.date);
const ref = process.argv.includes('--latest') ? sha : lock.commit;
if (!/^[a-f0-9]{40}$/.test(ref)) throw Error('Invalid Git revision');
await Promise.all(Object.keys(lock.upstream).map(async language => {
  const url = 'https://raw.githubusercontent.com/' + repo + '/' + ref + '/game/' + language + '.json';
  const { roles, reminders, jinxes } = await request(url);
  for (const role of Object.values(roles)) if (role) delete role.flavor;
  const data = { roles, reminders, jinxes };
  const current = read('localization/upstream/' + language + '.json');
  const changed = [];
  for (const section of Object.keys(data)) {
    const keys = new Set([...Object.keys(data[section]), ...Object.keys(current[section])]);
    for (const id of keys) {
      if (JSON.stringify(data[section][id]) !== JSON.stringify(current[section][id])) changed.push(section + '.' + id);
    }
  }
  console.log(language, Object.keys(roles).length, 'roles/night events,', Object.keys(jinxes).length, 'jinxes.', changed);
  if (changed.length || hash(data) !== lock.upstream[language]) process.exitCode = 1;
}));
