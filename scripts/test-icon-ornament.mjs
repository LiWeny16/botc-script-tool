// Run with a local Vite server. The browser context and all data are isolated.
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { chromium } from 'playwright';

const base = new URL(process.env.BASE_URL || 'http://localhost:5173/');
const pixel = sharp({ create: { width: 1, height: 1, channels: 3, background: '#a04030' } });
const images = {};
for (const [mime, format] of [['png', 'png'], ['jpeg', 'jpeg'], ['webp', 'webp']]) {
  const bytes = await pixel.clone().toFormat(format).toBuffer();
  images[mime] = `data:image/${mime};base64,${bytes.toString('base64')}`;
}
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  await context.route('**/*', route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
  await context.route('**/__icon_ornament_test__', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Isolated test</title>' }));
  const page = await context.newPage();
  await page.goto(new URL('/__icon_ornament_test__', base).href);
  const result = await page.evaluate(async ({ images }) => {
    const { normalizeIconOrnament, MAX_ICON_ORNAMENT_BYTES } = await import('/src/utils/iconOrnament.ts');
    const { generateScript } = await import('/src/utils/scriptGenerator.ts');
    const { scriptStore } = await import('/src/stores/ScriptStore.ts');
    const { configStore } = await import('/src/stores/ConfigStore.ts');
    const check = (condition, message) => { if (!condition) throw new Error(message); };
    for (const option of ['none', 'odyssey', 'laurel', 'celestial', 'rose', 'cloud']) {
      check(normalizeIconOrnament(option) === option, `built-in ${option}`);
    }
    for (const image of Object.values(images)) check(normalizeIconOrnament(image) === image, 'valid raster image');
    for (const bad of ['auto', 'https://example.invalid/image.png', 'data:image/svg+xml;base64,PHN2Zy8+', 'data:image/png;base64,YWJjZA==', 'data:image/png;base64,***']) {
      check(normalizeIconOrnament(bad) === undefined, 'invalid input rejected');
    }
    const atLimit = `data:image/png;base64,${btoa('\x89PNG\r\n\x1a\n' + 'x'.repeat(MAX_ICON_ORNAMENT_BYTES - 8))}`;
    check(normalizeIconOrnament(atLimit) === atLimit, 'size limit accepted');
    const oversized = `data:image/png;base64,${btoa('\x89PNG\r\n\x1a\n' + 'x'.repeat(MAX_ICON_ORNAMENT_BYTES))}`;
    check(normalizeIconOrnament(oversized) === undefined, 'oversize rejected');

    const input = [
      { id: '_meta', name: 'Isolated ornament fixture', author: 'Test' },
      'empath',
      { id: 'handmade_fixture', name: 'Handmade', team: 'townsfolk', ability: 'Test', image: '' },
      { name: 'No ID', team: 'outsider', ability: 'First', image: '' },
      { name: 'No ID', team: 'outsider', ability: 'Second', image: '' },
    ];
    const raw = JSON.stringify(input);
    configStore.setOfficialIdParseMode(false);
    scriptStore.updateScript({ originalJson: raw, script: generateScript(raw, 'en') });
    scriptStore.updateCharacter('empath', { iconOrnament: 'rose' });
    let saved = JSON.parse(scriptStore.originalJson);
    check(saved.includes('empath'), 'official entry remains a bare ID');
    check(saved[0].icon_ornaments.empath === 'rose', 'official ornament stored in metadata');
    check(scriptStore.script.all.find(c => c.id === 'empath').iconOrnament === 'rose', 'all characters update');
    check(scriptStore.script.characters.townsfolk.find(c => c.id === 'empath').iconOrnament === 'rose', 'team characters update');
    check(JSON.parse(scriptStore.normalizedJson)[0].icon_ornaments.empath === 'rose', 'normalized export updates immediately');
    scriptStore.updateCharacter('empath', { iconOrnament: 'https://example.invalid/image.png' });
    check(scriptStore.script.all.find(c => c.id === 'empath').iconOrnament === 'rose', 'invalid update preserves existing choice');

    scriptStore.updateCharacter('handmade_fixture', { iconOrnament: images.png });
    saved = JSON.parse(scriptStore.originalJson);
    check(saved[0].icon_ornaments.handmade_fixture === images.png, 'custom image persists');
    for (const lang of ['en', 'cn']) {
      const regenerated = generateScript(scriptStore.originalJson, lang);
      check(regenerated.all.find(c => c.id === 'empath').iconOrnament === 'rose', 'language change keeps official ornament');
      check(regenerated.all.find(c => c.id === 'handmade_fixture').iconOrnament === images.png, 'language change keeps custom image');
    }
    configStore.setOfficialIdParseMode(true);
    check(generateScript(scriptStore.originalJson, 'en').all.find(c => c.id === 'empath').iconOrnament === 'rose', 'official-ID parsing keeps ornament');
    scriptStore.updateCharacter('empath', { iconOrnament: 'odyssey' });
    check(JSON.parse(scriptStore.originalJson).includes('empath'), 'official-ID mode keeps the bare ID');
    check(generateScript(scriptStore.originalJson, 'en').all.find(c => c.id === 'empath').iconOrnament === 'odyssey', 'official-ID mode persists edits');
    configStore.setOfficialIdParseMode(false);

    const idless = scriptStore.script.characters.outsider.filter(c => !c.id && c.name === 'No ID');
    scriptStore.updateCharacter(undefined, { iconOrnament: 'cloud' }, idless[1]);
    const idlessSaved = JSON.parse(scriptStore.originalJson).filter(c => c && c.name === 'No ID');
    check(idlessSaved[0].iconOrnament === undefined && idlessSaved[1].iconOrnament === 'cloud', 'idless entries remain independent');
    const idlessLive = scriptStore.script.characters.outsider.filter(c => !c.id && c.name === 'No ID');
    check(idlessLive[0].iconOrnament === undefined && idlessLive[1].iconOrnament === 'cloud', 'idless live cards remain independent');

    scriptStore.updateCharacter('empath', { iconOrnament: undefined });
    saved = JSON.parse(scriptStore.originalJson);
    check(!saved[0].icon_ornaments?.empath && saved.includes('empath'), 'automatic clears the override');
    scriptStore.updateCharacter('handmade_fixture', { id: 'handmade_renamed' });
    saved = JSON.parse(scriptStore.originalJson);
    check(!saved[0].icon_ornaments?.handmade_fixture && saved[0].icon_ornaments?.handmade_renamed === images.png, 'renaming moves the metadata key');
    scriptStore.removeCharacter(scriptStore.script.all.find(c => c.id === 'handmade_renamed'));
    saved = JSON.parse(scriptStore.originalJson);
    check(!saved[0].icon_ornaments?.handmade_renamed, 'removal clears the metadata key');

    const direct = JSON.stringify([{ id: '_meta', name: 'Direct import' }, { id: 'empath', iconOrnament: 'laurel' }]);
    check(generateScript(direct, 'en').all.find(c => c.id === 'empath').iconOrnament === 'laurel', 'direct character import');
    const unsafe = JSON.stringify([{ id: '_meta', icon_ornaments: { empath: 'https://example.invalid/icon.png' } }, { id: 'empath', iconOrnament: 'data:image/svg+xml;base64,PHN2Zy8+' }]);
    check(generateScript(unsafe, 'en').all.find(c => c.id === 'empath').iconOrnament === undefined, 'unsafe imported URLs are ignored');
    return 'Validation, official/custom/idless round trips, locale/mode changes, reset, rename and removal passed';
  }, { images });
  assert.ok(result);
  console.log(result);
} finally {
  await browser.close();
}
