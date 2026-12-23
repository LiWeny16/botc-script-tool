import { LANG_TO_BCP47, LANGUAGE_URLS, META, SITE_URL } from '../../src/utils/seoConfig.js';

// Keep discovery files and HTML in sync. Only the documented, public URLs are listed.
const features = {
  'import-json': { input: 'JSON array of character IDs or objects, optional _meta', fileSync: 'Requires browser support and file permission' },
  repository: { directory: SITE_URL + '/scripts/', manifest: SITE_URL + '/scripts/json/manifest.json' },
  characters: { maxIconMB: 2 },
  'custom-jinx': { requiredCharacters: 2 },
  'night-order': { tracks: ['firstNight', 'otherNight'], noAction: 0 },
  layout: { separateStorytellerSheet: true },
  themes: { maxFontMB: 15, fontFormats: ['TTF', 'OTF', 'WOFF', 'WOFF2'] },
  'export-json': { formats: ['original', 'localized full', 'official IDs'] },
  'translate-script': { officialRoles: 'Resolve by ID in the selected language', homebrewText: 'Manual translation' },
  homebrew: { practiceJson: SITE_URL + '/examples/archivist.json', customRole: 'my_archivist', jinxWith: 'chef' },
  'print-pdf': {
    formats: ['PDF via browser print dialog', 'PNG per page', 'ZIP of PNGs'],
    page: 'A4 portrait', imagePixels: [2480, 3508], scalePercent: { min: 25, default: 54, max: 85 },
  },
  cloud: { signInRequired: true, uploadsScript: true, sharedLink: 'Anyone with the link can preview and download' },
  assistant: { providerKeyRequired: true, providerMayCharge: true, data: 'Messages and attachments go to the selected provider' },
};

function catalog(guides) {
  const topics = {};
  for (const page of guides) {
    const key = page.slug || 'index';
    topics[key] ??= {};
    topics[key][LANG_TO_BCP47[page.lang]] = {
      title: page.title, summary: page.description,
      url: SITE_URL + page.path, markdown: SITE_URL + page.markdownPath,
    };
  }
  return {
    name: 'BOTC Script Tool', alternateName: [META.cn.appTitle, META.en.appTitle],
    author: 'Onion', affiliation: 'Independent community project',
    url: SITE_URL + '/', source: 'https://github.com/LiWeny16/botc-script-tool',
    editor: { javascriptRequired: true, freeWithoutAccount: ['edit', 'preview', 'export', 'print'] },
    documentation: { javascriptRequired: false, index: SITE_URL + '/llms.txt', full: SITE_URL + '/llms-full.txt' },
    example: {
      title: 'Ravenswood', purpose: 'Seven-character layout exercise', exportLanguage: 'en',
      input: SITE_URL + '/examples/ravenswood.json', playerSheet: SITE_URL + '/examples/ravenswood.png',
      pdf: SITE_URL + '/examples/ravenswood.pdf', pdfPages: ['players', 'Storyteller'], scalePercent: 75,
      localizedPdfs: { 'zh-CN': SITE_URL + '/examples/ravenswood-zh-cn.pdf', es: SITE_URL + '/examples/ravenswood-es.pdf' },
      preview: SITE_URL + '/?lang=en#/repo/preview?json=%2Fexamples%2Fravenswood.json',
    },
    features, topics,
  };
}

function manualText(guides, full) {
  const body = full
    ? guides.map(g => g.markdown.trim().replace(/^#/gm, '##')).join('\n\n')
    : guides.map(g => `- [${g.title}](${SITE_URL}${g.path}) ([Markdown](${SITE_URL}${g.markdownPath}))`).join('\n');
  const faq = full ? `\n## Frequently asked questions\n\n${META.en.faq.map(item => `### ${item.question}\n\n${item.answer}`).join('\n\n')}\n` : '';
  return `# BOTC Script Tool

> BOTC Script Tool by Onion is an independent Blood on the Clocktower script maker. It imports JSON, edits homebrew icons and jinxes, and prints player handouts separately from the Storyteller night sheet.

## Worked examples

- [JSON to A4 PDF](${SITE_URL}/docs/quick-start/) — [Seven-character JSON](${SITE_URL}/examples/ravenswood.json) and [two-page PDF](${SITE_URL}/examples/ravenswood.pdf). For this example, page 1 goes to players and page 2 to the Storyteller.
- [Homebrew script](${SITE_URL}/docs/homebrew/) — [Archivist practice file](${SITE_URL}/examples/archivist.json) with a custom Chef jinx and a first-night reminder. The Archivist is a fictional exercise character.
- [英文血染钟楼剧本转中文](${SITE_URL}/docs/zh-cn/translate-script/) — 按官方 ID 切换角色语言，自制角色文字需手动翻译。
- [Which BOTC script maker should I use?](${SITE_URL}/docs/choose-a-tool/) — move a character list from the official tool to Onion's editor with JSON.

## Editor and reference

- [Open the editor](${SITE_URL}/)
- [Translate a BOTC script and compare English, Chinese and Spanish A4 sheets](${SITE_URL}/docs/translate-script/)
- [Edit homebrew icons, jinxes and first-night order](${SITE_URL}/docs/homebrew/)
- [${META.cn.appTitle} · 血染钟楼中文使用说明](${LANGUAGE_URLS.cn})
- [Guía en español](${LANGUAGE_URLS.es})
- [Script directory](${SITE_URL}/scripts/) · [Script metadata and source JSON paths](${SITE_URL}/scripts/json/manifest.json)
- [Source code](https://github.com/LiWeny16/botc-script-tool)
- [Feature limits, formats, examples and localized documentation URLs](${SITE_URL}/features.json)
- ${full ? `[Short index](${SITE_URL}/llms.txt)` : `[Full documentation in English, Chinese and Spanish](${SITE_URL}/llms-full.txt)`}

## Features

${META.en.featureList.map(item => `- ${item}`).join('\n')}

The browser editor requires JavaScript. Editing and export are free without an account. Cloud saves and creating share links require sign-in. The optional AI Storyteller uses a provider key and may incur charges.
${faq}
## Documentation

${body}
`;
}

export function manualResources(guides, directory = '') {
  const pages = [...guides].sort((a, b) => Number(b.lang === 'en') - Number(a.lang === 'en'));
  const files = new Map(pages.map(page => [page.markdownPath, page.markdown]));
  files.set('/features.json', JSON.stringify(catalog(pages), null, 2) + '\n');
  files.set('/llms.txt', manualText(pages, false) + directory);
  files.set('/llms-full.txt', manualText(pages, true) + directory);
  return files;
}
