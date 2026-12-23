/** Validate the production search pages against the built script library. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { manualPages } from './manual/index.mjs';
import { generateDirectory, generateScriptPage } from './generate-seo-html.mjs';
import { readCharacterNames } from './catalog-characters.mjs';
import { escapeHtml } from './site-page.mjs';
import { META } from '../src/utils/seoConfig.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const docs = path.join(root, 'docs');
const origin = 'https://botc.letshare.fun';
const read = (file) => fs.readFileSync(path.join(docs, file), 'utf8');
const manifestData = JSON.parse(read('scripts/json/manifest.json'));
const manifest = manifestData.scripts;
const externalLinks = Array.isArray(manifestData.links) ? manifestData.links : [];
const contactEmail = JSON.parse(fs.readFileSync(path.join(root, 'src/utils/contact.json'), 'utf8')).email;
const safeHttps = value => {
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.href : ''; }
  catch { return ''; }
};
const sitemap = read('sitemap.xml');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
assert.deepEqual(read('sitemap.txt').trimEnd().split(/\r?\n/), urls, 'both sitemap formats list the same canonical URLs');
for (const ext of ['xml', 'txt']) {
  assert.ok(read('robots.txt').split(/\r?\n/).includes(`Sitemap: ${origin}/sitemap.${ext}`));
}
for (const url of urls) assert.equal(new URL(url).href, url, 'URLs are escaped and absolute');
const expectedLocales = new Map([
  ['zh-CN', `${origin}/zh-cn/`],
  ['en', `${origin}/`],
  ['es', `${origin}/es/`],
  ['x-default', `${origin}/`],
]);

const guides = manualPages();
const features = JSON.parse(read('features.json'));
const practice = JSON.parse(read('examples/archivist.json'));
assert.deepEqual(practice.slice(1).map(item => item.id || item),
  ['washerwoman', 'chef', 'empath', 'monk', 'my_archivist', 'butler', 'poisoner', 'imp'],
  'the worked example uses five Townsfolk and a single Outsider');
const custom = practice.find(item => item.id === 'my_archivist');
assert.equal(custom.team, 'townsfolk');
assert.equal(custom.jinxes[0].id, 'chef');
assert.match(custom.jinxes[0].reason, /number of Outsiders/);
const full = read('llms-full.txt');
const png = fs.readFileSync(path.join(docs, 'examples/ravenswood.png'));
const pdf = fs.readFileSync(path.join(docs, 'examples/ravenswood.pdf')).toString('latin1');
const sampleJson = JSON.parse(read('examples/ravenswood.json'));
assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], features.features['print-pdf'].imagePixels);
assert.ok(pdf.startsWith('%PDF-'));
assert.equal(pdf.match(/\/Type\s*\/Page\b/g)?.length, features.example.pdfPages.length);
assert.equal(sampleJson[0].name, features.example.title);
assert.equal(sampleJson.length, 8);
for (const slug of Object.keys(features.features)) assert.ok(features.topics[slug], slug);
assert.equal(guides.length, 54);
assert.equal(Object.keys(features.topics).length, 18);
for (const url of Object.values(features.example.localizedPdfs)) {
  const sample = fs.readFileSync(path.join(docs, new URL(url).pathname.slice(1)), 'latin1');
  assert.ok(sample.startsWith('%PDF-'));
  assert.equal(sample.match(/\/Type\s*\/Page\b/g)?.length, 2);
}
const titles = new Set();
const descriptions = new Set();
assert.equal(urls.length, manifest.length + 4 + guides.length, 'sitemap includes directory, locale pages, guides and every script');
for (const guide of guides) assert.ok(urls.includes(origin + guide.path), `sitemap includes ${guide.path}`);
const startup = read('index.html');
for (const [file, lang, home, meta] of [['README.md', 'en', startup, META.en], ['README-CN.md', 'zh-CN', read('zh-cn/index.html'), META.cn]]) {
  const readme = fs.readFileSync(path.join(root, file), 'utf8');
  // The product name stays stable when the search title changes.
  const graph = JSON.parse(home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  const app = graph.find(item => item['@type'] === 'WebApplication');
  assert.ok(app.alternateName.includes(meta.appTitle) && features.alternateName.includes(meta.appTitle));
  assert.ok(readme.includes(`<h1 align="center">${meta.appTitle}</h1>`), `${file} matches the site name`);
  assert.ok(home.includes(`<title>${escapeHtml(meta.title)}</title>`));
  assert.ok(home.includes(`<meta name="description" content="${escapeHtml(meta.description)}"`));
  for (const field of ['title', 'description']) {
    const value = escapeHtml(meta[field]);
    assert.ok(home.includes(`<meta property="og:${field}" content="${value}"`), `${lang} Open Graph ${field}`);
    assert.ok(home.includes(`<meta name="twitter:${field}" content="${value}"`), `${lang} Twitter ${field}`);
  }
  for (const slug of ['translate-script', 'homebrew']) {
    const url = features.topics[slug][lang].url;
    assert.ok(readme.includes(url) && home.includes(`href="${new URL(url).pathname}"`), url);
  }
}
assert.equal(startup.match(/<main class="app-startup"/g)?.length, 1);
assert.match(startup, /<noscript>[\s\S]+Enable JavaScript[\s\S]+<\/noscript>/);
assert.match(startup, /href="\/scripts\/"/);
const interactiveHome = startup.replace(/<noscript>[\s\S]*?<\/noscript>/gi, '');
for (const link of ['/docs/homebrew/', '/docs/zh-cn/translate-script/', '/examples/']) {
  assert.ok(interactiveHome.includes(`href="${link}"`), `startup links to ${link} outside noscript`);
}
assert.equal(new Set(urls).size, urls.length, 'sitemap URLs are unique');
assert.ok(!urls.some((url) => url.includes('#')), 'sitemap does not contain fragment routes');
assert.ok(!urls.includes(`${origin}/repo`) && !urls.includes(`${origin}/changelog`), 'nonexistent paths are excluded');

const scriptUrls = [];
const seenJsonUrls = new Set();
for (const url of urls) {
  const parsed = new URL(url);
  assert.equal(parsed.origin, origin);
  const relativePath = parsed.pathname.endsWith('/') ? `${parsed.pathname.slice(1)}index.html` : parsed.pathname.slice(1);
  const html = read(relativePath);
  const canonical = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)];
  assert.equal(canonical.length, 1, `${url} has one canonical`);
  assert.equal(canonical[0][1], url, `${url} is self-canonical`);
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
  assert.ok(title && !titles.has(title), `Missing or duplicate title on ${url}`);
  assert.ok(description && !descriptions.has(description), `Missing or duplicate description on ${url}`);
  titles.add(title);
  descriptions.add(description);
  assert.match(html, /<main\b[^>]*>[\s\S]*<h1>/);
  assert.match(html, /<script defer src="\/analytics-consent\.js" data-ga-id="[^"]+"><\/script>/, `${url} offers analytics consent`);
  assert.doesNotMatch(html, /<script[^>]+src="https:\/\/www\.googletagmanager\.com/i, `${url} does not load analytics before consent`);
  assert.doesNotMatch(html, /<meta\s+http-equiv=["']refresh["']/i, `${url} stays readable`);
  const jsonLd = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.ok(jsonLd.length > 0, `${url} has structured data`);
  for (const match of jsonLd) JSON.parse(match[1]);

  if (parsed.pathname.startsWith('/scripts/') && parsed.pathname.endsWith('.html')) {
    scriptUrls.push(url);
    const preview = html.match(/href="([^"]+#\/repo\/preview\?json=[^"]+)"/);
    assert.ok(preview, `${url} links to the JSON-backed preview`);
    const hash = new URL(preview[1].replaceAll('&amp;', '&'), url).hash;
    const jsonUrl = decodeURIComponent(new URLSearchParams(hash.slice(hash.indexOf('?') + 1)).get('json'));
    const entry = manifest.find(entry => entry.jsonUrl === jsonUrl);
    assert.ok(entry, `${url} points to a script in the manifest`);
    const article = JSON.parse(jsonLd[0][1]);
    assert.equal(decodeURIComponent(new URL(article.encoding.contentUrl).pathname), entry.jsonUrl);
    if (entry.nameEn && entry.nameEn !== entry.name) {
      assert.ok(html.includes(`?lang=en${hash}`), `${url} has an English preview`);
      assert.match(html, /<section lang="en">/);
    }
    assert.ok(fs.existsSync(path.join(docs, jsonUrl.slice(1))), `${jsonUrl} exists in the build`);
    assert.ok(!seenJsonUrls.has(jsonUrl), `${jsonUrl} has one landing page`);
    seenJsonUrls.add(jsonUrl);
    assert.match(html, /角色列表/, `${url} contains the script's characters`);
    assert.match(html, /剧本来源：/);
    assert.match(html, /来源与免责声明/);
    assert.match(html, /如有侵权，请联系/);
    assert.ok(html.includes(`href="mailto:${escapeHtml(contactEmail)}"`), `${url} has the shared removal contact`);
    assert.match(html, /unofficial community tool/);
    if (entry.sourceUnverified) assert.ok(html.includes('项目存档 · 原始出处待核实'));
    else if (entry.sourceName) assert.ok(html.includes(escapeHtml(entry.sourceName)));
    if (safeHttps(entry.sourceUrl)) assert.ok(html.includes(`href="${escapeHtml(safeHttps(entry.sourceUrl))}"`), `${url} links to its source`);
    const source = JSON.parse(read(jsonUrl.slice(1)));
    const jinxCount = source.reduce((count, item) => count
      + Number(String(item.team).toLowerCase() === 'a jinxed' && !!item.ability && !!item.name)
      + (item.jinxes?.length || 0), 0);
    assert.equal((html.match(/<dt>/g) || []).length, jinxCount, `${url} includes the script's jinx descriptions`);
  }
}

assert.equal(scriptUrls.length, manifest.length);
const directory = read('scripts/index.html');
for (const url of scriptUrls) assert.ok(directory.includes(`href="${new URL(url).pathname}"`), `directory links to ${url}`);
assert.match(directory, /来源与免责声明/);
assert.ok(directory.includes(`href="mailto:${escapeHtml(contactEmail)}"`));
if (externalLinks.length) assert.match(directory, /外部剧本 · External scripts/);
for (const entry of externalLinks) {
  const source = safeHttps(entry.sourceUrl);
  if (!source) continue;
  assert.ok(directory.includes(`href="${escapeHtml(source)}"`), `directory links to ${entry.name}'s original source`);
  assert.ok(directory.includes(escapeHtml(entry.name)) && directory.includes(escapeHtml(entry.author || '未知')));
  assert.ok(!urls.includes(source), 'external sources do not become local sitemap pages');
}
const adversarialDirectory = generateDirectory([], [
  { name: '<img src=x onerror=alert(1)>', author: 'Author <script>', sourceName: 'Source & archive', sourceUrl: 'https://example.org/path?one=1&two=2' },
  { name: 'Unsafe source', author: 'Nobody', sourceName: 'Unsafe', sourceUrl: 'javascript:alert(1)' },
  { name: 'Credential source', author: 'Nobody', sourceName: 'Unsafe', sourceUrl: 'https://user:pass@example.org/' },
], contactEmail);
assert.ok(adversarialDirectory.includes('&lt;img src=x onerror=alert(1)&gt;') && adversarialDirectory.includes('Author &lt;script&gt;'));
assert.ok(adversarialDirectory.includes('Source &amp; archive') && adversarialDirectory.includes('https://example.org/path?one=1&amp;two=2'));
assert.doesNotMatch(adversarialDirectory, /href="javascript:|Unsafe source|Credential source|<img src=x/i, 'unsafe source URLs and markup are not rendered');
const adversarialEntry = { ...manifest[0], name: '<unsafe name>', sourceName: '<unsafe source>', sourceUrl: 'javascript:alert(1)', sourceUnverified: true };
const adversarialPage = generateScriptPage(adversarialEntry, readCharacterNames(root), contactEmail);
assert.ok(adversarialPage.includes('&lt;unsafe name&gt;') && adversarialPage.includes('项目存档 · 原始出处待核实'));
assert.doesNotMatch(adversarialPage, /href="javascript:|<unsafe name>|<unsafe source>/i);
const llms = read('llms.txt');
for (const filename of ['llms-full.txt', 'features.json']) assert.ok(llms.includes(origin + '/' + filename));
assert.match(startup, /href="\/examples\/"/);
assert.match(startup, /href="\/docs\/choose-a-tool\/"/);
assert.match(startup, /href="\/features.json"/);
assert.match(startup, /href="\/docs\/"/);
assert.match(directory, /href="\/docs\/zh-cn\/"/);
const guideRoots = { 'zh-CN': '/docs/zh-cn/', en: '/docs/', es: '/docs/es/' };
for (const guide of guides) {
  const url = origin + guide.path;
  const html = read(guide.path.slice(1) + 'index.html');
  assert.ok(llms.includes(url), `llms.txt links to ${guide.path}`);
  const topic = guide.slug;
  const markdown = read(guide.markdownPath);
  const language = guide.lang === 'cn' ? 'zh-CN' : guide.lang;
  const record = features.topics[topic || 'index'][language];
  assert.equal(record.url, url);
  assert.equal(record.markdown, origin + guide.markdownPath);
  assert.ok(html.includes(`type="text/markdown" href="${record.markdown}"`));
  assert.ok(llms.includes(record.markdown));
  assert.ok(markdown.includes(url) && markdown.includes(guide.description));
  assert.ok(full.includes(markdown.trim().replace(/^#/gm, '##')), `Missing full text for ${url}`);
  assert.doesNotMatch(markdown, /\{\{ravenswood\}\}/);
  for (const [, link] of markdown.matchAll(/\]\(([^\s)]+)\)/g)) {
    assert.ok(link.startsWith('https://'), `Non-absolute Markdown link ${link} in ${url}`);
    const target = new URL(link);
    if (target.origin === origin) assert.ok(fs.existsSync(path.join(docs, target.pathname)), link);
  }
  for (const [lang, prefix] of Object.entries({ ...guideRoots, 'x-default': guideRoots.en })) {
    const alternate = origin + (topic === 'examples' ? prefix.replace('/docs/', '/examples/') : prefix + (topic ? topic + '/' : ''));
    assert.ok(urls.includes(alternate) && html.includes(`hreflang="${lang}" href="${alternate}"`), `Bad alternate on ${url}`);
  }
  if (topic) assert.match(html, /<article>[\s\S]+<h2 id="section-1">/);
  if (topic === 'translate-script') {
    for (const url of [features.example.pdf, ...Object.values(features.example.localizedPdfs)]) {
      assert.ok(html.includes(`href="${new URL(url).pathname}" download`), url);
    }
    assert.ok(markdown.includes(features.features.homebrew.practiceJson));
  }
  if (topic === 'quick-start') {
    const sample = html.match(/<code class="language-json">([\s\S]+?)<\/code>/)[1];
    assert.deepEqual(JSON.parse(sample.replaceAll('&quot;', '"')), sampleJson);
  }
  if (topic === 'examples') {
    for (const asset of ['input', 'playerSheet', 'pdf']) {
      assert.ok(html.includes(`href="${new URL(features.example[asset]).pathname}" download`));
    }
    assert.ok(html.includes(new URL(features.example.preview).hash));
  }
  for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const target = new URL(href, url);
    if (target.origin !== origin) continue;
    if (target.pathname.endsWith('/')) assert.ok(urls.includes(origin + target.pathname), `Bad link ${href} on ${url}`);
    else assert.ok(fs.existsSync(path.join(docs, target.pathname)), `Missing ${href} on ${url}`);
  }
}
for (const url of scriptUrls) assert.ok(llms.includes(url), `llms.txt links to ${url}`);

for (const file of ['index.html', 'zh-cn/index.html', 'es/index.html']) {
  const html = read(file);
  const links = new Map([...html.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map((match) => [match[1], match[2]]));
  assert.deepEqual(links, expectedLocales, `${file} links to real language versions`);
}
assert.match(read('zh-cn/index.html'), /href="\/\?lang=cn"/);
assert.match(read('es/index.html'), /href="\/\?lang=es"/);
assert.match(read('robots.txt'), /User-agent: OAI-SearchBot\s+Allow: \/(?:\s|$)/);

const troubleBrewing = manifest.find((entry) => entry.nameEn === 'Trouble Brewing');
assert.ok(troubleBrewing);
const troubleUrl = troubleBrewing.jsonUrl.split('/').map(encodeURIComponent).join('/');
const troublePage = scriptUrls.map((url) => read(new URL(url).pathname.slice(1)))
  .find((html) => html.includes(encodeURIComponent(troubleUrl)));
assert.ok(troublePage && troublePage.includes('洗衣妇') && troublePage.includes('Washerwoman'),
  'official character IDs resolve to readable Chinese and English names');
console.log(`SEO output verified: ${urls.length} canonical URLs, ${scriptUrls.length} script previews, ${guides.length} documentation pages.`);
