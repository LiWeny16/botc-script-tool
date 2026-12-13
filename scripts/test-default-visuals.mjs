import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 950 }, serviceWorkers: 'block' });
await context.route('**/*', route => ['localhost', '127.0.0.1'].includes(new URL(route.request().url()).hostname) ? route.continue() : route.abort());
const page = await context.newPage();

async function waitForDefaults() {
  await page.locator('[data-header-layout-item="design"]').waitFor();
  await page.waitForFunction(() => {
    const config = JSON.parse(localStorage.getItem('botc-ui-config') || '{}');
    return config.creditDefaultsVersion === 2 && config.towerLayoutVersion === 2;
  }, null, { timeout: 30000 });
}

async function readState() {
  return page.evaluate(async () => {
    const { uiConfigStore } = await import('/src/stores/UIConfigStore.ts');
    return JSON.parse(JSON.stringify({ header: uiConfigStore.config.headerLayout, style: uiConfigStore.config.normalHeaderStyle, towers: uiConfigStore.config.towerImages }));
  });
}

async function seedPrevious({ designY, towerScale, townOpacity, customAuthor = true }) {
  await page.evaluate(async ({ designY, towerScale, townOpacity, customAuthor }) => {
    const config = JSON.parse(localStorage.getItem('botc-ui-config'));
    delete config.normalHeaderStyle;
    config.creditDefaultsVersion = 0;
    config.headerLayout.title = { x: 0, y: 0, widthDelta: 0, minHeight: 0, scale: 1 };
    config.headerLayout.authorLine = { x: 0, y: 0, widthDelta: 0, minHeight: 0, scale: 1 };
    config.headerLayout.design = { x: 0, y: designY, widthDelta: 0, minHeight: 0, scale: 1 };
    config.headerLayout.author = { x: customAuthor ? 25 : 0, y: customAuthor ? 7 : 0, widthDelta: 0, minHeight: 0, scale: 1 };
    config.towerLayoutVersion = 1; config.towerImagesInitialized = true; config.townSilhouetteRestored = true;
    localStorage.setItem('botc-ui-config', JSON.stringify(config));
    const request = indexedDB.open('botc-tower-images-db', 1);
    const db = await new Promise((resolve, reject) => { request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
    await new Promise((resolve, reject) => {
      const tx = db.transaction('tower-images', 'readwrite'), store = tx.objectStore('tower-images');
      store.clear();
      store.put({ id: 'back_tower', url: '/imgs/images/background/back_tower.png', x: 0, y: 0, scale: towerScale, opacity: 0.35, isDefault: true, createdAt: 1 });
      store.put({ id: 'back_town', url: '/imgs/images/background/back_town.png', x: 43, y: 0, scale: 0.77, opacity: townOpacity, isDefault: true, createdAt: 2 });
      tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, { designY, towerScale, townOpacity, customAuthor });
}

try {
  await page.goto(`${server.resolvedUrls.local[0]}?lang=en`);
  await waitForDefaults();
  let state = await readState();
  assert.deepEqual({ x: state.header.design.x, y: state.header.design.y, scale: state.header.design.scale }, { x: 15, y: 35, scale: 0.92 }, 'default designer matches the reference');
  assert.equal(state.header.author.y, 35, 'default author avatar follows the same baseline');
  assert.equal(state.towers.find(item => item.id === 'back_tower').scale, 0.8, 'left tower is smaller');
  assert.equal(state.towers.find(item => item.id === 'back_town').opacity, 0.45, 'town is more transparent');
  await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('[data-tower-item="back_town"] img')).opacity) === 0.45);

  await seedPrevious({ designY: 0, towerScale: 1, townOpacity: 0.8, customAuthor: false });
  await page.reload(); await waitForDefaults(); state = await readState();
  assert.equal(state.style, 'reference');
  assert.equal(state.header.design.y, 35, 'an untouched previous header receives the new defaults');

  await seedPrevious({ designY: 0, towerScale: 1, townOpacity: 0.8 });
  await page.reload(); await waitForDefaults(); state = await readState();
  assert.equal(state.style, 'legacy', 'a customized header keeps its original coordinate system');
  assert.equal(state.header.design.y, 24, 'a customized header retains its old avatar baseline');
  assert.equal(state.header.author.x, 25); assert.equal(state.header.author.y, 7, 'custom avatar positions survive');
  assert.equal(state.towers.find(item => item.id === 'back_tower').scale, 0.8);
  assert.equal(state.towers.find(item => item.id === 'back_tower').opacity, 0.35, 'custom tower opacity survives');
  assert.equal(state.towers.find(item => item.id === 'back_town').opacity, 0.45);
  assert.equal(state.towers.find(item => item.id === 'back_town').scale, 0.77, 'custom town size survives');

  await seedPrevious({ designY: 40, towerScale: 0.67, townOpacity: 0.3 });
  await page.reload(); await waitForDefaults(); state = await readState();
  assert.equal(state.header.design.y, 40, 'a deliberately moved avatar is not reset');
  assert.equal(state.towers.find(item => item.id === 'back_tower').scale, 0.67, 'a customized tower size is not reset');
  assert.equal(state.towers.find(item => item.id === 'back_town').opacity, 0.3, 'custom town opacity is not reset');
  console.log('Default visuals: avatar placement, tower size, town opacity and preservation of customized settings passed.');
} finally {
  await browser.close();
  await server.close();
}
