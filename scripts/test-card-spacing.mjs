// Run with pnpm dev, or set BASE_URL to a production preview.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = new URL(process.env.BASE_URL || 'http://localhost:5173/');
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1560, height: 1010 }, serviceWorkers: 'block' });
  await page.route('**/*', route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(new URL('?lang=en#/', base).href, { waitUntil: 'domcontentloaded' });
  const heading = '#script-preview [data-team-title="townsfolk"]';
  const guide = page.locator('[data-a4-guide-preview] iframe');
  const read = async (scope = page) => scope.locator(heading).first().evaluate(title => {
    const columns = [...title.parentElement.parentElement.querySelectorAll('[data-column-side]')];
    const boxes = columns.map(column => [...column.children].map(item =>
      item.querySelector('.MuiPaper-root').getBoundingClientRect()));
    const stacked = getComputedStyle(columns[0].parentElement).flexDirection === 'column';
    const rows = boxes.map((cards, i) => {
      const column = columns[i].getBoundingClientRect();
      return {
        count: cards.length, height: column.height, sum: cards.reduce((total, item) => total + item.height, 0),
        top: cards[0].top - column.top, bottom: column.bottom - cards.at(-1).bottom,
        gaps: cards.slice(1).map((row, j) => row.top - cards[j].bottom),
      };
    });
    const first = columns[0].querySelector('.MuiPaper-root');
    return {
      rows, stacked, height: rows[0].height, mobileGap: stacked ? boxes[1][0].top - boxes[0].at(-1).bottom : 0,
      padding: parseFloat(getComputedStyle(first).paddingTop),
      iconHeight: first.querySelector('img').getBoundingClientRect().height,
      nameSize: getComputedStyle(first.querySelector('h6')).fontSize,
      gutter: boxes[1][0].left - boxes[0][0].right,
    };
  });
  function checkBalance(layout, gutter = 0) {
    if (!gutter) assert.equal(layout.padding, 0);
    const natural = layout.rows.map(row => row.sum + gutter * (row.count - 1));
    const tallest = Math.max(...natural);
    const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.15,
      'Unexpected vertical spacing: ' + actual + ' instead of ' + expected);
    layout.rows.forEach((row, i) => {
      const extra = layout.stacked ? 0 : (tallest - natural[i]) / row.count;
      near(row.height, layout.stacked ? natural[i] : tallest);
      near(row.top, extra / 2);
      near(row.bottom, extra / 2);
      row.gaps.forEach(gap => near(gap, gutter + extra));
    });
    if (layout.stacked) near(layout.mobileGap, gutter);
  }
  await page.locator(heading).first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  const before = await read();
  checkBalance(before, 8);
  await page.getByRole('button', { name: /Adjust Export Settings/i }).click();
  const slider = page.getByRole('slider', { name: 'Card Padding (Vertical)' });
  assert.equal(await slider.inputValue(), '0.1');
  await slider.press('Home');
  const tight = await read();
  checkBalance(tight);
  assert.ok(tight.rows[0].sum > tight.rows[1].sum);
  assert.ok(tight.height < before.height);
  for (const key of ['iconHeight', 'nameSize', 'gutter']) assert.equal(tight[key], before[key], key);
  await slider.press('ArrowRight');
  assert.equal(await slider.inputValue(), '0.1');
  assert.deepEqual(await read(), before);
  await slider.press('Home');
  await page.keyboard.press('Escape');
  await page.reload({ waitUntil: 'domcontentloaded' });
  checkBalance(await read());
  await page.locator('[data-a4-guide-preview] iframe[data-a4-status="ready"]').waitFor({ timeout: 60000 });
  checkBalance(await read(guide.contentFrame()));
  // The right column can be taller even with fewer cards. Test both
  // natural heights and a stored column break with an uneven split.
  const roles = ['A', 'B', 'C', 'D', 'E'].map(name => ({
    id: 'fixture_' + name, name, team: 'townsfolk', image: '/imgs/icons/75px-Di.png',
    ability: name === 'E' ? 'This wraps over several lines. '.repeat(19) : 'Short.',
  }));
  for (const left of [3, 2]) {
    const meta = { id: '_meta', name: 'Balance ' + left };
    if (left === 2) meta.column_left_count = { townsfolk: left };
    await page.getByRole('textbox', { name: 'Script JSON', exact: true }).fill(JSON.stringify([meta, ...roles]));
    await page.getByRole('button', { name: 'Generate Script', exact: true }).click();
    await page.locator('#script-preview').getByText(meta.name, { exact: true }).first().waitFor();
    const reverse = await read();
    assert.equal(reverse.rows[0].count, left);
    assert.ok(reverse.rows[1].sum > reverse.rows[0].sum);
    checkBalance(reverse);
    if (left === 3) {
      // With more padding, the three short cards overtake the two longer
      // ones. The shared height must switch sides without a new script.
      await page.getByRole('button', { name: /Adjust Export Settings/i }).click();
      await slider.press('End');
      const expanded = await read();
      assert.equal(expanded.padding, 40);
      assert.ok(expanded.rows[0].sum > expanded.rows[1].sum);
      checkBalance(expanded, 8);
      await slider.press('Home');
      assert.deepEqual(await read(), reverse);
      await page.keyboard.press('Escape');
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-column-side]').parentElement).flexDirection === 'column');
  const phone = await read();
  assert.ok(phone.stacked);
  checkBalance(phone);
  assert.deepEqual(errors, []);
  console.log('Vertical spacing passed: tallest on either side, equal shares, manual split, keyboard, reload, A4 and mobile.');
} finally {
  await browser.close();
}
