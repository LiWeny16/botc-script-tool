import { readFileSync } from 'node:fs';
import MarkdownIt from 'markdown-it';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, BookMarked, ChevronDown, ChevronRight,
  CircleHelp, Clipboard, Cloud, FileDown, FileJson, Globe, House, LibraryBig, List,
  Menu, MessagesSquare, Moon, Palette, PanelsTopLeft, Printer, Search, Unplug, Users, X,
  Scale, Files, PencilRuler,
} from 'lucide-react';
import { LANGUAGES, LANG_TO_BCP47, SITE_URL, META } from '../../src/utils/seoConfig.js';
import { staticPage, escapeHtml as esc } from '../site-page.mjs';

const md = new MarkdownIt({ html: false });
const sample = readFileSync(new URL('../../public/examples/ravenswood.json', import.meta.url), 'utf8').trim().replaceAll('\r\n', '\n');
const linkRenderer = md.renderer.rules.link_open;
md.renderer.rules.link_open = (tokens, i, options, env, renderer) => {
  const token = tokens[i];
  if (/^\/examples\/(?:ravenswood\.(json|png|pdf)|ravenswood-(zh-cn|es)\.pdf|archivist\.json)$/.test(token.attrGet('href'))) token.attrSet('download', '');
  return linkRenderer ? linkRenderer(tokens, i, options, env, renderer) : renderer.renderToken(tokens, i, options);
};
// Reserve the screenshot's space before it loads so deep links stay on the selected section.
const imageRenderer = md.renderer.rules.image;
md.renderer.rules.image = (tokens, i, ...args) => {
  const token = tokens[i];
  const src = token.attrGet('src');
  if (!/^\/manual\/[a-z-]+\.png$/.test(src)) throw Error(`Unexpected guide image: ${src}`);
  const png = readFileSync(new URL('../../public' + src, import.meta.url));
  token.attrSet('width', String(png.readUInt32BE(16)));
  token.attrSet('height', String(png.readUInt32BE(20)));
  return imageRenderer(tokens, i, ...args);
};
const groups = [
  { 'quick-start': BookMarked, 'import-json': FileJson, repository: LibraryBig },
  { characters: Users, 'custom-jinx': Unplug, 'night-order': Moon },
  { layout: PanelsTopLeft, themes: Palette, 'export-json': FileDown, 'print-pdf': Printer },
  { cloud: Cloud, assistant: MessagesSquare, faq: CircleHelp },
  { 'choose-a-tool': Scale, examples: Files, homebrew: PencilRuler, 'translate-script': Globe },
];
const copy = {
  cn: {
    name: '简体中文', root: '/docs/zh-cn/', docs: '使用文档', product: META.cn.appTitle,
    intro: '跟着大聪花（Onion）的示例制作血染钟楼剧本。把英文 JSON 转成中文，给自制角色换图标、写相克，再分别打印玩家页和说书人夜序表。',
    groups: ['快速上手', '角色与规则', '排版与导出', '协作与帮助', '选工具与实战'],
    sample: '查看打印样张', resources: '文档与数据', full: '完整文档', features: '功能清单',
    home: '文档首页', start: '制作第一份剧本', editor: '打开编辑器', repo: '剧本仓库',
    search: '搜索文档', empty: '未找到相关章节，请尝试其他关键词。', contents: '本页目录',
    back: '上一篇', next: '下一篇', language: '切换语言', close: '关闭', copy: '复制示例', copied: '已复制', failed: '请选择并复制',
  },
  en: {
    name: 'English', root: '/docs/', docs: 'Docs', product: META.en.appTitle,
    intro: 'BOTC Script Tool is a community editor by Onion. Import JSON, edit homebrew jinxes and night order, then print separate player and Storyteller sheets. Editing and export are free without an account.',
    groups: ['Getting started', 'Characters & rules', 'Design & export', 'Sharing & help', 'Choosing a tool & worked examples'],
    sample: 'See a print sample', resources: 'Docs & data', full: 'Full text', features: 'Features',
    home: 'Overview', start: 'Make your first script', editor: 'Open editor', repo: 'Script repository',
    search: 'Search docs', empty: 'No matching sections. Try a different keyword.', contents: 'On this page',
    back: 'Previous', next: 'Next', language: 'Language', close: 'Close', copy: 'Copy example', copied: 'Copied', failed: 'Select and copy',
  },
  es: {
    name: 'Español', root: '/docs/es/', docs: 'Guías', product: 'Guiones de Blood on the Clocktower',
    intro: 'BOTC Script Tool es un editor de la comunidad creado por Onion. Importa JSON, edita interacciones y orden nocturno e imprime hojas para jugadores y narrador. Editar y exportar es gratis y no requiere cuenta.',
    groups: ['Primeros pasos', 'Personajes y reglas', 'Diseño y exportación', 'Colaboración y ayuda', 'Elección de herramienta y ejemplos'],
    sample: 'Ver muestra', resources: 'Guías y datos', full: 'Texto completo', features: 'Funciones',
    home: 'Inicio', start: 'Crea tu primer guion', editor: 'Abrir editor', repo: 'Repositorio',
    search: 'Buscar en las guías', empty: 'No hay resultados. Prueba con otra palabra.', contents: 'En esta página',
    back: 'Anterior', next: 'Siguiente', language: 'Idioma', close: 'Cerrar', copy: 'Copiar ejemplo', copied: 'Copiado', failed: 'Selecciona y copia',
  },
};

