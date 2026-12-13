import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { createServer } from 'vite';

const server = process.env.BOTC_TEST_BASE_URL ? null : await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
if (server) await server.listen();
const baseUrl = process.env.BOTC_TEST_BASE_URL || server.resolvedUrls.local[0];
const browser = await chromium.launch();
const icon = await sharp({ create: { width: 32, height: 32, channels: 4, background: '#00ff00' } }).png().toBuffer();
async function isolatedContext(options) {
  const context = await browser.newContext({ ...options, serviceWorkers: 'block' });
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (['localhost', '127.0.0.1'].includes(url.hostname)) return route.continue();
    return route.request().resourceType() === 'image'
      ? route.fulfill({ status: 200, contentType: 'image/png', body: icon, headers: { 'access-control-allow-origin': '*' } })
      : route.abort();
  });
  return context;
}
const context = await isolatedContext({ viewport: { width: 1412, height: 1100 }, deviceScaleFactor: 1.35, acceptDownloads: true });
const page = await context.newPage();

try {
  const sample = [{ id: '_meta', author: 'Onion', name: 'Custom Your Script!' },
    'noble', 'shugenja', 'pixie', 'highpriestess', 'villageidiot', 'mathematician', 'oracle', 'savant', 'philosopher', 'huntsman', 'artist', 'cannibal', 'ravenkeeper',
    'recluse', 'klutz', 'mutant', 'damsel', 'poisoner', 'cerenovus', 'marionette', 'boffin', 'nodashii', 'imp', 'ojo', 'fanggu'];
  await page.goto(`${baseUrl}?lang=en`);
  await page.locator('#script-preview').waitFor();
  const generate = async entries => {
    await page.getByRole('textbox', { name: 'Script JSON' }).fill(JSON.stringify(entries));
    await page.getByRole('button', { name: 'GENERATE SCRIPT' }).click();
    await page.waitForFunction(() => document.querySelector('[data-a4-guide-preview] iframe')?.dataset.a4Status === 'ready', null, { timeout: 60000 });
  };
  await generate(sample);
  await page.locator('[data-a4-page-status="fit"]').first().waitFor({ timeout: 60000 });
  const guide = page.frames().find(frame => frame.url().includes('export-render.html'));
  const result = await guide.evaluate(() => {
    const root = document.querySelector('#script-preview');
    const rect = selector => root.querySelector(selector)?.getBoundingClientRect();
    const bounds = root.getBoundingClientRect(), main = rect('#main_script'), title = rect('[data-header-layout-item="title"]');
    const design = rect('[data-header-layout-item="design"]'), author = rect('[data-header-layout-item="author-line"]');
    const card = rect('.inline-state-rules'), cloud = rect('[data-footer-kind="nightLegend"]');
    return { page: bounds.height, mainLeft: main.left, mainRight: main.right, titleLeft: title.left, titleRight: title.right,
      designLeft: design.left, authorCenter: (author.left + author.right) / 2, cardBottom: card.bottom, cloudTop: cloud.top, cloudBottom: cloud.bottom };
  });
  assert.ok(Math.abs(result.page - 2079) < 2, 'the complete default example fits 54% A4');
  assert.ok(result.cloudTop - result.cardBottom >= 12, 'the default explanation and cloud do not overlap');
  assert.ok(Math.abs(result.cloudBottom - 2079) < 2, 'the cloud remains at the page edge');
  assert.ok(result.designLeft < result.titleLeft && Math.abs(result.authorCenter - (result.mainLeft + result.mainRight) / 2) < 2,
    'normal header has designer left and centered author');
  assert.equal(await page.locator('#script-preview [data-header-layout-item="author"]').count(), 0, 'empty author avatar is not displayed by default');

  await page.evaluate(() => document.fonts.ready);
  const header = await page.locator('#script-preview').evaluate(root => {
    const rect = selector => root.querySelector(selector).getBoundingClientRect();
    const main = rect('#main_script'), title = rect('[data-title-text]'), avatar = rect('[data-header-layout-item="design"] img');
    const author = rect('[data-header-layout-item="author-line"]'), team = rect('[data-team-title="townsfolk"]');
    return { font: parseFloat(getComputedStyle(root.querySelector('[data-title-text]')).fontSize), textWidth: title.width,
      avatarX: avatar.left - main.left, avatarY: avatar.top - main.top, avatarSize: avatar.width,
      authorCenterY: (author.top + author.bottom) / 2 - main.top, teamCenterY: (team.top + team.bottom) / 2 - main.top };
  });
  assert.ok(Math.abs(header.font - 78) < 0.5 && Math.abs(header.textWidth - 583) < 4, 'title matches the reference proportions');
  assert.ok(Math.abs(header.avatarX - 81) < 2 && Math.abs(header.avatarY - 68) < 2 && Math.abs(header.avatarSize - 64) < 2, 'designer matches the corner ornament proportions');
  assert.ok(Math.abs(header.authorCenterY - 191) < 2 && Math.abs(header.teamCenterY - 208) < 2, 'author and first divider match the reference height');

  // The second reference: title on the left, special rules and designer on the right.
  const special = [...sample, { id: 'special-test', team: 'special_rule', title: 'God in Play', content: "God announces they will be on the same team as a player. If the Storyteller is executed, that player's team loses." }];
  await generate(special);
  await page.waitForFunction(() => {
    const frame = document.querySelector('[data-a4-guide-preview] iframe');
    return frame?.dataset.a4Status === 'ready' && frame.contentDocument?.querySelector('[data-header-layout-item="rule"]')?.textContent.includes('God in Play');
  }, null, { timeout: 60000 });
  assert.equal(await page.locator('[data-a4-page-status]').first().getAttribute('data-a4-page-status'), 'fit', 'the example with its special rule also fits A4');
  const separation = await guide.evaluate(() => document.querySelector('[data-footer-kind="nightLegend"]').getBoundingClientRect().top - document.querySelector('.inline-state-rules').getBoundingClientRect().bottom);
  assert.ok(separation >= 12, 'special-rule layout keeps the explanation clear of the cloud');
  const positions = await page.locator('#script-preview').evaluate(root => {
    const rect = selector => root.querySelector(selector).getBoundingClientRect();
    const title = rect('[data-header-layout-item="title"]'), rule = rect('[data-header-layout-item="rule"]');
    const design = rect('[data-header-layout-item="design"]'), author = rect('[data-header-layout-item="author-line"]');
    return { title, rule, design, author };
  });
  assert.ok(positions.title.left < positions.rule.left && positions.rule.right < positions.design.right, 'special rule header places title left and designer right');
  assert.ok(positions.author.left >= positions.title.left && positions.author.right <= positions.rule.left, 'special-rule author belongs under the title');
  assert.ok(Math.abs(await page.locator('#script-preview [data-title-text]').evaluate(el => parseFloat(getComputedStyle(el).fontSize)) - 76.8) < 1,
    'special-rule title retains its original desktop size');

  // Automatic alignment is centered, but an explicit choice remains editable and persistent.
  await page.locator('#script-preview [data-title-text]').dblclick();
  const dialog = page.getByRole('dialog', { name: 'Edit First Page Title' });
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await dialog.waitFor({ state: 'detached' });
  assert.equal(JSON.parse(await page.getByRole('textbox', { name: 'Script JSON' }).inputValue())[0].author_alignment, undefined, 'saving unrelated title settings retains automatic alignment');

  await generate(sample);
  await page.locator('#script-preview [data-title-text]').dblclick();
  await dialog.getByRole('button', { name: 'Right', exact: true }).nth(1).click();
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await dialog.waitFor({ state: 'detached' });
  assert.equal(JSON.parse(await page.getByRole('textbox', { name: 'Script JSON' }).inputValue())[0].author_alignment, 'right', 'explicit alignment is serialized');
  await page.reload(); await page.locator('#script-preview [data-header-layout-item="author-line"]').waitFor();
  await page.waitForFunction(() => {
    const main = document.querySelector('#script-preview #main_script')?.getBoundingClientRect();
    const author = document.querySelector('#script-preview [data-header-layout-item="author-line"]')?.getBoundingClientRect();
    return main && author && main.right - author.right < 40;
  });
  assert.equal(JSON.parse(await page.getByRole('textbox', { name: 'Script JSON' }).inputValue())[0].author_alignment, 'right', 'explicit alignment survives reload');

  // Only old default spacing is upgraded; existing hand-positioned author and custom spacing survive.
  await generate(sample);
  await page.evaluate(() => {
    const config = JSON.parse(localStorage.getItem('botc-ui-config'));
    config.pageDefaultsVersion = 0; config.characterCard.cardPaddingY = 0.5; config.headerLayout.authorLine.x = 250;
    localStorage.setItem('botc-ui-config', JSON.stringify(config));
  });
  await page.reload(); await page.locator('#script-preview').waitFor();
  let config = await page.evaluate(() => JSON.parse(localStorage.getItem('botc-ui-config')));
  assert.equal(config.characterCard.cardPaddingY, 0.1);
  assert.equal(config.headerLayout.authorLine.x, 250);
  assert.ok(config.legacyCenteredAuthorLineTargets.includes('authorLine'));
  await page.evaluate(() => {
    const config = JSON.parse(localStorage.getItem('botc-ui-config'));
    config.pageDefaultsVersion = 0; config.characterCard.cardPaddingY = 0.35;
    localStorage.setItem('botc-ui-config', JSON.stringify(config));
  });
  await page.reload(); await page.locator('#script-preview').waitFor();
  config = await page.evaluate(() => JSON.parse(localStorage.getItem('botc-ui-config')));
  assert.equal(config.characterCard.cardPaddingY, 0.35);

  const interactive = await isolatedContext({ viewport: { width: 1412, height: 1000 }, deviceScaleFactor: 1.35 });
  const editor = await interactive.newPage();
  await editor.goto(`${baseUrl}?lang=en`); await editor.locator('#script-preview').waitFor();
  const simple = [{ id: '_meta', name: 'Custom Your Script!', author: 'Onion', author_alignment: 'left' }, 'noble'];
  const generateSimple = async entries => {
    await editor.getByRole('textbox', { name: 'Script JSON' }).fill(JSON.stringify(entries));
    await editor.getByRole('button', { name: 'GENERATE SCRIPT' }).click();
    await editor.locator('#script-preview [data-team-title="townsfolk"]').waitFor();
  };
  await generateSimple(simple);
  const left = await editor.locator('#script-preview').evaluate(root => {
    const author = root.querySelector('[data-header-layout-item="author-line"]').getBoundingClientRect();
    const team = root.querySelector('[data-team-title="townsfolk"]').getBoundingClientRect();
    return { authorBottom: author.bottom, teamTop: team.top };
  });
  assert.ok(left.authorBottom <= left.teamTop + 1, 'an explicitly left-aligned author does not cover the first team title');
  delete simple[0].author_alignment;
  await generateSimple(simple);
  await editor.emulateMedia({ media: 'print' });
  const printed = await editor.locator('#script-preview').evaluate(root => {
    const main = root.querySelector('#main_script').getBoundingClientRect();
    const author = root.querySelector('[data-header-layout-item="author-line"]').getBoundingClientRect();
    return { authorCenter: (author.left + author.right) / 2 - (main.left + main.right) / 2,
      titleSize: parseFloat(getComputedStyle(root.querySelector('[data-title-text]')).fontSize) };
  });
  assert.ok(Math.abs(printed.authorCenter) < 2 && Math.abs(printed.titleSize - 78) < 1, 'print retains the centered reference header');
  await editor.emulateMedia({ media: 'screen' });

  const title = editor.locator('#script-preview [data-header-layout-item="title"]');
  const titleText = title.locator('[data-title-text]');
  await title.scrollIntoViewIfNeeded(); await title.hover();
  const initialFont = parseFloat(await titleText.evaluate(el => getComputedStyle(el).fontSize));
  const titleEdge = await title.locator('[data-layout-edge="right"]').boundingBox();
  await editor.mouse.move(titleEdge.x + titleEdge.width / 2, titleEdge.y + titleEdge.height / 2);
  await editor.mouse.down(); await editor.mouse.move(titleEdge.x + titleEdge.width / 2 - 60, titleEdge.y + titleEdge.height / 2, { steps: 8 });
  await editor.waitForTimeout(100);
  const previewFont = parseFloat(await titleText.evaluate(el => getComputedStyle(el).fontSize));
  await editor.mouse.up();
  await editor.waitForTimeout(100);
  const committedFont = parseFloat(await titleText.evaluate(el => getComputedStyle(el).fontSize));
  assert.ok(previewFont < initialFont && Math.abs(committedFont - previewFont) < 1, 'title resize commits without a jump');

  const divider = editor.locator('#script-preview [data-header-gap-divider]');
  const gapReadings = [];
  for (const key of ['Home', 'ArrowDown', 'Shift+ArrowDown', 'Shift+ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown']) {
    await divider.press(key);
    gapReadings.push(Number(await divider.getAttribute('aria-valuenow')));
  }
  assert.deepEqual(gapReadings, [0, 1, 11, 21, 22, 23, 24], 'the divider reaches zero and repeated keys move it one pixel at a time');
  await divider.scrollIntoViewIfNeeded();
  const beforeDivider = await divider.boundingBox();
  await editor.mouse.move(beforeDivider.x + beforeDivider.width / 2, beforeDivider.y + beforeDivider.height / 2);
  await editor.mouse.down(); await editor.mouse.move(beforeDivider.x + beforeDivider.width / 2, beforeDivider.y + beforeDivider.height / 2 + 12, { steps: 6 }); await editor.mouse.up();
  const afterDivider = await divider.boundingBox();
  assert.ok(Math.abs(afterDivider.y - beforeDivider.y - 12) < 2, 'the divider follows the first drag without a jump');
  await editor.getByRole('button', { name: /adjust export settings/i }).click();
  await editor.getByText('Page Layout', { exact: true }).click();
  const setting = editor.getByText(/Header height adjustment:/).locator('..').locator('input[type="range"]');
  const settingValue = Number(await setting.inputValue()), dividerValue = Number(await divider.getAttribute('aria-valuenow'));
  assert.ok(Math.abs(settingValue - dividerValue) < 0.01, `drawer and divider show the same gap (${settingValue} vs ${dividerValue})`);
  await interactive.close();

  const mobile = await isolatedContext({ viewport: { width: 390, height: 844 } });
  const mobilePage = await mobile.newPage();
  await mobilePage.goto(`${baseUrl}?lang=en`); await mobilePage.locator('#script-preview').waitFor();
  await mobilePage.getByRole('textbox', { name: 'Script JSON' }).fill(JSON.stringify(simple));
  await mobilePage.getByRole('button', { name: 'GENERATE SCRIPT' }).click();
  const mobileHeader = await mobilePage.locator('#script-preview').evaluate(root => {
    const main = root.querySelector('#main_script').getBoundingClientRect();
    const author = root.querySelector('[data-header-layout-item="author-line"]').getBoundingClientRect();
    return { right: main.right - author.right, font: parseFloat(getComputedStyle(root.querySelector('[data-title-text]')).fontSize) };
  });
  assert.ok(Math.abs(mobileHeader.font - 36.8) < 1 && mobileHeader.right < 30, 'mobile keeps its original title size and author alignment');
  await mobile.close();
  console.log('Default A4 layout: full example, both header variants, automatic alignment and settings migration passed.');
} finally {
  await browser.close(); if (server) await server.close();
}
