// Run against the production preview: BASE_URL=http://127.0.0.1:4173/ node scripts/test-analytics-consent.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:4173/');
const key = 'botc-analytics-consent-v1';
const google = url => /https:\/\/(?:www\.googletagmanager\.com|(?:[\w-]+\.)?google-analytics\.com|analytics\.google\.com)\//.test(url);
const browser = await chromium.launch();

async function setup(options = {}) {
  const context = await browser.newContext({ serviceWorkers: 'block', ...options });
  const requests = [];
  await context.route('**/*', route => {
    const url = route.request().url();
    if (google(url)) {
      requests.push(url);
      // Never transmit test traffic to the real analytics property.
      return route.fulfill({ status: 200, contentType: 'application/javascript', body: 'window.__testGoogleLoaded = true;' });
    }
    return new URL(url).origin === base.origin ? route.continue() : route.abort();
  });
  return { context, requests };
}

try {
  const sitemap = await readFile('docs/sitemap.xml', 'utf8');
  const scriptPath = new URL(sitemap.match(/<loc>(https:\/\/[^<]+\/scripts\/[^<]+\.html)<\/loc>/)[1]).pathname;
  for (const path of ['/?lang=de', '/docs/', '/docs/zh-cn/', '/docs/es/', '/examples/', '/scripts/', '/zh-cn/', '/es/', scriptPath]) {
    const { context, requests } = await setup();
    const page = await context.newPage();
    await page.goto(new URL(path, base).href);
    await page.locator('#botc-analytics-consent .botc-consent-panel').waitFor();
    assert.equal(requests.length, 0, `${path}: no request to Google before a choice`);
    assert.equal(await page.evaluate(() => typeof window.gtag), 'undefined', `${path}: no analytics queue before consent`);
    await context.close();
  }

  const campaign = await setup();
  const landing = await campaign.context.newPage();
  await landing.goto(new URL('/?lang=de&utm_source=botcmap&utm_medium=referral&secret=private-key#/repo/preview?json=%2Fexamples%2Fravenswood.json', base).href,
    { referer: 'https://botcmap.de/links?private=private-key' });
  assert.equal(campaign.requests.length, 0);
  await landing.locator('.botc-consent-close').click();
  assert.equal(await landing.evaluate(key => localStorage.getItem(key), key), null, 'dismissal does not grant consent');
  assert.equal(campaign.requests.length, 0);
  await landing.locator('.botc-consent-launcher').click();
  await landing.locator('#botc-analytics-consent [data-choice="accept"]').click();
  const commands = await landing.evaluate(() => window.dataLayer.slice(0, 3).map(item => Array.from(item)));
  assert.deepEqual(commands[0], ['consent', 'default', {
    analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  }]);
  assert.deepEqual(commands[1], ['consent', 'update', { analytics_storage: 'granted' }]);
  assert.equal(commands[2][0], 'js');
  const config = await landing.evaluate(() => window.dataLayer.find(item => item[0] === 'config')[2]);
  assert.equal(config.page_referrer, 'https://botcmap.de/');
  assert.equal(config.page_location, new URL('/repo/preview?lang=de&utm_source=botcmap&utm_medium=referral', base).href);
  assert.equal(config.allow_google_signals, false);
  assert.equal(config.allow_ad_personalization_signals, false);
  assert.equal(await landing.evaluate(() => {
    const before = window.dataLayer.length;
    window.gtag('event', 'web_vitals', { metric_name: 'FCP' });
    return window.dataLayer.length === before;
  }), true, 'a new grant does not submit metrics from before consent');
  await landing.evaluate(() => {
    history.replaceState(null, '', '/#/shared/private-key');
    window.gtag('event', 'share_script', {});
  });
  const lastEvent = await landing.evaluate(() => window.dataLayer.at(-1)[2]);
  assert.equal(lastEvent.page_location, new URL('/shared', base).href);
  assert.doesNotMatch(await landing.evaluate(() => JSON.stringify(window.dataLayer)), /private-key|ravenswood\.json/i);
  await campaign.context.close();

  const { context, requests } = await setup({ viewport: { width: 360, height: 800 } });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const sample = '/?lang=de#/repo/preview?json=%2Fexamples%2Fravenswood.json';
  await page.goto(new URL(sample, base).href);
  const panel = page.locator('#botc-analytics-consent .botc-consent-panel');
  const settings = page.locator('#botc-analytics-consent .botc-consent-launcher');
  const reject = page.locator('#botc-analytics-consent [data-choice="reject"]');
  const accept = page.locator('#botc-analytics-consent [data-choice="accept"]');
  const measurementId = await page.locator('script[src="/analytics-consent.js"]').getAttribute('data-ga-id');
  await panel.waitFor();
  assert.match(await panel.innerText(), /Statistik-Einstellungen/);
  assert.match(await panel.innerText(), /zwei Jahre/, 'the German consent notice states the default cookie lifetime');
  const bounds = await panel.boundingBox();
  assert.ok(bounds.x >= 0 && bounds.y >= 0 && bounds.x + bounds.width <= 360 && bounds.y + bounds.height <= 800, 'consent panel fits on mobile');
  assert.equal(await reject.evaluate(el => getComputedStyle(el).backgroundColor), await accept.evaluate(el => getComputedStyle(el).backgroundColor), 'both choices are equally prominent');
  await page.locator('#script-preview').getByText(/wird ein Scherge (?:zum|der neue) Imp/).first().waitFor();
  assert.equal(requests.length, 0);
  await reject.click();
  assert.equal(await page.evaluate(key => localStorage.getItem(key), key), 'rejected');
  await page.reload();
  await settings.waitFor();
  assert.equal(requests.length, 0, 'rejection persists on reload');
  await page.goto(new URL('/docs/', base).href);
  await settings.waitFor();
  assert.equal(requests.length, 0, 'rejection carries to documentation');

  await settings.click();
  const load = page.waitForRequest(request => google(request.url()));
  await accept.click();
  await load;
  await page.waitForFunction(() => window.__testGoogleLoaded);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), key), 'accepted');
  assert.equal(requests.length, 1, 'one Google tag loads after acceptance');
  await page.evaluate(id => {
    document.cookie = '_ga=test; path=/; SameSite=Lax';
    document.cookie = '_ga_' + id.replace(/^G-/, '') + '=test; path=/; SameSite=Lax';
    document.cookie = 'editor_pref=test; path=/; SameSite=Lax';
    window.__keepUserWork = 'unsaved';
    window.gtag('event', 'before_withdrawal');
  }, measurementId);
  assert.ok(await page.evaluate(() => window.dataLayer.some(item => item[1] === 'before_withdrawal')));

  const second = await context.newPage();
  await second.goto(new URL('/?lang=en', base).href);
  await second.waitForFunction(() => window.__testGoogleLoaded);
  assert.equal(requests.length, 2, 'acceptance carries to a second page');
  assert.equal(await second.evaluate(() => {
    window.gtag('event', 'web_vitals', { metric_name: 'FCP' });
    return window.dataLayer.at(-1)[1];
  }), 'web_vitals', 'a returning consenting visitor retains performance measurements');
  const example = await readFile('public/examples/ravenswood.json', 'utf8');
  await second.getByRole('textbox', { name: 'Script JSON', exact: true }).fill(example);
  await second.getByRole('button', { name: 'Generate Script', exact: true }).click();
  await second.waitForFunction(() => window.dataLayer.some(item => item[1] === 'generate_script'));
  await settings.click();
  await reject.click();
  await second.waitForFunction(id => window[`ga-disable-${id}`] === true, measurementId);
  assert.deepEqual(await second.evaluate(() => Array.from(window.dataLayer.at(-1))),
    ['consent', 'update', { analytics_storage: 'denied' }]);
  const afterWithdrawal = requests.length;
  const blocked = await page.evaluate(id => {
    const before = window.dataLayer.length;
    window.gtag('event', 'after_withdrawal');
    return { before, after: window.dataLayer.length, cookies: document.cookie, work: window.__keepUserWork,
      disabled: window[`ga-disable-${id}`] };
  }, measurementId);
  assert.equal(blocked.disabled, true);
  assert.equal(blocked.before, blocked.after, 'events are not queued after withdrawal');
  assert.doesNotMatch(blocked.cookies, /(?:^|;\s*)_ga(?:_|=)/, 'analytics cookies are removed');
  assert.match(blocked.cookies, /editor_pref=test/);
  assert.equal(blocked.work, 'unsaved', 'withdrawing does not reload and discard editor state');
  const beforeSecondAction = await second.evaluate(() => window.dataLayer.length);
  await second.getByRole('button', { name: 'Generate Script', exact: true }).click();
  assert.equal(await second.evaluate(() => window.dataLayer.length), beforeSecondAction, 'withdrawal also blocks editor events in another tab');
  assert.equal(requests.length, afterWithdrawal);

  await settings.click();
  await accept.click();
  assert.equal(requests.length, afterWithdrawal, 're-acceptance reuses the already loaded tag');
  assert.equal(await page.evaluate(id => window[`ga-disable-${id}`], measurementId), false);
  await settings.click();
  await reject.click();
  const beforeReload = requests.length;
  await page.reload();
  await settings.waitFor();
  assert.equal(requests.length, beforeReload, 'Google is not loaded on a later page after withdrawal');
  await context.close();

  const unavailable = await setup();
  const noStorage = await unavailable.context.newPage();
  await noStorage.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new Error('Storage unavailable'); } });
  });
  await noStorage.goto(new URL('/docs/', base).href);
  assert.equal(unavailable.requests.length, 0);
  await noStorage.locator('#botc-analytics-consent [data-choice="accept"]').click();
  assert.equal(unavailable.requests.length, 1, 'session-only consent works without storage');
  await noStorage.reload();
  await noStorage.locator('#botc-analytics-consent .botc-consent-panel').waitFor();
  assert.equal(unavailable.requests.length, 1, 'unavailable storage defaults back to no consent');
  await unavailable.context.close();

  // A failed script request is different from an explicit refusal. Recover
  // only for consenting visitors, and never replay a withdrawn visit.
  for (const withdraw of [false, true]) {
    const retry = await setup();
    const tab = await retry.context.newPage();
    tab.setDefaultTimeout(5000);
    let attempts = 0;
    await tab.route('https://www.googletagmanager.com/gtag/js*', route => {
      attempts++;
      return attempts === 1 ? route.abort('internetdisconnected') : route.fallback();
    });
    await tab.goto(new URL('/docs/homebrew/', base).href);
    const optIn = tab.locator('[data-choice="accept"]');
    const open = tab.locator('.botc-consent-launcher');
    const reconnect = () => tab.evaluate(() => window.dispatchEvent(new Event('online')));
    await reconnect();
    assert.equal(attempts, 0, 'no retry before consent');
    const failed = tab.waitForEvent('requestfailed', request => google(request.url()));
    await optIn.click();
    await failed;
    await tab.waitForLoadState('networkidle');
    assert.equal(attempts, 1);
    await tab.evaluate(() => window.gtag('event', 'fixture_during_outage'));
    if (withdraw) {
      await open.click();
      await tab.locator('[data-choice="reject"]').click();
      await reconnect();
      await tab.waitForLoadState('networkidle');
      assert.equal(attempts, 1, 'no retry after withdrawal');
      await open.click();
      await optIn.click();
    } else {
      await reconnect();
    }
    await tab.waitForFunction(() => window.__testGoogleLoaded);
    await reconnect();
    const events = await tab.evaluate(() => window.dataLayer.map(item => [item[0], item[1]]));
    assert.equal(attempts, 2, 'retry once and reuse a successfully loaded tag');
    assert.equal(events.filter(([cmd]) => cmd === 'config').length, 1, 'only one initial page view');
    assert.equal(events.some(([, event]) => event === 'fixture_during_outage'), !withdraw);
    await retry.context.close();
  }
  console.log('Analytics consent verified across editor and generated pages, including refusal, opt-in, withdrawal, other tabs and unavailable storage.');
} finally {
  await browser.close();
}