const icon = (component, size = 18) => renderToStaticMarkup(createElement(component, { size, strokeWidth: 1.75, 'aria-hidden': true }));
const route = (lang, slug) => slug === 'examples' ? copy[lang].root.replace('/docs/', '/examples/') : copy[lang].root + (slug ? slug + '/' : '');
const markdownPath = (lang, slug) => copy[lang].root + (slug || 'index') + '.md';

function readChapters(lang) {
  const source = readFileSync(new URL(`./${lang}.md`, import.meta.url), 'utf8')
    .replaceAll('\r\n', '\n').replaceAll('{{ravenswood}}', sample);
  const chapters = source.trim().split(/^# /m).slice(1).map(part => {
    const [intro, ...blocks] = part.trim().split(/^## /m);
    const [slug, title] = intro.split('\n')[0].split(' | ');
    const description = intro.slice(intro.indexOf('\n')).trim();
    const group = groups.findIndex(items => Object.hasOwn(items, slug));
    if (group < 0 || !title || !description || !blocks.length) throw Error(`Invalid ${lang} chapter: ${intro}`);
    const sections = blocks.map((block, i) => {
      const [heading, ...lines] = block.split('\n');
      const text = lines.join('\n').trim();
      return { heading, id: 'section-' + (i + 1), text };
    });
    return { slug, title, description, group, sections, path: route(lang, slug), symbol: icon(groups[group][slug]) };
  });
  if (chapters.map(c => c.slug).join() !== groups.flatMap(Object.keys).join()) throw Error(`Missing or unordered chapter in ${lang}.md`);
  return chapters;
}

function renderGuide(c, page, chapters) {
  const index = chapters.indexOf(page);
  const adjacent = (p, prev) => `<a href="${p.path}">${prev ? icon(ArrowLeft) : ''}<span><small>${prev ? c.back : c.next}</small>${esc(p.title)}</span>${prev ? '' : icon(ArrowRight)}</a>`;
  const toc = page.sections.map(s => `<a href="#${s.id}">${esc(s.heading)}</a>`).join('');
  return `<div class="reading">
    <article>
      <nav class="crumb"><a href="${c.root}">${c.docs}</a>${icon(ChevronRight,14)}${c.groups[page.group]}</nav>
      <h1>${esc(page.title)}</h1><p class="lead">${esc(page.description)}</p>
      <details class="local"><summary>${icon(List,16)}${c.contents}${icon(ChevronDown,14)}</summary>${toc}</details>
      ${page.sections.map(s => `<section><h2 id="${s.id}"><a href="#${s.id}">${esc(s.heading)}</a></h2>${md.render(s.text)}</section>`).join('')}
      <nav class="adjacent">${adjacent(chapters[index - 1] || { path: c.root, title: c.home }, true)}
      ${chapters[index + 1] ? adjacent(chapters[index + 1], false) : ''}</nav>
    </article>
    <aside><strong>${icon(List,16)}${c.contents}</strong>${toc}</aside>
  </div>`;
}

