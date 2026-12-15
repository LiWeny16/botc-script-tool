// Run against the local editor. Optional argument: en (default), cn or es.
import assert from 'node:assert/strict';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4173/');
const language = process.argv[2] || 'en';
const labels = {
  en: ['Script JSON', 'Generate Script', 'Export PDF', 'Print / save PDF', 'Washerwoman'],
  cn: ['剧本 JSON', '生成剧本', '导出PDF', '打印 / 另存 PDF', '洗衣妇'],
  es: ['JSON del guion', 'Generar guion', 'Exportar PDF', 'Imprimir / guardar PDF', 'Lavandera'],
};
assert.ok(Object.hasOwn(labels, language), 'Expected en, cn or es');
const [inputLabel, generate, exportPdf, print, role] = labels[language];
const name = { en: 'ravenswood', cn: 'ravenswood-zh-cn', es: 'ravenswood-es' }[language];
const assets = new URL('../public/examples/', import.meta.url);
const input = await readFile(new URL('ravenswood.json', assets), 'utf8');
const icons = new URL('../public/imgs/icons/', import.meta.url);
const local = new Map((await readdir(icons, { recursive: true }))
  .filter(file => file.endsWith('.png'))
  .map(file => [file.split(/[\\/]/).pop(), new URL(file.replaceAll('\\', '/'), icons)]));
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1440, height: 950 } });
  // Use the project's own character art for the sample, even when the CDN is offline.
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin === base.origin) return route.continue();
    const file = local.get(url.pathname.split('/').pop());
    if (url.hostname !== 'oss.gstonegames.com' || !file) return route.abort();
    return route.fulfill({ body: await readFile(file), contentType: 'image/png', headers: { 'access-control-allow-origin': '*' } });
  });
  await context.addInitScript(() => {
    window.print = () => { document.documentElement.dataset.printReady = 'true'; };
  });
  const page = await context.newPage();
  await page.goto(new URL('/?lang=' + language, base).href);
  await page.getByRole('textbox', { name: inputLabel }).fill(input);
  await page.getByRole('button', { name: generate, exact: true }).click();
  await page.locator('#script-preview').getByText(role, { exact: true }).first().waitFor();
  await page.locator('[data-a4-page-status="fit"]').first().waitFor();
  const scale = page.locator('[data-a4-scale-control] input[type=number]').first();
  await scale.fill('75');
  await scale.blur();
  await page.getByRole('button', { name: exportPdf, exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('[data-export-preview="1"]').waitFor();
  assert.equal(await dialog.locator('[data-a4-scale-control] input[type=number]').inputValue(), '75');
  const action = page.waitForEvent('popup');
  await dialog.getByRole('button', { name: print }).click();
  const popup = await action;
  await popup.waitForFunction(() => document.documentElement.dataset.printReady, null, { timeout: 90000 });
  assert.equal(await popup.locator('.print-page img').count(), 2);
  await popup.evaluate(() => { window.close = () => {}; });
  const pdf = await popup.pdf({ preferCSSPageSize: true, printBackground: true });
  assert.equal(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length, 2);
  // A compact preview of both print pages keeps the full downloads optional.
  await popup.evaluate(() => {
    const proof = document.createElement('div');
    proof.id = 'proof';
    proof.style.cssText = 'display:flex;gap:12px;width:852px;background:white';
    for (const page of document.querySelectorAll('.print-page img')) {
      page.style.cssText = 'width:420px;height:594px';
      proof.append(page);
    }
    document.body.replaceChildren(proof);
  });
  const preview = await popup.locator('#proof').screenshot();
  if (language === 'en') {
    const download = page.waitForEvent('download', { timeout: 90000 });
    await dialog.getByRole('tab', { name: 'Images' }).click();
    await dialog.getByRole('button', { name: 'Download image', exact: true }).click();
    const png = await readFile(await (await download).path());
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [2480, 3508]);
    await writeFile(new URL('ravenswood.png', assets), png);
  }
  await writeFile(new URL(name + '.pdf', assets), pdf);
  await writeFile(new URL('../manual/' + name + '.png', assets), preview);
  console.log('Exported', name, 'preview and two A4 PDF pages.');
} finally {
  await browser.close();
}
