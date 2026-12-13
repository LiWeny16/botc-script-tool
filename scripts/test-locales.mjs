// Run against a Vite dev server: BASE_URL=http://127.0.0.1:5318/ node scripts/test-locales.mjs
// Uses a fresh, in-memory Playwright context and intercepts every external request.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import ts from 'typescript';

const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:5318/');
const locales = {
  cn: ['Simplified Chinese', 'Chinese', 'zh-CN'], en: ['English', 'English', 'en'],
  es: ['Español', 'Español', 'es'], de: ['Deutsch', 'Deutsch', 'de'],
  ja: ['日本語', '日本語', 'ja'], fr: ['Français', 'Français', 'fr'], ko: ['한국어', '한국어', 'ko'],
  ru: ['Русский', 'Русский', 'ru'], pl: ['Polski', 'Polski', 'pl'], th: ['ไทย', 'ไทย', 'th'], vi: ['Tiếng Việt', 'Tiếng Việt', 'vi'],
};
const additional = ['ja', 'fr', 'ko', 'ru', 'pl', 'th', 'vi'];
const packs = Object.fromEntries(await Promise.all(additional.map(async lang => [lang,
  JSON.parse(await readFile(new URL(`../src/utils/i18n/locales/${lang}.json`, import.meta.url), 'utf8'))])));
