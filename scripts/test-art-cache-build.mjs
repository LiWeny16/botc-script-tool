import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';

const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel: 'silent' });
const browser = await chromium.launch();

async function verifyDefaultFonts(language, expected) {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.goto(server.resolvedUrls.local[0] + '#/?lang=' + language, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-a4-page-status]').first().waitFor();
    const paths = await page.evaluate(async () => {
      const preview = document.querySelector('[data-a4-guide-preview] iframe').contentWindow;
      return Promise.all([window, preview].map(async view => {
        await view.document.fonts.ready;
        return [...new Set(view.performance.getEntriesByType('resource')
          .map(r => new URL(r.name).pathname).filter(path => path.startsWith('/font/')))].sort();
      }));
    });
    for (const files of paths) assert.deepEqual(files, expected, language + ' default editor and A4 fonts');
    await page.waitForFunction(keys => new Promise(resolve => {
      const request = indexedDB.open('botc-art-assets-v1');
      request.onsuccess = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('images')) { db.close(); return resolve(false); }
        const items = db.transaction('images').objectStore('images').getAllKeys();
        items.onsuccess = () => resolve(keys.every(key => items.result.includes(key)));
        db.close();
      };
    }), expected);
    await page.close();
    const reopened = await context.newPage();
    await reopened.goto(server.resolvedUrls.local[0] + '#/?lang=' + language, { waitUntil: 'domcontentloaded' });
    await reopened.waitForFunction(() => !!navigator.serviceWorker.controller);
    await context.setOffline(true);
    const cached = await reopened.evaluate(keys => Promise.all(keys.map(async key => {
      const response = await fetch(key, { cache: 'no-store' });
      return response.ok && (await response.blob()).size > 0;
    })), expected);
    assert.ok(cached.every(Boolean), 'saved fonts must be readable offline after closing the tab');
  } finally {
    await context.close();
  }
}

try {
  await verifyDefaultFonts('cn', ['/font/dumbledor/dum2.woff2', '/font/jicao/jicao-core.woff2']);
  await verifyDefaultFonts('en', ['/font/dumbledor/dum1.woff2', '/font/dumbledor/dum2.woff2']);
  const page = await browser.newPage();
  await page.addInitScript(() => localStorage.setItem('botc-script-data', JSON.stringify({
    version: 2, timestamp: Date.now(), customTitle: '', customAuthor: '', normalizedJson: '',
    originalJson: JSON.stringify([{ id: '_meta', name: 'Cache build test' },
      { id: 'localtest', name: 'Local test', team: 'townsfolk', ability: 'Test', image: '/imgs/icons/75px-Di.png' }]),
  })));
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 30000 });
  const versions = await page.evaluate(async () => ({
    manifest: (await (await fetch('/art-cache-manifest.json', { cache: 'no-store' })).json()).version,
    worker: new URL(navigator.serviceWorker.controller.scriptURL).searchParams.get('v'),
    imageSize: (await (await fetch('/imgs/images/sources/night-legend-cloud-v1.webp')).blob()).size,
  }));
  assert.equal(versions.worker, versions.manifest);
  assert.ok(versions.imageSize > 0);
  await page.waitForFunction(() => new Promise(resolve => {
    const request = indexedDB.open('botc-art-assets-v1', 1);
    request.onsuccess = () => {
      const item = request.result.transaction('images').objectStore('images').get('/imgs/images/sources/night-legend-cloud-v1.webp');
      item.onsuccess = () => resolve(Boolean(item.result)); item.onerror = () => resolve(false);
    };
    request.onerror = () => resolve(false);
  }));
  console.log('Default editor and A4 font requests, offline font reuse, artwork manifest and image caching passed.');
} finally {
  await browser.close(); await new Promise(resolve => server.httpServer.close(resolve));
}