function renderHome(c, chapters) {
  return `<section class="hero">
    <div><h1>${esc(c.product)}</h1><p>${esc(c.intro)}</p>
    <nav class="hero-links"><a class="primary" href="${chapters[0].path}">${c.start} ${icon(ArrowRight,17)}</a>
      <a href="${chapters.find(p => p.slug === 'examples').path}">${c.sample}</a></nav></div>
  </section>
  ${c.groups.map((label, i) => `<section class="topics"><h2>${esc(label)}</h2>
    <div class="tiles">${chapters.filter(p => p.group === i).map(p => `
      <a class="tile" href="${p.path}"><span class="symbol">${p.symbol}</span>
      <span><strong>${esc(p.title)}</strong><span>${esc(p.description)}</span></span>${icon(ChevronRight,16)}</a>`).join('')}
    </div></section>`).join('')}`;
}

function renderMarkdown(c, page, chapters, canonical) {
  // Standalone chapters can be read from a file, from the full manual or from an agent client.
  const body = page.slug
    ? page.sections.map(s => `## ${s.heading}\n\n${s.text}`).join('\n\n')
    : chapters.map(p => `- [${p.title}](${p.path}) — ${p.description}`).join('\n');
  const absolute = body.replace(/\]\(([^\s)]+)\)/g, (_, href) => `](${new URL(href, canonical).href})`);
  return `# ${page.slug ? page.title : c.product}\n\n[BOTC Script Tool · ${c.docs}](${canonical})\n\n${page.description}\n\n${absolute}\n`;
}

