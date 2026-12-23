// BASE_URL=http://127.0.0.1:4173/ node scripts/test-docs.mjs (Vite preview or dev server)
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4173/');
const browser = await chromium.launch();
const errors = [];
try {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  await context.route('**/*', r => new URL(r.request().url()).origin === base.origin ? r.continue() : r.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror', error => errors.push(error.message));
  // Keep the test independent of the system clipboard.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.copiedExample = text; } } });
  });
  let checked = 0;
  for (const [lang, root, term] of [['cn', '/docs/zh-cn/', '相克'], ['en', '/docs/', 'jinx'], ['es', '/docs/es/', 'interacción']]) {
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto(new URL(root, base).href);
    const consent = page.locator('#botc-analytics-consent [data-choice="accept"]');
    if (await consent.isVisible()) await consent.click();
    const paths = await page.locator('.tile').evaluateAll(links => links.map(a => a.href));
    assert.equal(paths.length, 17);
    await page.locator('.hero a.primary').click();
    await page.locator('pre button').click();
    assert.ok(JSON.parse(await page.evaluate(() => window.copiedExample)).includes('imp'));
    await page.keyboard.press('Control+k');
    await page.locator('dialog input').fill(term);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForURL('**/custom-jinx/#section-*');
    assert.ok(await page.locator('h2:target').count());
    await page.locator('.languages summary').click();
    await page.locator('.languages a[lang="en"]').click();
    await page.waitForURL('**/docs/custom-jinx/');
    await page.setViewportSize({ width: 360, height: 800 });
    await page.locator('#menu').click();
    await page.locator('#nav a[href="/docs/print-pdf/"]').click();
    await page.waitForURL('**/docs/print-pdf/');
    for (const url of [new URL(root, base).href, ...paths]) {
      const response = await page.goto(url);
      assert.equal(response.status(), 200, url);
      assert.equal(await page.locator('h1').count(), 1);
      assert.ok(await page.evaluate(() => [...document.images].every(img => img.naturalWidth > 0)), url);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Overflow on ${url}`);
      checked++;
    }
    await page.goto(new URL(root, base).href);
    await page.locator('.hero a[href^="/examples/"]').click();
    await page.locator('article img[src="/manual/ravenswood.png"]').waitFor();
    const download = page.waitForEvent('download');
    await page.locator('article a[download][href$=".json"]').click();
    assert.equal((await download).suggestedFilename(), 'ravenswood.json');
    const recorded = await page.evaluate(() => window.dataLayer?.find(event => event[1] === 'docs_action')?.[2]);
    if (await page.locator('script[src*="googletagmanager"]').count()) {
      assert.equal(recorded?.action, 'sample_json');
      assert.equal(recorded.guide, new URL(page.url()).pathname);
    }
    await page.locator('article a[href*="/repo/preview"]').click();
    await page.locator('#script-preview').getByText('Ravenswood', { exact: true }).first().waitFor();
    for (const path of ['/', '/repo', '/all-characters']) {
      await page.goto(new URL(`/?lang=${lang}#${path}`, base).href);
      await page.locator('#language-switcher').waitFor();
      const link = page.locator(`a[href="${root}"][target="_blank"]`);
      await link.waitFor();
      assert.equal(await page.locator('a[href*="image-gen"]').count(), 0);
      assert.doesNotMatch(await page.locator('body').innerText(), /image gen/i);
      if (path === '/') {
        await page.locator('.app-startup').waitFor({ state: 'detached' });
        assert.equal(await page.locator('h1').count(), 1, 'the editor keeps its heading after startup');
        for (const href of [root + 'homebrew/', root + 'translate-script/', root.replace('/docs/', '/examples/')]) {
          const guide = page.locator(`nav a[href="${href}"]`);
          assert.ok(await guide.isVisible(), `editor links to ${href}`);
          assert.equal(await guide.getAttribute('target'), '_blank', 'a guide keeps the current script open');
        }
        const opened = page.waitForEvent('popup');
        await link.click();
        const tab = await opened;
        await tab.waitForURL(new URL(root, base).href);
        await tab.close();
      }
    }
    console.log(`Passed ${lang} navigation, copy, search, headings, images and mobile layout.`);
  }
  const exercise = await context.newPage();
  exercise.setDefaultTimeout(15000);
  await exercise.goto(new URL('/docs/homebrew/', base).href);
  const file = exercise.waitForEvent('download');
  await exercise.locator('article a[download][href="/examples/archivist.json"]').click();
  const json = await readFile(await (await file).path(), 'utf8');
  const archivist = JSON.parse(json).find(role => role.id === 'my_archivist');
  assert.ok(archivist.firstNight > 0 && archivist.otherNight === 0);
  await exercise.locator('article a[href*="/repo/preview?json="]').click();
  await exercise.locator('#script-preview').getByText(archivist.jinxes[0].reason).first().waitFor();
  await exercise.goto(new URL('/?lang=en', base).href);
  await exercise.getByRole('textbox', { name: 'Script JSON', exact: true }).fill(json);
  await exercise.getByRole('button', { name: 'Generate Script', exact: true }).click();
  const preview = exercise.locator('#script-preview');
  await preview.getByText('Chef', { exact: true }).first().waitFor();
  await exercise.locator('#language-switcher').click();
  await exercise.getByRole('menuitem', { name: 'Simplified Chinese', exact: true }).click();
  await preview.getByText('厨师', { exact: true }).first().waitFor();
  for (const text of [archivist.name, archivist.ability]) {
    await preview.getByText(text, { exact: true }).first().waitFor();
  }
  // The rule is rendered with a localized label in the same text node.
  await preview.getByText(archivist.jinxes[0].reason).first().waitFor();
  console.log('Verified Archivist download, import, Chinese localization and custom jinx.');
  await exercise.close();
  const reader = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  await reader.route('**/*', route => {
    const url = new URL(route.request().url());
    return url.origin === base.origin ? route.continue() : route.abort();
  });
  await reader.goto(base.href);
  await reader.locator('noscript a[href="/docs/choose-a-tool/"]').click();
  await reader.locator('article table a[href="/examples/"]').click();
  assert.equal(await reader.locator('article a[download]').count(), 3);
  if (await reader.locator('script[src="/analytics-consent.js"]').count()) {
    await reader.goto(new URL('/scripts/', base).href);
    await reader.getByRole('link', { name: 'Trouble Brewing', exact: true }).click();
    const href = await reader.getByRole('link', { name: 'Preview and print in English' }).getAttribute('href');
    await page.goto(new URL(href, base).href);
    await page.locator('#script-preview').getByText('Washerwoman', { exact: true }).first().waitFor();
  }
  await reader.close();
  assert.deepEqual(errors, []);
  console.log(`Verified ${checked} documentation pages and all three editor entry points.`);
} finally {
  await browser.close();
}
