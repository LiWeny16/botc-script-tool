// Run against pnpm dev or a Vite production preview via BASE_URL.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';

const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:5173/');
const browser = await chromium.launch();
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1412, height: 940 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(15000);
  page.on('pageerror', err => errors.push(err.message));
  const png = await readFile('public/imgs/icons/townsfolk/washerwoman.png');
  await page.route('**/*', route => {
    if (new URL(route.request().url()).origin === base.origin) return route.continue();
    if (route.request().resourceType() !== 'image') return route.abort();
    return route.fulfill({ contentType: 'image/png', headers: { 'Access-Control-Allow-Origin': '*' }, body: png });
  });
  await page.goto(new URL('?lang=en#/', base).href, { waitUntil: 'domcontentloaded' });
  const script = page.locator('#script-preview').first();
  const dialog = page.locator('.MuiDialog-paper').last();
  const btn = name => page.getByRole('button', { name, exact: true });
  const tab = name => page.getByRole('tab', { name, exact: true }).click();
  const edit = async name => {
    await script.locator('h6').filter({ hasText: name }).first().dblclick();
    await page.getByRole('tab', { name: 'Basic Information' }).waitFor();
  };
  const close = async action => {
    await dialog.locator('.MuiDialogActions-root').getByRole('button', { name: action, exact: true }).click();
    await dialog.waitFor({ state: 'detached' });
  };
  const color = row => row.evaluate(el => getComputedStyle(el).backgroundColor);
  const rule = script.locator('[data-jinx-target="boffin"]').first();
  const meta = () => page.evaluate(() =>
    JSON.parse(JSON.parse(localStorage.getItem('botc-script-data')).originalJson).find(entry => entry.id === '_meta'));
  const choose = async name => {
    await btn(name).click();
    assert.equal(await btn(name).getAttribute('aria-pressed'), 'true');
  };
  await script.locator('h6').first().waitFor();
  const input = page.getByRole('textbox', { name: 'Script JSON' });
  const fixture = [{ id: '_meta', name: 'Ornament test' }, 'villageidiot', 'boffin', 'empath',
    { id: 'demo', team: 'townsfolk', name: 'Demo', author: '太一', image: '/imgs/icons/townsfolk/washerwoman.png', ability: 'Test' }];
  await input.fill(JSON.stringify(fixture));
  await btn('Generate Script').click();
  await script.locator('[data-icon-ornament="odyssey"]').waitFor();
  const original = await color(rule);
  const text = await rule.innerText();
  const drawer = page.locator('.MuiDrawer-paper');
  const openSettings = () => page.getByRole('button', { name: /Adjust Export Settings/i }).click();
  const closeSettings = async () => {
    await page.keyboard.press('Escape');
    await drawer.waitFor({ state: 'detached' });
  };
  const defaultColor = page.locator('[data-jinx-default] button');
  await openSettings();
  await drawer.getByRole('radio', { name: 'Christmas' }).check();
  const gray = 'rgb(213, 213, 213)';
  assert.equal(await color(rule), gray);
  await defaultColor.click();
  const colorField = page.getByRole('textbox', { name: 'HEX' });
  assert.equal(await colorField.inputValue(), '#D5D5D5');
  await btn('#364152').click();
  await closeSettings();
  assert.equal(await color(rule), 'rgb(54, 65, 82)');
  assert.equal(await rule.locator('.MuiTypography-root').evaluate(el => getComputedStyle(el).color), 'rgb(255, 255, 255)');
  assert.equal((await meta()).jinx_backgrounds, undefined, 'theme settings leave the script unchanged');
  await edit('Village Idiot');
  await tab('Jinx Management');
  await defaultColor.click();
  await btn('Default').click();
  assert.equal(await color(dialog.locator('[data-jinx-target="boffin"]')), gray);
  await close('Cancel');
  assert.equal(await color(rule), 'rgb(54, 65, 82)');
  await edit('Village Idiot');
  await tab('Jinx Management');
  await defaultColor.click();
  await btn('#DCEBF7').click();
  await close('Save');
  await page.reload({ waitUntil: 'domcontentloaded' });
  assert.equal(await color(rule), 'rgb(220, 235, 247)');
  const a4 = page.locator('[data-a4-guide-preview] iframe[data-a4-status="ready"]').first().contentFrame();
  assert.equal(await color(a4.locator('[data-jinx-target="boffin"]').first()), 'rgb(220, 235, 247)');
  await openSettings();
  const twoPage = drawer.getByText('Enable Two-Page Mode', { exact: true }).locator('../..').locator('input');
  await twoPage.check();
  assert.equal(await color(page.locator('#script-preview-2 [data-jinx-pair]').first()), 'rgb(220, 235, 247)');
  await twoPage.uncheck();
  await drawer.getByRole('group', { name: 'Theme' }).getByRole('radio', { name: 'Default', exact: true }).check();
  assert.equal(await color(rule), original);
  await drawer.getByRole('radio', { name: 'Christmas' }).check();
  assert.equal(await color(rule), 'rgb(220, 235, 247)');
  await closeSettings();
  await edit('Village Idiot');
  await tab('Icon Ornament');
  for (const name of ['Odyssey', 'Moon & Stars', 'Laurel', 'Rose Window', 'Cloud Scrolls']) {
    await choose(name);
  }
  await dialog.locator('[data-icon-ornament]').evaluateAll(async items => {
    await Promise.all(items.map(img => img.decode()));
  });
  await tab('Jinx Management');
  await btn('Background color · Boffin').click();
  await btn('#DDEBD7').click();
  assert.equal(await color(dialog.locator('[data-jinx-target="boffin"]')), 'rgb(221, 235, 215)');
  await close('Cancel');
  assert.equal(await color(rule), 'rgb(220, 235, 247)');
  assert.equal(await script.locator('[data-icon-ornament]').count(), 1);

  await edit('Village Idiot');
  await tab('Icon Ornament');
  await choose('Laurel');
  await tab('Jinx Management');
  await btn('Background color · Boffin').click();
  const hex = page.getByRole('textbox', { name: 'HEX' });
  await hex.fill('xyz');
  assert.equal(await btn('Apply Color').isDisabled(), true);
  await hex.fill('162535');
  await hex.press('Enter');
  await close('Save');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await script.locator('[data-icon-ornament="laurel"]').waitFor();
  assert.equal(await color(rule), 'rgb(22, 37, 53)');
  assert.equal(await rule.innerText(), text);
  assert.equal(await rule.locator('.MuiTypography-root').evaluate(el => getComputedStyle(el).color), 'rgb(255, 255, 255)');
  const guide = page.locator('[data-a4-guide-preview] iframe[data-a4-status="ready"]').first();
  await guide.waitFor({ timeout: 60000 });
  await guide.contentFrame().locator('[data-icon-ornament="laurel"]').first().evaluate(img => img.decode());
  assert.equal(await color(guide.contentFrame().locator('[data-jinx-target="boffin"]').first()), 'rgb(22, 37, 53)');
  await edit('Boffin');
  await tab('Jinx Management');
  await btn('Background color · Village Idiot').click();
  assert.equal((await hex.inputValue()).toUpperCase(), '#162535');
  await btn('Default').click();
  await close('Save');
  assert.equal(await color(rule), 'rgb(220, 235, 247)', 'resetting the pair inherits the theme override');
  assert.equal((await meta()).jinx_backgrounds, undefined);
  await openSettings();
  await defaultColor.click();
  await btn('Default').click();
  await closeSettings();
  assert.equal(await color(rule), gray);

  // The rich text toolbar shares its palette with the jinx editor.
  await edit('Demo');
  const editor = dialog.locator('[contenteditable="true"]').first();
  await editor.click();
  await editor.press('Control+a');
  await btn('Text Color').click();
  await hex.fill('aa2200');
  await btn('Apply Color').click();
  assert.match(await editor.innerHTML(), /#aa2200|rgb\(170, 34, 0\)/i);
  await close('Cancel');

  await edit('Demo');
  await tab('Icon Ornament');
  await choose('None');
  await tab('Jinx Management');
  await dialog.getByRole('combobox').fill('Empath');
  await page.getByRole('option').filter({ hasText: 'Empath' }).click();
  await dialog.getByRole('textbox', { name: 'Jinx Rule Description' }).fill('A custom test rule.');
  await btn('Background color · Add New Jinx').click();
  await btn('#D7ECEA').click();
  await btn('Add').click();
  await btn('Background color · Empath').waitFor();
  await close('Save');
  assert.equal(await script.locator('[data-icon-ornament="odyssey"]').count(), 0);
  const custom = script.locator('[data-jinx-target]').filter({ hasText: 'A custom test rule.' }).first();
  assert.equal(await color(custom), 'rgb(215, 236, 234)');
  await edit('Demo');
  await tab('Icon Ornament');
  await choose('Automatic');
  await close('Save');
  await script.locator('[data-icon-ornament="odyssey"]').waitFor();

  await edit('Village Idiot');
  await tab('Icon Ornament');
  const upload = dialog.locator('input[accept="image/png,image/jpeg,image/webp"]');
  for (const buffer of [Buffer.from('not a PNG'), Buffer.alloc(2 * 1024 * 1024 + 1)]) {
    await upload.setInputFiles({ name: 'invalid.png', mimeType: 'image/png', buffer });
    await dialog.getByRole('alert').waitFor();
    assert.equal(await btn('Laurel').getAttribute('aria-pressed'), 'true');
  }
  await upload.setInputFiles({ name: 'valid.png', mimeType: 'image/png', buffer: png });
  await dialog.locator('.MuiDialogContent-root [data-icon-ornament="upload"]').waitFor();
  await close('Save');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await script.locator('[data-icon-ornament="upload"]').evaluate(img => img.decode());
  await page.setViewportSize({ width: 390, height: 844 });
  await edit('Empath');
  await tab('Icon Ornament');
  await dialog.getByRole('button', { name: 'Village Idiot', exact: true }).click();
  await dialog.locator('.MuiDialogTitle-root [data-icon-ornament="upload"]').waitFor();
  assert.ok(await dialog.locator('.MuiDialogContent-root').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  await close('Save');
  assert.equal(await script.locator('[data-icon-ornament="upload"]').count(), 2);
  const uploads = (await meta()).icon_ornaments;
  assert.ok(uploads.villageidiot.startsWith('data:image/png;base64,'));
  assert.equal(uploads.empath, uploads.villageidiot);
  assert.deepEqual(errors, []);
  console.log('Character decoration: preview, save/cancel, A4, bidirectional colors, automatic, upload and mobile reuse passed.');
} finally {
  await browser.close();
}
