import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { parseArgs, promisify } from 'node:util';
import { hash } from '../localization/source.mjs';
import { inventory, plan, prompt, parse } from '../localization/review.mjs';

const { values } = parseArgs({ options: {
  run: {type: 'boolean'}, full: {type: 'boolean'}, languages: {type: 'string'},
  model: {type: 'string'}, size: {type: 'string', default: '16'},
  workers: {type: 'string', default: '2'}, limit: {type: 'string'}, fresh: {type: 'boolean'},
} });
const mode = values.full ? 'full' : 'probe';
const workers = Number(values.workers), size = Number(values.size);
const limit = Number(values.limit ?? Number.MAX_SAFE_INTEGER);
if (![1,2].includes(workers) || !Number.isInteger(size) || size < 1 || size > 48 ||
    !Number.isSafeInteger(limit) || limit < 1) throw Error('Use 1–2 workers, 1–48 rows and a positive call limit');
const model = values.model ?? process.env.PI_LOCALE_MODEL;
const records = await inventory(values.languages?.split(','));
const jobs = plan(records, mode, size);
const planned = jobs.reduce((n, j) => n + j.items.length, 0);
console.log({ mode, workers, batches: jobs.length, planned, languages: Object.keys(records) });
if (!values.run) process.exit(0);
if (!model || !/^[\w./:-]+$/.test(model)) throw Error('Specify a Pi provider/model using --model or PI_LOCALE_MODEL');

const root = 'node_modules/.tmp/locale-reviews/';
const cache = root + 'cache/';
const path = root + mode + '-' + hash([model, Object.keys(records)]).slice(0, 12) + '.json';
fs.mkdirSync(cache, { recursive: true });
// An interrupted parent batch may have valid rows alongside smaller retry batches.
// Reuse only responses tied to the very same prompt, model and input fields.
const prior = new Map();
if (!values.fresh && fs.existsSync(path)) {
  const previous = JSON.parse(fs.readFileSync(path, 'utf8'));
  for (const row of previous.results) {
    if (!prior.has(row.id)) prior.set(row.id, new Map());
    prior.get(row.id).set(row.key, row);
  }
}
const execute = promisify(execFile);
const windows = process.platform === 'win32';
const flags = ['--no-session','--no-approve','--no-tools','-nc','-ne','-ns','--no-mcp'];
async function ask(body, id) {
  const path = root + process.pid + '-' + id + '.txt';
  fs.writeFileSync(path, body);
  try {
    const [exe, args] = windows
      ? ['powershell.exe', ['-NoProfile','-NonInteractive','-Command',
        '[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false); pi ' + flags.join(' ') +
        ' --model $env:LOCALE_REVIEW_MODEL -p $env:LOCALE_REVIEW_FILE; exit $LASTEXITCODE']]
      : ['pi', [...flags, '--model', model, '-p', '@' + path]];
    const call = execute(exe, args, {
      windowsHide: true, timeout: 240000, maxBuffer: 1024 * 1024,
      env: { ...process.env, LOCALE_REVIEW_MODEL: model, LOCALE_REVIEW_FILE: '@' + path },
    });
    // Pi reads piped input until EOF even when the prompt uses @file.
    call.child.stdin.end();
    const { stdout } = await call;
    return stdout.replace(/^\uFEFF/, '');
  } finally {
    fs.rmSync(path, { force: true });
  }
}

let calls = 0, cached = 0, providerFailures = 0;
const results = [], errors = [];
async function review(job, depth = 0) {
  const { lang, focus, items } = job;
  const body = prompt(job), id = hash([model, body]);
  const file = cache + id + '.json';
  let valid = [];
  if (!values.fresh && fs.existsSync(file)) {
    try {
      const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
      valid = parse(job, saved.answer);
      if (valid.length) cached++;
    } catch {
      console.warn('Unreadable response cache. Retrying', id);
    }
  }
  if (!valid.length && prior.has(id)) {
    const lines = items.flatMap((item, index) => {
      const r = prior.get(id).get(item.key);
      if (!r || r.digest !== hash(item)) return [];
      const fields = r.status === 'OK' ? ['OK'] : [r.status, r.quote, r.reason];
      return [[index + 1, ...fields].join('|')];
    });
    valid = parse(job, lines.join('\n'));
    if (valid.length) cached++;
  }
  if (!valid.length && calls < limit && providerFailures < 4) {
    calls++;
    try {
      const answer = await ask(body, id);
      providerFailures = 0;
      valid = parse(job, answer);
      if (valid.length) fs.writeFileSync(file, JSON.stringify({answer}));
    } catch (err) {
      providerFailures++;
      errors.push({lang, focus, id, code: err.code ?? 'timeout'});
      if (depth === 0 && calls < limit) return review(job, 1);
      return;
    }
  }
  for (const row of valid) results.push({lang, focus, id, ...row});
  const covered = new Set(valid.map(r => r.key));
  const missing = items.filter(r => !covered.has(r.key));
  if (missing.length && depth < 3 && (valid.length || calls < limit) && providerFailures < 4) {
    const half = Math.ceil(missing.length / 2);
    for (let i = 0; i < missing.length; i += half) {
      await review({lang, focus, items: missing.slice(i, i + half)}, depth + 1);
    }
  }
}
const queues = [jobs.filter(j => ['rules', 'usage'].includes(j.focus)), jobs.filter(j => ['references', 'ui'].includes(j.focus))];
async function work(lane) {
  while (true) {
    const job = queues[lane].shift() ?? queues[1 - lane].shift();
    if (!job) return;
    await review(job);
    console.log(job.lang, job.focus, results.length + '/' + planned);
  }
}
await Promise.all(Array.from({length: workers}, (_, i) => work(i)));
const received = new Set(results.map(r => [r.lang,r.focus,r.key].join('/')));
const pending = jobs.flatMap(({lang,focus,items}) => items.filter(r => !received.has([lang,focus,r.key].join('/')))
  .map(({key}) => ({lang,focus,key})));
const issues = results.filter(r => r.status !== 'OK');
const stats = { mode, model, calls, cached, planned, received: results.length, pending: pending.length, flagged: issues.length };
const coverage = Object.fromEntries(Object.keys(records).map(lang => {
  const rows = results.filter(r => r.lang === lang);
  const fields = new Set(rows.map(r => r.key)).size;
  return [lang, { inventory: records[lang].length, fields, received: rows.length,
    pending: pending.filter(r => r.lang === lang).length, flagged: rows.filter(r => r.status !== 'OK').length }];
}));
if (results.length + pending.length !== planned) throw Error('Inconsistent review coverage');
fs.writeFileSync(path, JSON.stringify({stats, coverage, errors, pending, results}, null, 2) + '\n');
console.log(path, stats);
if (pending.length) process.exitCode = 1;
