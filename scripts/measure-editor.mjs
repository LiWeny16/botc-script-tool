// Run against vite preview. BASE_URL=http://127.0.0.1:4173/ node scripts/measure-editor.mjs
// Set THROTTLE=1 to measure a cold editor mount at 10 Mbps with 45 ms latency.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4173/');
const browser = await chromium.launch();
const results = [];
const fixture = [{ id: '_meta', name: 'Performance test' },
  'washerwoman', 'librarian', 'investigator', 'chef', 'empath', 'fortuneteller', 'undertaker',
  'monk', 'ravenkeeper', 'virgin', 'slayer', 'soldier', 'mayor', 'butler', 'drunk', 'recluse',
  'saint', 'poisoner', 'spy', 'scarletwoman', 'baron', 'imp'];
try {
  for (let i = 0; i < Number(process.env.RUNS || 3); ++i) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, serviceWorkers: 'block' });
    await page.route('**/*', r => new URL(r.request().url()).origin === base.origin ? r.continue() : r.abort());
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    if (process.env.THROTTLE === '1') {
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false, latency: 45, downloadThroughput: 1250000, uploadThroughput: 625000,
      });
    }
    const scriptMs = async () => (await cdp.send('Performance.getMetrics')).metrics
      .find(metric => metric.name === 'ScriptDuration').value * 1000;
    await page.addInitScript(() => {
      const observer = new MutationObserver(() => {
        if (document.querySelector('textarea[aria-label="Script JSON"]')) {
          performance.mark('editor-mounted');
          observer.disconnect();
        }
      });
      observer.observe(document, { childList: true, subtree: true });
    });
    await page.goto(new URL('?lang=en#/', base).href, { waitUntil: 'domcontentloaded' });
    const input = page.getByRole('textbox', { name: 'Script JSON', exact: true });
    await input.waitFor();
    await page.waitForTimeout(500);
    const stats = await page.evaluate(() => {
      const scripts = performance.getEntriesByType('resource').filter(e =>
        new URL(e.name).origin === location.origin && new URL(e.name).pathname.endsWith('.js'));
      return {
        jsBytes: scripts.reduce((total, e) => total + e.decodedBodySize, 0),
        encodedJsBytes: scripts.reduce((total, e) => total + e.encodedBodySize, 0),
        mountMs: Math.round(performance.getEntriesByName('editor-mounted')[0].startTime),
      };
    });
    await input.fill(JSON.stringify(fixture));
    await page.getByRole('button', { name: 'Generate Script', exact: true }).click();
    await page.locator('#script-preview [data-team-title=demon]').first().waitFor();
    await page.waitForTimeout(600);
    await input.focus();
    await input.press('Control+End');
    const typingStart = await scriptMs();
    await input.pressSequentially(' '.repeat(20));
    stats.typeMs = Math.round((await scriptMs()) - typingStart);
    assert.deepEqual(JSON.parse(await input.inputValue()).slice(1), fixture.slice(1));
    await page.waitForTimeout(600);
    const start = await scriptMs();
    for (let j = 0; j < 3; ++j) {
      await page.getByRole('button', { name: 'Export JSON', exact: true }).click();
      const dialog = page.getByRole('dialog').last();
      await dialog.waitFor();
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
    }
    stats.dialogMs = Math.round((await scriptMs()) - start);
    assert.deepEqual(errors, []);
    console.log(stats);
    results.push(stats);
    await page.close();
  }
  console.log('Medians', Object.fromEntries(Object.keys(results[0]).map(key => [
    key, results.map(row => row[key]).sort((a, b) => a - b)[Math.floor(results.length / 2)],
  ])));
} finally {
  await browser.close();
}
