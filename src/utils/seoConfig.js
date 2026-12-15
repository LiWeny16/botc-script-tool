/** Shared, factual metadata for the application and its static landing pages. */
export const SITE_URL = 'https://botc.letshare.fun';
export const DEFAULT_LANGUAGE = 'en';
export const LANGUAGES = ['cn', 'en', 'es'];
export const LANG_TO_BCP47 = { cn: 'zh-CN', en: 'en', es: 'es' };
export const LANGUAGE_URLS = {
  cn: `${SITE_URL}/zh-cn/`,
  en: `${SITE_URL}/`,
  es: `${SITE_URL}/es/`,
};

export const OG_IMAGE = `${SITE_URL}/imgs/images/screenshots/promo-gpt.png`;
export const OG_IMAGE_WIDTH = 1731;
export const OG_IMAGE_HEIGHT = 909;

export const META = {
  cn: {
    title: '聪花血染剧本工具 | 血染钟楼制板、汉化与 A4 打印',
    description: '聪花血染剧本工具（BOTC Script Tool）是大聪花（Onion）开发的血染钟楼社区编辑器。导入 JSON，切换官方角色语言，换图标、写相克、排夜序，分开打印玩家页和说书人表。编辑和打印免费，无需登录。',
    keywords: '血染钟楼,剧本工具,板子生成器,剧本美化,自定义相克',
    appTitle: '聪花血染剧本工具',
    ogImageAlt: '聪花血染剧本工具的血染钟楼剧本编辑与预览界面',
    featureList: [
      '导入兼容的剧本 JSON，或从剧本目录中选择剧本',
      '按官方角色 ID 切换名称和能力的语言，自制文字可手动编辑',
      '上传自制图标，编写相克，分别设置首夜和其他夜晚的行动顺序',
      '分别打印玩家剧本和说书人夜序表',
      '换背景和字体，调整卡片间距，预览单页或双页排版',
      '导出 2480 × 3508 像素的单页 PNG，或通过浏览器打印并保存 A4 PDF',
    ],
    faq: [
      { question: '这个剧本工具免费吗？', answer: '核心剧本编辑、预览和导出功能免费，使用时无需注册；部分云端功能需要登录。' },
      { question: '如何导入血染钟楼剧本？', answer: '可以粘贴或上传兼容的剧本 JSON，也可以从剧本目录选择剧本进行预览。' },
      { question: '如何保存或打印剧本？', answer: '可以导出剧本图片或 JSON；选择打印后，可在浏览器的打印对话框中选择打印机或另存为 PDF。' },
      { question: '聪花和官方剧本工具有什么关系？', answer: '聪花是独立的社区工具。可以把官方工具导出的 JSON 带到这里继续编辑，换背景、改字体，再打印成彩色板子。' },
      { question: '能在同一个编辑器里换图标、写相克和调首夜顺序吗？', answer: '可以。在角色编辑窗口上传图标、设置首夜顺序。把两个角色都放进剧本，再从「添加特殊规则」中选择「添加自定义相克关系」。' },
      { question: '英文血染钟楼板子怎么转成中文？', answer: '先备份原稿，导入 JSON 后切换到简体中文。核对按 ID 匹配的官方角色，再导出完整 JSON。未识别的自制角色保留原文，需要手动翻译。' },
      { question: '怎么只打印玩家页？', answer: '在 A4 预览里确认每一页的内容。导出 PDF 时，在浏览器打印窗口只选玩家页的页码。说书人的夜序表另印一份。' },
    ],
    howToSteps: [
      { name: '导入剧本', text: '粘贴或上传剧本 JSON，或从剧本目录选择。' },
      { name: '编辑内容', text: '调整角色、特殊规则、相克关系和夜间顺序。' },
      { name: '调整排版', text: '选择页面布局、背景和字体，并预览效果。' },
      { name: '导出或打印', text: '导出图片或 JSON，或使用浏览器打印并保存为 PDF。' },
    ],
    ogLocale: 'zh_CN',
    ogAlternate: ['en_US', 'es_ES'],
  },
  en: {
    title: 'BOTC Script Tool by Onion | Blood on the Clocktower Homebrew & A4 PDF',
    description: 'Import Blood on the Clocktower JSON, switch languages, edit homebrew icons and jinxes, and print separate A4 player and Storyteller sheets with BOTC Script Tool by Onion.',
    keywords: 'Blood on the Clocktower, BOTC script tool, script generator, jinx editor',
    appTitle: 'BOTC Script Tool by Onion',
    ogImageAlt: 'Blood on the Clocktower script editing and preview interface',
    featureList: [
      'Import compatible script JSON or choose a script from the directory',
      'Load translated names and abilities by official character ID and edit custom text manually',
      'Upload homebrew icons, write jinxes and set first-night and other-night order',
      'Print player handouts separately from the Storyteller night sheet',
      'Adjust one- or two-page layouts, backgrounds, fonts and images',
      'Export images and JSON, or use the browser to print and save a PDF',
    ],
    faq: [
      { question: 'Is the script tool free?', answer: 'The core editor, preview and export features are free and do not require an account. Some optional cloud features require sign-in.' },
      { question: 'How do I import a Blood on the Clocktower script?', answer: 'Paste or upload compatible script JSON, or choose a script from the directory to preview it.' },
      { question: 'How do I save or print a script?', answer: 'Export an image or JSON, or use the browser print dialog to select a printer or save as PDF.' },
      { question: 'Can I customize characters and jinxes?', answer: 'Yes. You can edit characters and jinxes, reorder night actions, and adjust the page layout.' },
      { question: 'Does switching languages translate homebrew characters?', answer: 'Recognized official IDs load localized character data. Unrecognized homebrew entries keep their original text. Edit those entries before exporting Full JSON.' },
    ],
    howToSteps: [
      { name: 'Import a script', text: 'Paste or upload script JSON, or choose a script from the directory.' },
      { name: 'Edit the content', text: 'Adjust characters, special rules, jinxes and night order.' },
      { name: 'Arrange the layout', text: 'Choose a page layout, background and fonts, then preview the result.' },
      { name: 'Export or print', text: 'Export an image or JSON, or use the browser print dialog to save a PDF.' },
    ],
    ogLocale: 'en_US',
    ogAlternate: ['zh_CN', 'es_ES'],
  },
  es: {
    title: 'Herramienta de guiones Blood on the Clocktower — Crear y editar',
    description: 'BOTC Script Tool es un editor de la comunidad de Blood on the Clocktower creado por Onion. Importa JSON, edita interacciones e imprime en A4 sin registrarte.',
    keywords: 'Blood on the Clocktower, herramienta BOTC, guiones, generador de guiones',
    appTitle: 'Herramienta de guiones Blood on the Clocktower',
    ogImageAlt: 'Interfaz de edición y vista previa de guiones Blood on the Clocktower',
    featureList: [
      'Importa JSON compatible o elige un guion del directorio',
      'Cambia el idioma de los personajes oficiales por ID y edita a mano los textos propios',
      'Sube iconos, edita interacciones y ajusta el orden de la primera noche y las siguientes',
      'Imprime por separado las hojas de los jugadores y la del narrador',
      'Ajusta el diseño de una o dos páginas, fondos, fuentes e imágenes',
      'Exporta imágenes y JSON, o imprime y guarda un PDF desde el navegador',
    ],
    faq: [
      { question: '¿La herramienta es gratuita?', answer: 'La edición, vista previa y exportación básicas son gratuitas y no requieren cuenta. Algunas funciones opcionales en la nube requieren iniciar sesión.' },
      { question: '¿Cómo importo un guion de Blood on the Clocktower?', answer: 'Pega o sube un JSON compatible, o elige un guion del directorio para verlo.' },
      { question: '¿Cómo guardo o imprimo un guion?', answer: 'Exporta una imagen o un JSON, o usa el diálogo de impresión del navegador para imprimir o guardar como PDF.' },
      { question: '¿Puedo personalizar personajes y jinxes?', answer: 'Sí. Puedes editar personajes y jinxes, ordenar las acciones nocturnas y ajustar el diseño.' },
    ],
    howToSteps: [
      { name: 'Importa un guion', text: 'Pega o sube un JSON, o elige un guion del directorio.' },
      { name: 'Edita el contenido', text: 'Ajusta personajes, reglas especiales, jinxes y orden nocturno.' },
      { name: 'Organiza el diseño', text: 'Elige el diseño, el fondo y las fuentes, y revisa la vista previa.' },
      { name: 'Exporta o imprime', text: 'Exporta una imagen o un JSON, o guarda un PDF desde el diálogo de impresión.' },
    ],
    ogLocale: 'es_ES',
    ogAlternate: ['zh_CN', 'en_US'],
  },
};

