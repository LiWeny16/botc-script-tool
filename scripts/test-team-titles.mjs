// Run with a local dev server or BASE_URL pointing to a production preview.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = new URL(process.env.BASE_URL || 'http://localhost:5173/');
const browser = await chromium.launch();
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(15000);
  await page.route('**/*', route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
  page.on('pageerror', error => errors.push(error.message));
  const heading = team => page.locator('#script-preview [data-team-title="' + team + '"]').first();
  const dialog = page.getByRole('dialog').last();
  const field = dialog.getByRole('textbox');
  const button = name => page.getByRole('button', { name, exact: true });
  const raw = page.getByRole('textbox', { name: 'Script JSON', exact: true });
  const input = [{ id: '_meta', name: 'The Harbour', author: 'Title Test' }, 'washerwoman', 'empath', 'monk', 'butler', 'poisoner', 'imp'];
  const titles = { townsfolk: 'Beacon Keepers', outsider: 'Strangers' };

  async function generate(items) {
    await raw.fill(JSON.stringify(items));
    await button('Generate Script').click();
    await page.locator('#script-preview').getByText('The Harbour', { exact: true }).first().waitFor();
    await heading('townsfolk').waitFor();
  }
  async function exportJson(label) {
    await button('Export JSON').click();
    const pending = page.waitForEvent('download');
    await dialog.getByText(label, { exact: true }).click();
    const download = await pending;
    await dialog.waitFor({ state: 'hidden' });
    return JSON.parse(await readFile(await download.path(), 'utf8'));
  }
  async function edit(team, title) {
    await heading(team).click();
    await field.fill(title);
    await field.press('Enter');
    await dialog.waitFor({ state: 'hidden' });
  }
  async function language(name) {
    await page.locator('#language-switcher').click();
    await page.getByRole('menuitem', { name, exact: true }).click();
    await page.getByRole('menu').waitFor({ state: 'hidden' });
  }

  await page.goto(new URL('?lang=en#/', base).href, { waitUntil: 'domcontentloaded' });
  await generate(input);
  // Generation can add the editor's default footer layout to the metadata.
  const baseline = JSON.parse(await raw.inputValue());
  assert.deepEqual(baseline.slice(1), input.slice(1));
  const expected = [{ ...baseline[0], team_titles: titles }, ...input.slice(1)];
  assert.equal(await heading('townsfolk').textContent(), 'Good·Townsfolk');
  await heading('townsfolk').press('Enter');
  assert.equal(await field.inputValue(), 'Good·Townsfolk');
  await field.fill('Do not save');
  await field.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await heading('townsfolk').textContent(), 'Good·Townsfolk');
  await edit('townsfolk', titles.townsfolk);
  await edit('outsider', titles.outsider);
  assert.equal(await heading('townsfolk').textContent(), titles.townsfolk);
  assert.equal(await heading('outsider').textContent(), titles.outsider);
  assert.equal(await heading('minion').textContent(), 'Evil·Minion');
  assert.deepEqual(JSON.parse(await raw.inputValue()), expected);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await heading('townsfolk').waitFor();
  assert.equal(await heading('townsfolk').textContent(), titles.townsfolk);

  const original = await exportJson('Original JSON (Default) (Custom)');
  assert.deepEqual(original, expected);
  const ids = await exportJson('Official ID Only (Official Characters)');
  assert.deepEqual(ids.slice(1), input.slice(1));
  assert.deepEqual(ids[0].team_titles, titles);
  const full = await exportJson('Full JSON (Official Characters)');
  assert.deepEqual(full[0].team_titles, titles);
  assert.deepEqual(full.slice(1).map(character => character.id), input.slice(1));
  assert.deepEqual(full.slice(1).map(character => character.team), ['townsfolk', 'townsfolk', 'townsfolk', 'outsider', 'minion', 'demon']);
  if (process.env.TITLE_TEST_DIR) {
    for (const [name, value] of Object.entries({ original, ids, full })) {
      await writeFile(process.env.TITLE_TEST_DIR + '/' + name + '.json', JSON.stringify(value));
    }
  }
  console.log('Passed editing, cancel, reload, role IDs, teams and three JSON exports');

  await button('Export PDF').click();
  const frame = dialog.frameLocator('iframe[srcdoc]');
  const previewHeading = frame.locator('#script-preview [data-team-title="townsfolk"]').first();
  await previewHeading.waitFor({ timeout: 60000 });
  assert.equal(await previewHeading.textContent(), titles.townsfolk);
  assert.equal(await previewHeading.locator('.team-title-edit-hint').count(), 0);
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });

  await language('日本語');
  assert.equal(await heading('outsider').textContent(), titles.outsider);
  await language('English');
  await heading('townsfolk').click();
  await button('Restore default').click();
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await heading('townsfolk').textContent(), 'Good·Townsfolk');
  assert.equal(await heading('outsider').textContent(), titles.outsider);
  await edit('outsider', '   ');
  assert.equal(await heading('outsider').textContent(), 'Good·Outsider');
  assert.deepEqual(JSON.parse(await raw.inputValue()), baseline);
  await generate(original);
  await page.locator('#script-preview').getByText(titles.outsider, { exact: true }).first().waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  const longName = 'LongTitle'.repeat(9);
  await edit('townsfolk', longName);
  assert.equal(await heading('townsfolk').textContent(), longName);
  // Measure the text itself. The hover pencil extends outside the heading by design.
  assert.ok(await heading('townsfolk').evaluate(el => {
    const bounds = el.getBoundingClientRect();
    const lines = [...el.querySelector('span').getClientRects()];
    return lines.length > 1 && lines.every(line => line.left >= bounds.left - 1 && line.right <= bounds.right + 1);
  }), 'Long headings must wrap within the section');
  assert.deepEqual(errors, []);
  console.log('Passed read-only print preview, language switch, reset, reimport and narrow layout');
} finally {
  await browser.close();
}