const generatedNames = JSON.parse(await readFile(new URL('../src/data/locales/game-names.json', import.meta.url), 'utf8'));
const roleNames = {
  cn: { imp: '小恶魔', angel: '天使', gardener: '园丁' }, en: { imp: 'Imp', angel: 'Angel', gardener: 'Gardener' },
  es: { imp: 'Diablillo', angel: 'Ángel', gardener: 'Jardinero' }, de: { imp: 'Teufel', angel: 'Engel', gardener: 'Gärtner' },
  ...Object.fromEntries(additional.map(lang => [lang, { imp: generatedNames[lang].imp,
    angel: generatedNames[lang].angel, gardener: generatedNames[lang].gardener_loric }])),
};
const modules = ['common', 'app', 'input', 'script', 'repo', 'about', 'character', 'ui', 'secondPage', 'imageGen', 'cloud', 'agent'];
const tables = { cn: {}, en: {}, es: {}, de: {} };
for (const name of modules) {
  const source = await readFile(new URL(`../src/utils/i18n/${name}.ts`, import.meta.url), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const module = { exports: {} };
  new Function('module', 'exports', js)(module, module.exports);
  for (const lang of Object.keys(tables)) Object.assign(tables[lang], module.exports[lang] || {});
}
for (const lang of ['de', 'es']) {
  const patch = JSON.parse(await readFile(new URL(`../src/utils/i18n/locales/legacy-${lang}.json`, import.meta.url), 'utf8'));
  if (lang === 'de') tables.de = { ...tables.en, ...tables.de };
  Object.assign(tables[lang], patch.ui);
}
for (const lang of additional) tables[lang] = packs[lang].ui;
for (const lang of Object.keys(locales)) Object.assign(tables[lang], JSON.parse(await readFile(new URL(`../src/utils/i18n/locales/site-${lang}.json`, import.meta.url), 'utf8')));
const icon = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEUlEQVQImWOY2q78H4QZYAwATxYI+VGHMpcAAAAASUVORK5CYII=', 'base64');
const fixture = [
  { id: '_meta', name: 'Locale Regression', author: 'Locale QA', custom_meta: 'keep metadata' },
  'imp',
  { id: 'washerwoman', name: 'Custom Washer', ability: 'Custom washer ability.', team: 'townsfolk',
    image: '/imgs/icons/townsfolk/washerwoman.png', custom_field: 'keep official field',
    jinxes: [{ id: 'imp', reason: 'Custom jinx survives.' }] },
  { id: 'chef', name: 'Imp', ability: 'Custom chef ability.', team: 'townsfolk', image: '/imgs/icons/townsfolk/chef.png', custom_field: 'collision ID wins' },
  { id: 'locale_custom_probe', name: 'Homebrew Probe', ability: 'Custom homebrew ability.', team: 'outsider',
    image: '/imgs/icons/outsider/drunk.png', custom_field: 'keep homebrew field' },
];

const browser = await chromium.launch();
const errors = [];
const wikiRequests = [];
const modelRequests = [];
let checks = 0;
async function within(promise, label, ms = 30000) {
  let timer;
  try { return await Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`Timed out: ${label}`)), ms); })]); }
  finally { clearTimeout(timer); }
}
function urlFor(lang) {
  const url = new URL(base); url.searchParams.set('lang', lang); url.hash = '/'; return url.href;
}
function isUiPackRequest(url, language) {
  // Development also imports the JSON as a module for its small synchronous
  // sections. The plain fetch is the UI table; production uses a hashed asset.
  return !url.searchParams.has('import') && (url.pathname.endsWith(`/${language}.json`) ||
    new RegExp(`/${language}-[^/]+\\.json$`).test(url.pathname));
}
async function contextWithIsolation() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 950 }, acceptDownloads: true, serviceWorkers: 'block' });
  // Synthetic credentials in this temporary context only; the endpoint is intercepted below.
  await context.addInitScript(() => {
    try {
      localStorage.setItem('botc-agent-selected-provider', 'custom');
      localStorage.setItem('botc-agent-provider-custom', JSON.stringify({ apiKey: 'test-only', model: 'mock-model', baseURL: 'https://mock.invalid/v1', format: 'openai' }));
    } catch { /* Ignore contexts without a storage origin. */ }
  });
  context.on('page', page => page.on('pageerror', error => errors.push(`${page.url()}: ${error.message}`)));
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === base.origin) return route.continue();
    if (url.hostname === 'mock.invalid') {
      const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST, OPTIONS' };
      if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
      modelRequests.push(route.request().postDataJSON());
      const event = value => `data: ${JSON.stringify(value)}\n\n`;
      const body = event({ id: 'test', object: 'chat.completion.chunk', created: 1, model: 'mock', choices: [{ index: 0, delta: { role: 'assistant', content: 'Mock answer' }, finish_reason: null }] })
        + event({ id: 'test', object: 'chat.completion.chunk', created: 1, model: 'mock', choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] }) + 'data: [DONE]\n\n';
      return route.fulfill({ status: 200, contentType: 'text/event-stream', headers, body });
    }
    if (['wiki.bloodontheclocktower.com', 'clocktower-wiki.gstonegames.com'].includes(url.hostname) && url.pathname === '/api.php') {
      const title = url.searchParams.get('page'); wikiRequests.push(title);
      const html = title === 'Imp' ? '<h2>Summary</h2><p>Mock official Imp excerpt.</p>' : '<h2>Summary</h2><p>Mock official reference.</p>';
      return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, json: { parse: { title, revid: 1729, text: html } } });
    }
    if (route.request().resourceType() === 'image') return route.fulfill({ status: 200, contentType: 'image/png', body: icon });
    return route.abort();
  });
  return context;
}
async function ready(page, lang) {
  await page.waitForFunction(({ code, bcp }) => {
    const query = location.hash.split('?')[1] || '';
    return document.documentElement.lang === bcp && new URLSearchParams(query).get('lang') === code;
  }, { code: lang, bcp: locales[lang][2] }, { timeout: 30000 });
  await page.locator('#language-switcher').waitFor({ state: 'visible', timeout: 30000 });
  assert.equal((await page.locator('#language-switcher').innerText()).trim(), locales[lang][1]);
}
async function choose(page, lang) {
  await page.locator('#language-switcher').click();
  await page.getByRole('menuitem', { name: locales[lang][0], exact: true }).click();
}
async function labels(_page, language) {
  return { ...tables.en, ...tables[language] };
}
async function snapshot(page, language) {
  const names = roleNames[language];
  await page.locator('#script-preview').getByText(names.imp, { exact: true }).first().waitFor({ timeout: 30000 });
  const copy = await labels(page, language);
  const original = JSON.parse(await page.getByRole('textbox', { name: copy['input.jsonLabel'], exact: true }).inputValue());
  return { original, ...names };
}
function checkSemantics(original) {
  const meta = original.find(item => item && item.id === '_meta');
  const washer = original.find(item => item && item.id === 'washerwoman');
  const chef = original.find(item => item && item.id === 'chef');
  const custom = original.find(item => item && item.id === 'locale_custom_probe');
  assert.equal(meta?.name, 'Locale Regression'); assert.equal(meta?.author, 'Locale QA'); assert.equal(meta?.custom_meta, 'keep metadata');
  assert.equal(washer?.name, 'Custom Washer'); assert.equal(washer?.ability, 'Custom washer ability.');
  assert.equal(washer?.custom_field, 'keep official field'); assert.equal(washer?.jinxes?.[0]?.reason, 'Custom jinx survives.');
  assert.equal(chef?.name, 'Imp'); assert.equal(chef?.ability, 'Custom chef ability.'); assert.equal(chef?.custom_field, 'collision ID wins');
  assert.equal(custom?.name, 'Homebrew Probe'); assert.equal(custom?.ability, 'Custom homebrew ability.'); assert.equal(custom?.custom_field, 'keep homebrew field');
}
async function generate(page, copy, value) {
  await page.getByRole('textbox', { name: copy['input.jsonLabel'], exact: true }).fill(JSON.stringify(value));
  await page.getByRole('button', { name: copy['input.generateScript'], exact: true }).click();
  await page.locator('#script-preview').getByText('Homebrew Probe', { exact: true }).first().waitFor({ timeout: 30000 });
}
async function download(page, copy, mode) {
  await page.getByRole('button', { name: copy['input.exportJson'], exact: true }).click();
  const dialog = page.getByRole('dialog');
  const event = page.waitForEvent('download', { timeout: 30000 });
  await dialog.getByText(copy[mode === 'original' ? 'dialog.exportOriginalJson' : 'dialog.exportCurrentLangJson'], { exact: true }).click();
  const file = await event;
  return { filename: file.suggestedFilename(), value: JSON.parse(await readFile(await file.path(), 'utf8')) };
}
async function checkLibrary(page, names, copy, language) {
  const toggle = page.getByRole('button', { name: copy['site.general.addCharacter'], exact: true });
  await toggle.click();
  const library = page.locator('[data-character-library]'); await library.waitFor();
  const search = library.locator('input').first();
  await search.fill(names.imp); await library.locator('[data-team-tab="all"]').click();
  for (const [id, name] of [['imp', names.imp], ['angel', names.angel], ['gardener_loric', names.gardener]]) {
    assert.ok(name, `Missing ${id} dictionary name`);
    await search.fill(name);
    const row = library.locator(`[data-character-id="${id}"]`);
    try { await row.waitFor({ timeout: 20000 }); }
    catch (error) {
      console.error('Library lookup failed:', language, id, JSON.stringify(name),
        'search:', JSON.stringify(await search.inputValue()), 'tabs:', await library.locator('[data-team-tab]').allInnerTexts(),
        'visible IDs:', await library.locator('[data-character-id]').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-character-id'))));
      throw error;
    }
    assert.ok((await row.innerText()).includes(name), `${id} is shown in the selected language`);
  }
  await toggle.click();
  await library.waitFor({ state: 'hidden' });
}
async function checkAiAndPreview(page, lang, copy, names) {
  const pack = packs[lang];
  await page.getByRole('button', { name: copy['agent.title'], exact: true }).click();
  const panel = page.locator('.st-panel'); await panel.waitFor();
  for (const [mode, keys] of [['ask', ['s1', 's2', 's3']], ['edit', ['e1', 'e2', 'e3']]]) {
    if (mode === 'edit') await panel.getByRole('button', { name: copy['agent.edit'], exact: true }).click();
    for (const key of keys) {
      const button = panel.locator('.st-prompts').getByRole('button', { name: pack.ui[`agent.${key}Short`], exact: true });
      await button.click();
      const prompt = panel.locator('.st-compose textarea:not([aria-hidden])').first();
      await page.waitForFunction(({ expected }) => document.querySelector('.st-compose textarea:not([aria-hidden])')?.value === expected,
        { expected: pack.ui[`agent.${key}`] });
      assert.equal(await prompt.inputValue(), pack.ui[`agent.${key}`]);
      checks++;
    }
  }
  await panel.getByRole('button', { name: copy['agent.ask'], exact: true }).click();
  const prompt = panel.locator('.st-compose textarea:not([aria-hidden])').first();
  const wikiStart = wikiRequests.length, modelStart = modelRequests.length;
  await prompt.fill(names.imp);
  await panel.getByRole('button', { name: pack.ui['agent.send'], exact: true }).click();
  await panel.locator('.st-reply').getByText('Mock answer', { exact: true }).waitFor({ timeout: 30000 });
  assert.ok(wikiRequests.slice(wikiStart).includes('Imp'), `${lang} alias must route to the official English Imp page`);
  assert.ok(JSON.stringify(modelRequests.slice(modelStart)).includes(`Reply in ${locales[lang][0]}`), `${lang} reply language prompt`);
  await panel.getByRole('button', { name: pack.ui['agent.clear'], exact: true }).click();
  const confirmation = page.getByRole('dialog').last();
  await confirmation.getByRole('button', { name: pack.ui['agent.clear'], exact: true }).click();
  // The intercepted mock never calls an external model.
  await panel.locator('header button[aria-label]').last().click();
  await panel.waitFor({ state: 'hidden' });
  await page.getByRole('button', { name: copy['input.exportPDF'], exact: true }).click();
  const dialog = page.getByRole('dialog', { name: pack.ImageExportDialog.title });
  await dialog.waitFor();
  await dialog.getByRole('tab', { name: pack.ImageExportDialog.printMode }).waitFor();
  await dialog.locator('[data-export-preview]').first().waitFor({ timeout: 60000 });
  await dialog.frameLocator('iframe[srcdoc]').locator('#script-preview').waitFor({ timeout: 60000 });
  await dialog.getByRole('button', { name: pack.ImageExportDialog.close, exact: true }).click();
  checks += 2;
}
async function assertNoHorizontalOverflow(page, label) {
  const dimensions = await page.evaluate(() => ({ width: document.documentElement.clientWidth,
    scroll: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) }));
  assert.ok(dimensions.scroll <= dimensions.width + 1, `${label}: horizontal overflow ${dimensions.scroll} > ${dimensions.width}`);
}