function buildStructuredData(lang) {
  const m = META[lang];
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${SITE_URL}/#webapp`,
        name: 'BOTC Script Tool',
        alternateName: [META.cn.appTitle, META.en.appTitle],
        author: { '@type': 'Person', name: 'Onion', alternateName: '大聪花' },
        sameAs: 'https://github.com/LiWeny16/botc-script-tool',
        subjectOf: { '@type': 'CollectionPage', url: `${SITE_URL}/docs/${lang === 'en' ? '' : lang === 'cn' ? 'zh-cn/' : 'es/'}` },
        description: m.description,
        url: `${SITE_URL}/`,
        applicationCategory: 'DesignApplication',
        browserRequirements: 'JavaScript',
        operatingSystem: 'Web',
        inLanguage: LANG_TO_BCP47[lang],
        availableLanguage: LANGUAGES.map((item) => LANG_TO_BCP47[item]),
        image: OG_IMAGE,
        featureList: m.featureList,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      },
      { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: 'BOTC Script Tool',
        alternateName: [META.cn.appTitle, META.en.appTitle], url: `${SITE_URL}/` },
    ],
  };
}

export const STRUCTURED_DATA = Object.fromEntries(LANGUAGES.map((lang) => [lang, buildStructuredData(lang)]));

// Only real, indexable paths belong here. Script detail pages are added separately.
export const PAGES = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/zh-cn/', priority: '0.9', changefreq: 'monthly' },
  { path: '/es/', priority: '0.8', changefreq: 'monthly' },
  { path: '/scripts/', priority: '0.8', changefreq: 'weekly' },
];
