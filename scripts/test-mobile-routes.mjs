// Verify repository and all-character pages fit a mobile viewport for every locale.
// BASE_URL=http://127.0.0.1:5318/ node scripts/test-mobile-routes.mjs
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:5318/');
const locales = { cn: 'zh-CN', en: 'en', de: 'de', es: 'es', ja: 'ja', fr: 'fr', ko: 'ko', ru: 'ru', pl: 'pl', th: 'th', vi: 'vi' };
const browser = await chromium.launch();
const failures = [];
let checks = 0;
try {
  for (const [language, bcp] of Object.entries(locales).filter(([code]) => !process.env.LOCALES || process.env.LOCALES.split(',').includes(code))) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await context.route('**/*', route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
    const page = await context.newPage();
    try {
      for (const path of ['/repo', '/all-characters']) {
        const url = new URL(base); url.hash = `${path}?lang=${language}`;
        await page.goto(url.href, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(expected => document.documentElement.lang === expected, bcp, { timeout: 30000 });
        await page.locator(path === '/repo' ? '#language-switcher' : '#all-chars-header').waitFor({ timeout: 30000 });
        const bounds = await page.evaluate(() => ({ width: document.documentElement.clientWidth,
          scroll: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) }));
        assert.ok(bounds.scroll <= bounds.width + 1, `${language} ${path}: ${bounds.scroll}/${bounds.width}`);
        checks++;
      }
      console.log(`Passed ${language}: repository and all characters`);
    } catch (error) {
      failures.push(error.message);
      console.error('State', language, JSON.stringify(await page.evaluate(() => ({ href: location.href, lang: document.documentElement.lang,
        preview: [...document.querySelectorAll('#main_script, #script-preview, #all-chars-controls, #all-chars-summary')].map(el => ({ id: el.id, width: el.clientWidth, scroll: el.scrollWidth })) })).catch(() => ({}))));
      console.error('Overflow', JSON.stringify(await page.evaluate(() => {
        const root = document.querySelector('#main_script'), out = [];
        function walk(el, depth) { const rect = el.getBoundingClientRect();
          if (rect.right > 391 || el.scrollWidth > el.clientWidth + 2) {
            out.push({ depth, tag: el.tagName, cls: typeof el.className === 'string' ? el.className.slice(0, 60) : '', text: (el.children.length ? '' : el.textContent || '').slice(0, 80), left: Math.round(rect.left), right: Math.round(rect.right), w: el.clientWidth, s: el.scrollWidth });
            if (depth < 16) for (const child of el.children) walk(child, depth + 1);
          }
        } if (root) walk(root, 0); return out.slice(0, 30);
      }).catch(() => [])));
    }
    finally { await context.close(); }
  }
  if (failures.length) { for (const failure of failures) console.error(failure); process.exitCode = 1; }
  else console.log(`Passed ${checks} mobile route checks.`);
} finally { await browser.close(); }
