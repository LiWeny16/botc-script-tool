import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';
import { preview } from 'vite';

const read = path => JSON.parse(fs.readFileSync(path, 'utf8'));
const script = read('public/scripts/自定义剧本/example.json');
const ja = read('src/utils/i18n/locales/ja.json').templates.seventh_chair;
script.push({
  id: 'custom_rule_1', team: 'special_rule',
  title: { cn: '第七把交椅', en: 'The Seventh Chair', ja: ja.title },
  content: {
    cn: '在游戏开始时，第七个座位是空的，但正常发角色。每局游戏限一次，说书人可以代表第七个座位发言，并可以参与提名。说书人决定在扮演第七个座位的角色时，该如何行动。',
    en: 'At game start, the 7th seat is empty but gets a role.',
    ja: ja.content,
  },
});

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'silent' });
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1520, height: 803 }, serviceWorkers: 'block' });
const errors = [];
const fonts = new Set();
page.on('pageerror', error => errors.push(error.message));
let resumeFont, resumeLanguage;
const fontGate = new Promise(resolve => { resumeFont = resolve; });
const languageGate = new Promise(resolve => { resumeLanguage = resolve; });

async function choose(name) {
  await page.locator('#language-switcher').click();
  await page.getByRole('menuitem', { name, exact: true }).click();
  await page.getByRole('menu').waitFor({ state: 'detached' });
}

async function ready(lang, title, timeout = 4000) {
  await page.waitForFunction(([lang, title]) => {
    const frame = document.querySelector('[data-a4-guide-preview] iframe');
    const hasRule = doc => doc?.querySelector('.special-rule')?.textContent.includes(title);
    return document.documentElement.lang === lang && hasRule(document) &&
      frame?.dataset.a4Status === 'ready' && hasRule(frame.contentDocument) &&
      document.querySelector('[data-a4-page-status]');
  }, [lang, title], { timeout });
}

try {
  await page.addInitScript(json => {
    if (window !== parent) return;
    localStorage.setItem('botc-script-data', JSON.stringify({
      version: 2, timestamp: Date.now(), originalJson: json, normalizedJson: '', customTitle: '', customAuthor: '',
    }));
    window.lastMeasures = [];
    window.addEventListener('message', event => {
      const frame = document.querySelector('[data-a4-guide-preview] iframe');
      if (event.source === frame?.contentWindow && event.data?.type === 'botc-export-rendered') {
        window.lastMeasures.push(event.data.requestId);
      }
    });
  }, JSON.stringify(script));
  await page.route('**/*', async route => {
    const url = route.request().url();
    if (!url.startsWith(base)) return route.abort();
    if (url.includes('/font/')) fonts.add(url.split('/').pop());
    if (url.endsWith('/jicao-supplement.woff2')) await fontGate;
    if (/\/site-ja-[^/]+\.json$/.test(url)) await languageGate;
    return route.continue();
  });
  await page.goto(base + '#/?lang=en', { waitUntil: 'domcontentloaded' });
  await ready('en', 'The Seventh Chair', 30000);
  const release = await (await page.request.get(base + 'version.json')).json();
  const previewUrl = await page.locator('[data-a4-guide-preview] iframe').getAttribute('src');
  assert.equal(new URL(previewUrl, base).searchParams.get('_build'), release.build, 'A4 preview must use the editor build');
  const progress = page.locator('.resource-progress');
  await progress.waitFor({ state: 'detached' });
  await choose('日本語');
  const label = progress.locator('span');
  await page.waitForFunction(() => {
    const bar = document.querySelector('.resource-progress');
    return bar?.getAttribute('aria-valuenow') === '50' && +getComputedStyle(bar.querySelector('span')).opacity === 1;
  }, null, { timeout: 5000 });
  assert.match(await label.innerText(), /50%/);
  assert.match(await progress.getAttribute('aria-valuetext'), /50%/);
  resumeLanguage();
  await ready('ja', ja.title);
  await page.waitForFunction(() => document.fonts.status === 'loading');
  await progress.waitFor({ state: 'detached', timeout: 3000 });
  await choose('Simplified Chinese');
  await ready('zh-CN', '第七把交椅');
  await choose('English');
  await ready('en', 'The Seventh Chair');
  await progress.waitFor({ state: 'detached', timeout: 3000 });
  assert.ok(fonts.has('jicao-supplement.woff2'));
  assert.ok(!fonts.has('HYJiFengTiU.woff2'), 'Built-in script must not fetch the full font');
  // The old preview hit a 15s timeout even if the new language needed no CJK fonts.
  await page.waitForTimeout(15500);
  await ready('en', 'The Seventh Chair');
  assert.equal(await progress.count(), 0);
  assert.equal(await page.evaluate(() => document.fonts.status), 'loading');
  assert.doesNotMatch(await page.locator('[data-a4-layout-guide]').innerText(), /timed out/i);

  await choose('Simplified Chinese');
  await ready('zh-CN', '第七把交椅');
  await progress.waitFor({ state: 'detached' });
  const request = await page.evaluate(() => {
    window.lastMeasures = [];
    return Number(document.querySelector('[data-a4-guide-preview] iframe').dataset.a4RequestId);
  });
  resumeFont();
  await page.waitForFunction(id => document.fonts.status === 'loaded' && window.lastMeasures.includes(id), request, { timeout: 4000 });
  await ready('zh-CN', '第七把交椅');
  assert.deepEqual(errors, []);
  console.log('Language progress, non-blocking fonts, A4 timeout and late font remeasurement passed.');
} finally {
  resumeFont();
  resumeLanguage();
  await browser.close();
  await server.close();
}