try {
  // A blocked pack must leave the existing language intact and surface the failure.
  const failure = await contextWithIsolation();
  await failure.route(/\/(?:game-vi\.json|game-vi-[^/]+\.js)(?:\?.*)?$/, route => route.abort('failed'));
  const failedPage = await failure.newPage(); await failedPage.goto(urlFor('en'), { waitUntil: 'domcontentloaded' }); await ready(failedPage, 'en');
  await choose(failedPage, 'vi'); await failedPage.getByRole('alert').getByText(packs.vi.editor.languageFailed).waitFor({ timeout: 30000 });
  await ready(failedPage, 'en'); checks++;
  await failure.close();
  console.log('Passed failed-pack fallback');

  // UI assets must also recover from a transient failure and stay cached after success.
  const uiFailure = await contextWithIsolation();
  let uiRequests = 0;
  let uiFailedPage;
  await uiFailure.route(url => isUiPackRequest(url, 'ja'), route => {
    if (route.request().frame() !== uiFailedPage.mainFrame()) return route.continue();
    uiRequests++;
    return uiRequests === 1 ? route.fulfill({ status: 503, body: 'temporary UI failure' }) : route.continue();
  });
  uiFailedPage = await uiFailure.newPage();
  await uiFailedPage.goto(urlFor('en'), { waitUntil: 'domcontentloaded' }); await ready(uiFailedPage, 'en');
  assert.equal(uiRequests, 0, 'English startup must not request the Japanese UI asset');
  await choose(uiFailedPage, 'ja');
  await uiFailedPage.getByRole('alert').getByText(packs.ja.editor.languageFailed).waitFor({ timeout: 30000 });
  await ready(uiFailedPage, 'en');
  await choose(uiFailedPage, 'ja'); await ready(uiFailedPage, 'ja');
  assert.equal(uiRequests, 2, 'failed Japanese UI asset must be requested again');
  await choose(uiFailedPage, 'en'); await ready(uiFailedPage, 'en');
  await choose(uiFailedPage, 'ja'); await ready(uiFailedPage, 'ja');
  assert.equal(uiRequests, 2, 'loaded Japanese UI asset must be cached');
  await uiFailure.close(); checks++;
  console.log('Passed UI failure retry and cache');

  // Once game data is ready, a delayed UI must still block the language commit.
  // A later selection must win even when the first UI request eventually resolves.
  const delayedUi = await contextWithIsolation();
  let releaseUi, requestedUi;
  const uiBlocked = new Promise(resolve => { releaseUi = resolve; });
  const uiRequested = new Promise(resolve => { requestedUi = resolve; });
  await delayedUi.route(url => isUiPackRequest(url, 'ja'), async route => {
    requestedUi(); await uiBlocked; await route.continue();
  });
  const delayedPage = await delayedUi.newPage();
  await delayedPage.goto(urlFor('en'), { waitUntil: 'domcontentloaded' }); await ready(delayedPage, 'en');
  const japaneseGame = /\/(?:game-ja\.json|game-ja-[^/]+\.js)(?:\?.*)?$/;
  const gameReady = delayedPage.waitForResponse(response => japaneseGame.test(response.url()), { timeout: 30000 });
  await choose(delayedPage, 'ja');
  await within(uiRequested, 'delayed Japanese UI request'); await gameReady;
  await ready(delayedPage, 'en');
  await choose(delayedPage, 'fr'); await ready(delayedPage, 'fr');
  const uiResponse = delayedPage.waitForResponse(response => isUiPackRequest(new URL(response.url()), 'ja'));
  releaseUi(); await uiResponse; await delayedPage.waitForTimeout(250);
  await ready(delayedPage, 'fr');
  await delayedUi.close(); checks++;
  console.log('Passed delayed-UI commit and language-switch race');

  const context = await contextWithIsolation();
  let releaseJapanese, requestedJapanese;
  const blocked = new Promise(resolve => { releaseJapanese = resolve; });
  const requested = new Promise(resolve => { requestedJapanese = resolve; });
  const japanesePack = /\/(?:game-ja\.json|game-ja-[^/]+\.js)(?:\?.*)?$/;
  await context.route(japanesePack, async route => { requestedJapanese(); await blocked; await route.continue(); });
  const page = await context.newPage(); page.setDefaultTimeout(30000);
  await page.goto(urlFor('en'), { waitUntil: 'domcontentloaded' }); await ready(page, 'en');
  await choose(page, 'ja'); await within(requested, 'delayed Japanese pack request');
  await choose(page, 'fr'); await ready(page, 'fr');
  const japaneseResponse = page.waitForResponse(response => japanesePack.test(response.url()));
  releaseJapanese(); await japaneseResponse; await page.waitForTimeout(250);
  await ready(page, 'fr'); await context.unroute(japanesePack); checks++;
  console.log('Passed rapid language-switch race');

  await choose(page, 'en'); await ready(page, 'en');
  let copy = await labels(page, 'en'); await generate(page, copy, fixture);
  const baseline = (await snapshot(page, 'en')).original; checkSemantics(baseline);

  for (const lang of Object.keys(locales)) {
    console.log(`Checking ${lang}`);
    await choose(page, lang); await ready(page, lang);
    let state = await snapshot(page, lang); assert.deepEqual(state.original, baseline, `${lang} switch preserves the input`);
    await page.locator('#script-preview').getByText('Locale Regression', { exact: true }).first().waitFor();
    await page.locator('#script-preview').getByText('Custom Washer', { exact: true }).first().waitFor();
    await page.locator('#script-preview').getByText('Custom washer ability.', { exact: true }).first().waitFor();
    await page.locator('#script-preview').getByText('Custom jinx survives.').first().waitFor();
    await assertNoHorizontalOverflow(page, `${lang} desktop`);
    copy = await labels(page, lang);
    await checkLibrary(page, state, copy, lang);
    const current = await download(page, copy, 'current'); checkSemantics(current.value);
    assert.equal(current.value.find(item => item?.id === 'imp')?.name, state.imp, `${lang} current-language JSON`);
    assert.ok(current.filename.endsWith('.json'));
    await generate(page, copy, current.value); checkSemantics((await snapshot(page, lang)).original);
    const original = await download(page, copy, 'original'); checkSemantics(original.value);
    await generate(page, copy, baseline);
    assert.deepEqual((await snapshot(page, lang)).original, baseline, `${lang} original JSON round trip`);

    await page.reload({ waitUntil: 'domcontentloaded' }); await ready(page, lang);
    assert.deepEqual((await snapshot(page, lang)).original, baseline, `${lang} refresh preserves input`);
    await page.goto(urlFor(lang), { waitUntil: 'domcontentloaded' }); await ready(page, lang);
    assert.deepEqual((await snapshot(page, lang)).original, baseline, `${lang} direct URL preserves input`);
    checks += 8;

    if (['ja', 'fr', 'ko', 'ru'].includes(lang)) {
      copy = await labels(page, lang); state = await snapshot(page, lang);
      await checkAiAndPreview(page, lang, copy, state);
    }
    console.log(`Passed ${lang}: menu, URL, refresh, roles, JSON round trip and desktop layout`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  for (const lang of Object.keys(locales)) {
    await choose(page, lang); await ready(page, lang); await assertNoHorizontalOverflow(page, `${lang} mobile`); checks++;
  }
  assert.deepEqual(errors, [], 'uncaught browser errors');
  await context.close();
  console.log(`Locale regression passed: ${Object.keys(locales).length} languages, ${checks} grouped checks, four AI/print-preview locales; all external requests intercepted.`);
} finally {
  await browser.close();
}