function renderPage(lang, page, chapters, analytics) {
  const c = copy[lang];
  const code = LANG_TO_BCP47[lang];
  const canonical = SITE_URL + page.path;
  const markdown = markdownPath(lang, page.slug);
  const alternates = Object.fromEntries(LANGUAGES.map(l => [l, SITE_URL + route(l, page.slug)]));
  const title = [page.slug && page.title, c.product, c.docs].filter(Boolean).join(' · ');
  const link = p => `<a href="${p.path}"${p === page ? ' aria-current="page"' : ''}>${p.symbol}${esc(p.slug ? p.title : c.home)}</a>`;
  const index = chapters.flatMap(p => p.sections.map(s => ({
    title: p.title, heading: s.heading, href: p.path + '#' + s.id,
    text: (p.description + ' ' + s.text).replace(/\[!\[.*?\]\(.*?\)\]\(.*?\)|[*#`]/g, ''),
  })));
  const body = `<noscript><style>#find, #menu, dialog { display: none } .brand { margin-right: auto }</style></noscript>
  <header><div class="bar">
    <button id="menu" aria-label="${c.docs}" aria-controls="nav" aria-expanded="false">${icon(Menu,22)}</button>
    <a class="brand" href="${c.root}">${icon(BookOpen,25)}<span>${lang === 'cn' ? '聪花' : 'BOTC'}</span><b>${c.docs}</b></a>
    <button id="find" aria-label="${c.search}">${icon(Search)}<span>${c.search}</span><kbd>Ctrl K</kbd></button>
    <details class="languages"><summary aria-label="${c.language}">${icon(Globe)}<span>${c.name}</span>${icon(ChevronDown,14)}</summary>
      <div>${LANGUAGES.map(l => `<a href="${route(l, page.slug)}" lang="${LANG_TO_BCP47[l]}"${l === lang ? ' aria-current="page"' : ''}>${copy[l].name}</a>`).join('')}</div>
    </details><a class="primary editor" href="/?lang=${lang}">${c.editor} ${icon(ArrowUpRight,16)}</a>
  </div></header>
  <div class="frame"><nav id="nav" aria-label="${c.docs}">
    ${link(chapters.home)}
    ${c.groups.map((label, i) => `<h2>${esc(label)}</h2>${chapters.filter(p => p.group === i).map(link).join('')}`).join('')}
    <a class="repo" href="/?lang=${lang}#/repo">${icon(LibraryBig)}${c.repo} ${icon(ArrowUpRight,14)}</a>
  </nav>
  <main>${page.slug ? renderGuide(c, page, chapters) : renderHome(c, chapters)}
    <nav class="resources" aria-label="${c.resources}">
      <a rel="alternate" type="text/markdown" href="${markdown}">Markdown</a>
      <a href="/features.json">${c.features} (JSON)</a>
      <a href="/llms-full.txt">${c.full} (TXT)</a>
      <a href="https://github.com/LiWeny16/botc-script-tool">GitHub</a>
    </nav>
  </main></div>
  <dialog aria-label="${c.search}"><div class="field">${icon(Search,22)}<input autofocus type="search" autocomplete="off" placeholder="${c.search}" aria-label="${c.search}"><button aria-label="${c.close}">${icon(X,20)}</button></div>
    <div id="results" aria-live="polite" data-empty="${c.empty}"></div>
  </dialog>
  <template id="copy"><button data-done="${c.copied}" data-failed="${c.failed}">${icon(Clipboard,14)}${c.copy}</button></template>
  <script type="application/json" id="index">${JSON.stringify(index).replaceAll('<', '\\u003c')}</script>
  <script defer src="/manual/site.js"></script>`;
  const jsonLd = {
    '@context': 'https://schema.org', '@type': page.slug ? 'TechArticle' : 'CollectionPage',
    name: page.slug ? page.title : title, description: page.description, url: canonical, inLanguage: code,
    about: { '@type': 'WebApplication', '@id': SITE_URL + '/#webapp', name: 'BOTC Script Tool',
      alternateName: [META.cn.appTitle, META.en.appTitle], author: { '@type': 'Person', name: 'Onion', alternateName: '大聪花' }, url: SITE_URL + '/' },
    encoding: { '@type': 'MediaObject', encodingFormat: 'text/markdown', contentUrl: SITE_URL + markdown },
    isAccessibleForFree: true,
    ...(page.slug === 'examples' && { image: SITE_URL + '/manual/ravenswood.png' }),
    ...(page.slug === 'translate-script' && { image: SITE_URL + '/manual/ravenswood-' + (lang === 'es' ? 'es' : 'zh-cn') + '.png' }),
    ...(page.slug ? { headline: page.title, isPartOf: { '@type': 'CollectionPage', url: SITE_URL + c.root } }
      : { hasPart: chapters.map(p => ({ '@type': 'TechArticle', name: p.title, url: SITE_URL + p.path })) }),
  };
  return {
    lang, slug: page.slug, path: page.path, title: page.title, description: page.description, alternates,
    markdownPath: markdown, markdown: renderMarkdown(c, page, chapters, canonical),
    html: staticPage({ lang: code, title, description: page.description, canonical, alternates, body, jsonLd, analytics,
      style: `<link rel="stylesheet" href="/manual/site.css" />
  <link rel="alternate" type="text/markdown" href="${SITE_URL}${markdown}" />` }),
  };
}

export function manualPages(analytics = true) {
  return LANGUAGES.flatMap(lang => {
    const c = copy[lang];
    const chapters = readChapters(lang);
    chapters.home = { slug: '', title: c.docs, description: c.intro, path: c.root, symbol: icon(House) };
    return [chapters.home, ...chapters].map(page => renderPage(lang, page, chapters, analytics));
  });
}
