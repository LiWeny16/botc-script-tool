// Run against pnpm dev, or set BASE_URL to a local Vite preview. No external traffic.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';

const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:5173/');
const manifest = readJson('public/scripts/json/manifest.json');
const entries = [...manifest.scripts, ...manifest.links];
const { email } = readJson('src/utils/contact.json');
assert.equal(new Set(entries.map(item => item.id)).size, entries.length);
for (const item of entries) {
  assert.ok(item.name && item.author && item.sourceName && !item.sourceUnverified, 'Missing source for ' + item.name);
  const source = new URL(item.sourceUrl);
  assert.ok(source.protocol === 'https:' && !source.username && !source.password);
  if (item.cover) {
    assert.match(item.cover.blur, /^data:image\/webp;base64,/);
    assert.ok(item.cover.blur.length < 1500);
    assert.ok(fs.statSync('public' + item.cover.src).size < 150000);
  }
  if (item.roleArt) assert.ok(fs.existsSync('public' + item.roleArt));
  if (item.roles) assert.equal(item.roleCount, item.roles.length);
  else {
    assert.match(item.jsonUrl, /^https:\/\//);
    assert.ok(item.featuredIds.length && item.featuredIds.every(id => manifest.roleNames[id]));
  }
}
const find = title => entries.find(item => item.nameEn === title || item.name === title);
const cat = find('Catfishing');
const tb = find('Trouble Brewing');
const bmr = find('Bad Moon Rising');
const sv = find('Sects & Violets');
const long = find('疯 哑 急');
const errors = [];
const browser = await chromium.launch();
const page = await browser.newPage({ serviceWorkers: 'block', viewport: { width: 1350, height: 720 } });
page.on('pageerror', error => errors.push(error.message));
page.setDefaultTimeout(12000);
const cards = page.locator('.catalog-card');
const tabs = page.locator('.catalog-categories button');
const search = page.getByRole('searchbox');
const source = page.locator('.catalog-source');
const dialog = page.getByRole('dialog');
const mail = page.locator('.catalog-notice a');
let downloads = 0;
let failPreview = false;
let failCatalog = false;
let allowCover;
const coverDelay = new Promise(resolve => { allowCover = resolve; });
const blocked = new Set([bmr.cover.src, sv.cover.src, sv.roleArt]);
const count = async n => {
  await page.waitForFunction(expected => document.querySelectorAll('.catalog-card').length === expected, n);
};
const visit = async params => {
  await page.goto(base.href + '#/repo?' + params, { waitUntil: 'domcontentloaded' });
  await cards.first().waitFor();
};
const noOverflow = async () => assert.equal(await page.evaluate(() =>
  document.documentElement.scrollWidth > document.documentElement.clientWidth + 1), false, page.url());
try {
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin === base.origin) {
      if (url.pathname === tb.cover.src) await coverDelay;
      if (blocked.has(url.pathname)) return route.abort();
      if (failCatalog && url.pathname === '/scripts/json/manifest.json') return route.fulfill({ status: 503 });
      return route.continue();
    }
    if (manifest.links.some(item => item.jsonUrl === url.href)) {
      downloads++;
      assert.equal(url.href, cat.jsonUrl);
      return route.fulfill({
        status: failPreview ? 503 : 200, headers: { 'Access-Control-Allow-Origin': '*' },
        json: [{ id: '_meta', name: cat.name, author: cat.author, logo: 'https://example.invalid/missing.png' }, 'imp', 'chef'],
      });
    }
    return route.abort();
  });
  await visit('category=all&lang=en');
  await count(12);
  assert.equal(await source.count(), 12);
  assert.ok((await mail.getAttribute('href')).startsWith('mailto:' + email));
  await cards.first().locator('.catalog-blur').waitFor();
  assert.equal(await cards.first().locator('.catalog-art').getAttribute('data-cover-state'), 'loading');
  await cards.nth(1).locator('[data-cover-state=ready] .is-roles').waitFor();
  await cards.nth(2).locator('[data-cover-state=fallback] .catalog-signet').waitFor();
  assert.equal(await cards.nth(2).locator('img').count(), 0);
  assert.ok(await page.locator('.catalog-card .catalog-cover').count() < 11, 'offscreen covers should be deferred');
  allowCover();
  await cards.first().locator('[data-cover-state=ready]').waitFor();
  await page.locator('.catalog-pages .MuiPaginationItem-page').filter({ hasText: /^2$/ }).click();
  assert.match(page.url(), /page=2/);
  await page.locator('.catalog-results [role=combobox]').click();
  await page.getByRole('option', { name: '24', exact: true }).click();
  await count(24);
  assert.ok(!page.url().includes('page='));
  await page.locator('.catalog-page-controls button').last().click();
  assert.match(page.url(), /page=2/);
  const oldUrl = page.url();
  // A local entry is available towards the end of page two.
  const local = cards.filter({ hasText: "LGBT's Party V3" });
  await local.waitFor();
  await local.locator('.catalog-art').scrollIntoViewIfNeeded();
  const backScroll = await page.evaluate(() => scrollY);
  assert.ok(backScroll > 300);
  await local.locator('.catalog-art').click({ force: true });
  await page.locator('#script-preview').first().waitFor();
  assert.equal(await page.evaluate(() => scrollY), 0);
  await page.locator('#preview-control-box button').first().click();
  await count(24);
  assert.equal(page.url(), oldUrl);
  assert.ok(Math.abs(await page.evaluate(() => scrollY) - backScroll) < 30, 'restore scroll after preview');
  await tabs.last().click();
  await count(manifest.scripts.filter(item => item.category === 'custom').length);
  const text = cards.filter({ hasText: long.name }).locator('p');
  assert.ok(await text.evaluate(el => el.scrollHeight > el.clientHeight && el.clientHeight <= 42));
  const heights = await cards.evaluateAll(list => list.map(el => el.offsetHeight));
  assert.ok(Math.max(...heights) - Math.min(...heights) < 2);
  await search.fill('疯哑急');
  await count(1);
  await cards.first().locator('footer button').click();
  assert.equal(await dialog.locator('.catalog-description').textContent(), long.description);
  assert.equal(await dialog.locator('.catalog-source').getAttribute('href'), long.sourceUrl);
  const link = new URL(await dialog.locator('a[href^="mailto:"]').getAttribute('href'));
  assert.ok(link.searchParams.get('body').includes(long.sourceUrl));
  assert.ok(link.searchParams.get('subject').includes(long.name));
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await search.fill('Catfishing');
  await page.locator('.catalog-empty button').click();
  await count(1);
  assert.equal(await search.inputValue(), 'Catfishing');
  await search.fill('Emily widow');
  await count(1);
  assert.equal(await source.getAttribute('href'), cat.sourceUrl);
  assert.equal(downloads, 0, 'no remote JSON requested when browsing');
  await cards.first().locator('h2 a').click();
  await page.locator('#script-preview').first().waitFor();
  const chef = readJson('src/data/display-art.json').find(icon => icon.original.endsWith('/chef.png'));
  await page.locator('#script-preview img[src="/imgs/display/' + chef.key + '.webp"]').first().waitFor();
  await page.locator('#script-preview [data-title-image]').waitFor({ state: 'detached' });
  assert.ok((await page.locator('#script-preview').first().innerText()).includes(cat.name));
  assert.ok(downloads > 0);
  assert.ok((await page.locator('#preview-control-box').innerText()).includes(cat.author));
  assert.equal(await page.locator('#preview-control-box a[target="_blank"]').last().getAttribute('href'), cat.sourceUrl);
  failPreview = true;
  const direct = page.url();
  await page.goto('about:blank');
  await page.goto(direct);
  await page.locator('a.MuiButton-root[href="' + cat.sourceUrl + '"]').waitFor();
  assert.ok((await mail.getAttribute('href')).includes(encodeURIComponent(cat.sourceUrl)));
  failCatalog = true;
  await page.goto('about:blank');
  await visit('category=official&lang=cn');
  await page.locator('.catalog-warning').waitFor();
  await count(3);
  failCatalog = false;
  await page.locator('.catalog-warning button').click();
  await count(5);
  await search.fill('secret whispering');
  await count(1);
  assert.equal(await cards.first().locator('h2').innerText(), '窃窃私语');
  for (const lang of ['cn', 'en', 'ja', 'ko', 'de', 'es', 'fr', 'ru', 'pl', 'vi', 'th']) {
    const labels = readJson('src/utils/i18n/locales/site-' + lang + '.json');
    await page.goto('about:blank');
    await page.setViewportSize({ width: 320, height: 790 });
    await visit('category=all&lang=' + lang);
    await page.locator('.catalog-notice').filter({ hasText: labels['site.catalog.notice'] }).waitFor();
    assert.equal(await search.getAttribute('placeholder'), labels['site.catalog.search']);
    await noOverflow();
    await page.setViewportSize({ width: 390, height: 844 });
    await noOverflow();
  }
  assert.deepEqual(errors, []);
  console.log('Catalog verified:', entries.length, 'credits, fallback covers, lazy loading, search, paging, previews, offline retry, 11 locales.');
} finally {
  allowCover();
  await browser.close();
}
