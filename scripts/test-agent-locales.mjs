// Checks localized suggestion routing without contacting a model or an external site.
// BASE_URL=http://127.0.0.1:5318/ node scripts/test-agent-locales.mjs
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:5318/');
const languages = ['ja', 'fr', 'ko', 'ru', 'pl', 'th', 'vi', 'de', 'es'];
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  await context.route('**/*', route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
  const page = await context.newPage();
  await page.goto(base.href, { waitUntil: 'domcontentloaded' });
  const result = await page.evaluate(async () => {
    const { localizedAgentRoute } = await import('/src/utils/agentLanguage.ts');
    const { preloadUiLocale, translations } = await import('/src/utils/i18n/index.ts');
    const languages = ['ja', 'fr', 'ko', 'ru', 'pl', 'th', 'vi', 'de', 'es'];
    await Promise.all(languages.map(language => preloadUiLocale(language)));
    return {
      rows: languages.flatMap(language => ['s1', 's2', 's3', 'e1', 'e2', 'e3'].map(key => {
        const prompt = translations[language][`agent.${key}`];
        return { language, key, prompt, route: localizedAgentRoute(prompt, language) };
      })),
      baseline: ['cn', 'en'].map(language => localizedAgentRoute(translations[language]['agent.s1'], language)),
    };
  });
  for (const { language, key, prompt, route } of result.rows) {
    assert.ok(prompt, `${language} ${key} prompt`);
    assert.equal(route.rules, ['s1', 's2', 's3', 'e2'].includes(key), `${language} ${key}: rules`);
    assert.equal(route.editor, ['e1', 'e2', 'e3'].includes(key), `${language} ${key}: editor`);
    assert.equal(route.currentScript, ['e1', 'e2'].includes(key), `${language} ${key}: current script`);
    if (key === 's1') assert.match(route.query, /drunk.*poisoned/i, `${language} ${key}: knowledge query`);
    if (key === 's2') assert.match(route.query, /Imp death/i, `${language} ${key}: knowledge query`);
    if (key === 's3') assert.match(route.query, /Mathematician Drunk jinx/i, `${language} ${key}: knowledge query`);
    if (key === 'e2') assert.match(route.query, /check jinx/i, `${language} ${key}: knowledge query`);
  }
  for (const route of result.baseline) assert.deepEqual(route, { casual: false, mutation: false, editor: false, rules: false, currentScript: false, query: '' });
  console.log(`Passed ${result.rows.length} suggestion routes across ${languages.length} languages; Chinese and English routing remains unchanged.`);
  await context.close();
} finally {
  await browser.close();
}
