// Inspect local UI surfaces without credentials or external requests.
// BASE_URL=http://127.0.0.1:5318/ node scripts/test-locale-surfaces.mjs
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:5318/');
const languages = { ja: 'ja', fr: 'fr', ko: 'ko', ru: 'ru', pl: 'pl', th: 'th', vi: 'vi' };
const packs = Object.fromEntries(await Promise.all(Object.keys(languages).map(async lang => [lang,
  JSON.parse(await readFile(new URL(`../src/utils/i18n/locales/${lang}.json`, import.meta.url), 'utf8'))])));
const names = JSON.parse(await readFile(new URL('../src/data/locales/game-names.json', import.meta.url), 'utf8'));
const output = new URL('../artifacts.local/i18n/', import.meta.url);
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
const observations = [], failures = [], errors = [];
let checks = 0;

function address(lang, path = '/') {
  const result = new URL(base);
  result.hash = `${path}?lang=${lang}`;
  return result.href;
}
async function ready(page, lang, path = '/') {
  await page.goto(address(lang, path), { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(code => document.documentElement.lang === code, languages[lang], { timeout: 30000 });
  await page.locator('#language-switcher').waitFor({ timeout: 30000 });
  await page.evaluate(() => window.scrollTo(0, 0));
}
async function inspect(page, lang, label, root, screenshot = false) {
  await page.waitForTimeout(400); // MUI drawers and dialogs animate into their final bounds.
  const size = await page.evaluate(() => ({ width: document.documentElement.clientWidth,
    scroll: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) }));
  assert.ok(size.scroll <= size.width + 1, `${label}: page horizontal overflow ${size.scroll}/${size.width}`);
  const metrics = await root.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return { tag: el.tagName, left: Math.round(rect.left), right: Math.round(rect.right), width: el.clientWidth, scroll: el.scrollWidth,
      text: el.innerText.replace(/\s+/g, ' ').slice(0, 1200) };
  });
  assert.ok(metrics.left >= -1 && metrics.right <= size.width + 1, `${label}: surface extends outside viewport ${metrics.left}..${metrics.right}/${size.width}`);
  if (metrics.tag !== 'BODY') assert.ok(metrics.scroll <= metrics.width + 2, `${label}: surface horizontal overflow ${metrics.scroll}/${metrics.width}`);
  observations.push({ lang, label, ...metrics });
  if (screenshot) await page.screenshot({ path: new URL(`${lang}-${label}.png`, output).pathname.slice(process.platform === 'win32' ? 1 : 0) });
  checks++;
}
async function runSurface(lang, mode, context) {
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const ui = packs[lang].ui;
  page.on('pageerror', error => errors.push(`${lang}/${mode}: ${error.message}`));
  const section = async (name, work) => {
    try { await work(); console.log(`  ${name}: ok`); }
    catch (error) {
      const message = `${lang}/${mode}/${name}: ${error.message.split('\n')[0]}`;
      failures.push(message); console.error(message);
      if (name === 'all-characters') console.error('  State:', JSON.stringify(await page.evaluate(() => ({ href: location.href, lang: document.documentElement.lang }))));
      if (name === 'all-characters') console.error('  Bounds:', JSON.stringify(await page.evaluate(() => Object.fromEntries(
        ['#all-chars-controls', '#all-chars-summary', '#script-preview', '#night-order-left', '#night-order-right', '#main_script']
          .map(selector => { const el = document.querySelector(selector); const box = el?.getBoundingClientRect();
            return [selector, el ? { left: Math.round(box.left), right: Math.round(box.right), width: el.clientWidth, scroll: el.scrollWidth } : null]; })))));
      if (name === 'all-characters') console.error('  Main children:', JSON.stringify(await page.evaluate(() => {
        const root = document.querySelector('#main_script');
        const rows = [];
        function visit(el, depth) { const b = el.getBoundingClientRect();
          if (b.right > 389 || el.scrollWidth > el.clientWidth + 2) rows.push({ depth, tag: el.tagName, cls: typeof el.className === 'string' ? el.className.slice(0, 90) : '', left: Math.round(b.left), right: Math.round(b.right), width: el.clientWidth, scroll: el.scrollWidth });
          if (depth < 4) for (const child of el.children) visit(child, depth + 1);
        } visit(root, 0); return rows.slice(0, 30);
      })));
      await ready(page, lang).catch(() => {});
    }
  };
  await section('settings', async () => {
    await ready(page, lang);
    await page.getByRole('button', { name: ui['ui.adjustUI'].trim(), exact: true }).click();
    const drawer = page.locator('.MuiDrawer-root .MuiPaper-root').first();
    await drawer.getByText(ui['ui.settings'], { exact: true }).waitFor();
    await drawer.getByPlaceholder(ui['ui.searchSettings']).fill(ui['ui.category.backgroundSettings']);
    await drawer.getByText(ui['ui.category.backgroundSettings'], { exact: true }).first().waitFor();
    await inspect(page, lang, `${mode}-settings`, drawer, true);
    await page.locator('.MuiDrawer-root button').nth(1).click();
  });
  await section('share', async () => {
    if (!(await page.getByRole('button', { name: ui['input.shareScript'], exact: true }).isVisible())) await ready(page, lang);
    await page.getByRole('button', { name: ui['input.shareScript'], exact: true }).click();
    const dialog = page.getByRole('dialog').last();
    await dialog.getByText(ui['share.loginPrompt'], { exact: true }).waitFor();
    await inspect(page, lang, `${mode}-share`, dialog, mode === 'mobile');
    await dialog.getByRole('button', { name: ui['common.close'], exact: true }).click();
  });
  await section('ai-settings', async () => {
    await page.getByRole('button', { name: ui['agent.title'], exact: true }).click();
    const panel = page.locator('.st-panel'); await panel.waitFor();
    await panel.getByRole('button', { name: ui['agent.apiConfig'], exact: true }).first().click();
    const dialog = page.getByRole('dialog').last();
    await dialog.locator('#agent-settings-title').getByText(ui['agent.apiConfig'], { exact: true }).waitFor();
    await dialog.getByRole('button', { name: new RegExp(ui['agent.advanced'].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).click();
    await dialog.getByText(ui['agent.baseUrl'], { exact: true }).first().waitFor();
    await inspect(page, lang, `${mode}-ai-settings`, dialog, true);
    await dialog.getByRole('button', { name: ui['common.cancel'], exact: true }).click();
    await panel.getByRole('button', { name: ui['common.close'], exact: true }).click();
  });
  await section('rich-text', async () => {
    await page.locator('.inline-state-rules').first().dblclick({ force: true });
    const dialog = page.getByRole('dialog').last();
    await dialog.getByText(packs[lang].ExplanationEditorDialog.title, { exact: true }).waitFor();
    await inspect(page, lang, `${mode}-rich-text`, dialog, mode === 'mobile');
    await page.keyboard.press('Escape');
  });
  await section('repository', async () => {
    await ready(page, lang, '/repo');
    await page.getByText(ui['repo.title'], { exact: true }).first().waitFor();
    await page.getByPlaceholder(ui['repo.searchPlaceholder']).fill('xyz-no-match');
    await page.getByText(ui['repo.noResults'], { exact: true }).waitFor();
    await inspect(page, lang, `${mode}-repository`, page.locator('body'), mode === 'mobile');
  });
  await section('all-characters', async () => {
    await ready(page, lang, '/all-characters');
    await page.locator('#all-chars-header').getByText(ui['app.allCharacters'], { exact: true }).waitFor();
    await page.locator('#all-chars-summary').getByText(names[lang].imp, { exact: false }).first().waitFor();
    await inspect(page, lang, `${mode}-all-characters`, page.locator('#all-chars-controls'), mode === 'mobile');
  });
  await page.close();
}

try {
  for (const [mode, viewport] of Object.entries({ desktop: { width: 1280, height: 900 }, mobile: { width: 390, height: 844 } }).filter(([name]) => !process.env.MODES || process.env.MODES.split(',').includes(name))) {
    for (const lang of Object.keys(languages).filter(code => !process.env.LOCALES || process.env.LOCALES.split(',').includes(code))) {
      const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
      await context.route('**/*', route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
      console.log(`Checking ${lang} ${mode}`);
      try { await runSurface(lang, mode, context); } finally { await context.close(); }
    }
  }
  const suffix = [process.env.MODES, process.env.LOCALES].filter(Boolean).join('-').replaceAll(',', '-') || 'all';
  await writeFile(new URL(`surface-observations-${suffix}.json`, output), JSON.stringify({ checks, failures, errors, observations }, null, 2) + '\n');
  console.log(`Inspected ${checks} surfaces; failures=${failures.length}; page errors=${errors.length}.`);
  if (failures.length || errors.length) {
    for (const issue of [...failures, ...errors]) console.error(issue);
    process.exitCode = 1;
  }
} finally {
  await browser.close();
}
