// Test the actual first frames, including the interval before editor CSS is applied.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = new URL(process.env.BASE_URL || 'http://localhost:5173/');
const browser = await chromium.launch({ args: ['--disable-features=OverlayScrollbar'] });
const entry = /\/(?:src\/main\.tsx|assets\/main-[\w-]+\.js)$/;
try {
  for (const [lang, width, height, reduce] of [
    ['en', 1396, 820, false], ['cn', 390, 844, false], ['ja', 1280, 800, true],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height }, reducedMotion: reduce ? 'reduce' : 'no-preference', serviceWorkers: 'block',
    });
    page.setDefaultTimeout(25000);
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.addInitScript(() => {
      window.framesSeen = [];
      function measure() {
        const screen = document.querySelector('.app-startup');
        const svg = screen?.querySelector('svg');
        if (svg) {
          const box = svg.getBoundingClientRect();
          const title = screen.querySelector('h1').getBoundingClientRect();
          window.framesSeen.push({
            left: box.left, top: box.top, title: title.left, center: box.left + box.width / 2,
            overflow: screen.scrollWidth > screen.clientWidth + 1,
          });
        }
        if (screen || !window.framesSeen.length) requestAnimationFrame(measure);
      }
      requestAnimationFrame(measure);
      window.fades = [];
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (...args) {
        const animation = animate.apply(this, args);
        if (this.matches('.app-startup')) {
          window.fades.push([animation.effect.getTiming().duration, this.inert]);
        }
        return animation;
      };
    });
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== base.origin) return route.abort();
      if (entry.test(url.pathname)) await gate;
      return route.continue();
    });
    await page.goto(new URL('?lang=' + lang + '#/', base).href, { waitUntil: 'commit' });
    await page.locator('.app-startup [role=status]').waitFor();
    await page.waitForFunction(() => window.framesSeen.length >= 3);
    assert.equal(await page.locator('.app-startup').getAttribute('lang'), lang === 'cn' ? 'zh-CN' : lang);
    if (reduce) assert.equal(await page.locator('.app-startup .hand').evaluate(el => getComputedStyle(el).animationName), 'none');
    release();
    await page.locator('#language-switcher').waitFor();
    await page.locator('.app-startup').waitFor({ state: 'detached' });
    const { frames, fades } = await page.evaluate(() => ({ frames: window.framesSeen, fades: window.fades }));
    for (const frame of frames) {
      assert.ok(Math.abs(frame.center - width / 2) < 0.6, 'Clock centered in viewport');
      assert.equal(frame.overflow, false);
      for (const key of ['left', 'top', 'title']) {
        assert.ok(Math.abs(frame[key] - frames[0][key]) < 0.6,
          lang + ' changed ' + key + ' from ' + frames[0][key] + ' to ' + frame[key]);
      }
    }
    assert.deepEqual(fades, reduce ? [] : [[260, true]]);
    assert.deepEqual(errors, []);
    console.log(lang, frames.length, 'stable frames,', fades.length, 'exit animations');
    await page.close();
  }
  const failed = await browser.newPage({ serviceWorkers: 'block' });
  await failed.route('**/*', route => {
    const url = new URL(route.request().url());
    return url.origin === base.origin && !entry.test(url.pathname) ? route.continue() : route.abort();
  });
  await failed.goto(new URL('?lang=cn', base).href);
  await failed.locator('.app-startup[data-error]').waitFor({ timeout: 5000 });
  assert.match(await failed.locator('.app-startup [role=status]').textContent(), /刷新/);
  console.log('Verified localized entry failure');
} finally {
  await browser.close();
}
