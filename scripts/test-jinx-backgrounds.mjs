import assert from 'node:assert/strict';
import { chromium } from 'playwright';

// A fresh context, synthetic script and local-only requests keep this independent
// of the user's browser data and any remote services.
const base = new URL(process.env.BASE_URL || 'http://localhost:5173/');
const browser = await chromium.launch();
const context = await browser.newContext({ serviceWorkers: 'block' });
await context.route('**/*', route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
const page = await context.newPage();

try {
  await page.goto(new URL('export-render.html', base).href, { waitUntil: 'domcontentloaded' });
  await page.evaluate(async () => {
    const { scriptStore } = await import('/src/stores/ScriptStore.ts');
    const { generateScript } = await import('/src/utils/scriptGenerator.ts');
    const entries = [{ id: '_meta', name: 'Color fixture', author: 'Fixture' }, 'al-hadikhia', 'mastermind',
      { id: 'custom_a', name: 'Custom A', ability: 'A', team: 'townsfolk', image: '' },
      { id: 'custom_b', name: 'Custom B', ability: 'B', team: 'outsider', image: '', jinxes: [{ id: 'custom_a', reason: 'Custom rule', display: false }] }];
    const json = JSON.stringify(entries);
    scriptStore.updateScript({ originalJson: json, script: generateScript(json, 'en') });
    window.jinxTest = { scriptStore, generateScript };
  });

  const initial = await page.evaluate(() => {
    const { scriptStore } = window.jinxTest, script = scriptStore.script;
    const first = script.all.find(c => c.id === 'al-hadikhia'), second = script.all.find(c => c.id === 'mastermind');
    const a = script.all.find(c => c.id === 'custom_a'), b = script.all.find(c => c.id === 'custom_b');
    const official = { ...script.jinx[first.name][second.name] }, custom = { ...script.jinx[a.name][b.name] };
    scriptStore.setJinxBackgrounds(first, [{ target: second, color: '#a1b2c3' }]);
    scriptStore.setJinxBackgrounds(b, [{ target: a, color: '#FFCC00' }]);
    return { official, custom, forward: scriptStore.script.jinx[first.name][second.name], reverse: scriptStore.script.jinx[second.name][first.name],
      customForward: scriptStore.script.jinx[a.name][b.name], customReverse: scriptStore.script.jinx[b.name][a.name],
      original: JSON.parse(scriptStore.originalJson), normalized: JSON.parse(scriptStore.normalizedJson) };
  });
  assert.equal(initial.official.isOfficial, true);
  assert.equal(initial.forward.reason, initial.official.reason);
  assert.equal(initial.forward.isOfficial, true);
  assert.equal(initial.forward.backgroundColor, '#A1B2C3');
  assert.equal(initial.reverse.backgroundColor, '#A1B2C3');
  assert.equal(initial.custom.display, false);
  assert.equal(initial.customForward.display, false);
  assert.equal(initial.customForward.backgroundColor, '#FFCC00');
  assert.equal(initial.customReverse.backgroundColor, '#FFCC00');
  assert.deepEqual(initial.original[0].jinx_backgrounds, initial.normalized[0].jinx_backgrounds);
  assert.equal(initial.original.filter(item => item && item.team === 'a jinxed').length, 0, 'color never creates a custom rule');
  assert.ok(!initial.original.some(item => item && item.id === 'al-hadikhia' && item.jinxes), 'color never adds inline rules to an official character');

  const roundTrips = await page.evaluate(() => {
    const { scriptStore, generateScript } = window.jinxTest;
    return [scriptStore.originalJson, scriptStore.normalizedJson].map(json => {
      const script = generateScript(json, 'en');
      const get = id => script.all.find(c => c.id === id);
      return { official: script.jinx[get('al-hadikhia').name][get('mastermind').name],
        custom: script.jinx[get('custom_a').name][get('custom_b').name] };
    });
  });
  for (const result of roundTrips) {
    assert.equal(result.official.isOfficial, true);
    assert.equal(result.official.reason, initial.official.reason);
    assert.equal(result.official.backgroundColor, '#A1B2C3');
    assert.equal(result.custom.reason, 'Custom rule');
    assert.equal(result.custom.display, false);
    assert.equal(result.custom.backgroundColor, '#FFCC00');
  }
  const officialIdOnly = await page.evaluate(() => {
    const { scriptStore, generateScript } = window.jinxTest;
    const meta = JSON.parse(scriptStore.normalizedJson)[0];
    const script = generateScript(JSON.stringify([meta, 'alhadikhia', 'mastermind']), 'en');
    const first = script.all.find(c => c.id === 'alhadikhia'), second = script.all.find(c => c.id === 'mastermind');
    return script.jinx[first.name][second.name];
  });
  assert.equal(officialIdOnly.isOfficial, true);
  assert.equal(officialIdOnly.backgroundColor, '#A1B2C3', 'official ID aliases retain colors on reimport');

  const sanitized = await page.evaluate(() => {
    const { scriptStore, generateScript } = window.jinxTest;
    const first = scriptStore.script.all.find(c => c.id === 'al-hadikhia'), second = scriptStore.script.all.find(c => c.id === 'mastermind');
    const before = scriptStore.originalJson;
    for (const color of ['#fff', '#123456; background:url(https://invalid.example)', 'red', '', '#12345678']) {
      scriptStore.setJinxBackgrounds(first, [{ target: second, color }]);
    }
    const json = JSON.parse(before);
    json[0].jinx_backgrounds = [
      { character1: 'al-hadikhia', character2: 'mastermind', color: '#112233' },
      { character1: 'mastermind', character2: 'alhadikhia', color: '#bad' },
      { character1: 'mastermind', character2: 'alhadikhia', color: 'url(javascript:alert(1))' },
      { character1: 'mastermind', character2: 'alhadikhia', color: '#456789' },
    ];
    const parsed = generateScript(JSON.stringify(json), 'en');
    return { unchanged: before === scriptStore.originalJson, value: parsed.jinx[first.name][second.name].backgroundColor,
      backgrounds: parsed.jinxBackgrounds };
  });
  assert.equal(sanitized.unchanged, true, 'invalid edits do not overwrite the previous color');
  assert.equal(sanitized.value, '#456789', 'valid alias pairs deduplicate, invalid CSS is ignored');
  assert.equal(sanitized.backgrounds.length, 1);

  const display = await page.evaluate(() => {
    const { scriptStore } = window.jinxTest;
    const first = scriptStore.script.all.find(c => c.id === 'al-hadikhia'), second = scriptStore.script.all.find(c => c.id === 'mastermind');
    scriptStore.updateOfficialJinx(first, second, { display: false });
    scriptStore.setJinxBackgrounds(second, [{ target: first, color: '#A1B2C3' }]);
    const hidden = { ...scriptStore.script.jinx[first.name][second.name] };
    scriptStore.updateOfficialJinx(first, second, { display: true });
    return { hidden, shown: { ...scriptStore.script.jinx[first.name][second.name] } };
  });
  assert.equal(display.hidden.display, false);
  assert.equal(display.hidden.isOfficial, true);
  assert.equal(display.hidden.backgroundColor, '#A1B2C3');
  assert.equal(display.shown.display, true);
  assert.equal(display.shown.backgroundColor, '#A1B2C3');

  const edited = await page.evaluate(() => {
    const { scriptStore, generateScript } = window.jinxTest;
    let a = scriptStore.script.all.find(c => c.id === 'custom_a'), b = scriptStore.script.all.find(c => c.id === 'custom_b');
    scriptStore.updateOfficialJinx(a, b, { reason: 'Edited custom rule', display: false });
    scriptStore.updateCharacter(a.id, { id: 'custom_a2', name: 'Renamed custom A', ability: 'Updated ability' }, a);
    const script = generateScript(scriptStore.originalJson, 'en');
    a = script.all.find(c => c.id === 'custom_a2'); b = script.all.find(c => c.id === 'custom_b');
    const normalized = generateScript(scriptStore.normalizedJson, 'en');
    return { rule: script.jinx[a.name][b.name], reverse: script.jinx[b.name][a.name], meta: JSON.parse(scriptStore.originalJson)[0], ability: a.ability,
      normalizedRule: normalized.jinx[a.name]?.[b.name] };
  });
  assert.equal(edited.rule.reason, 'Edited custom rule');
  assert.equal(edited.rule.display, false);
  assert.equal(edited.rule.backgroundColor, '#FFCC00');
  assert.equal(edited.reverse.backgroundColor, '#FFCC00');
  assert.equal(edited.ability, 'Updated ability');
  assert.ok(edited.meta.jinx_backgrounds.some(item => item.character1 === 'custom_a2' || item.character2 === 'custom_a2'));
  assert.equal(edited.normalizedRule?.backgroundColor, '#FFCC00', 'full export remains synchronized immediately after a character ID change');

  const cacheBeforeReload = await page.evaluate(() => localStorage.getItem('botc-script-data'));
  assert.ok(cacheBeforeReload?.includes('jinx_backgrounds'));
  await page.reload({ waitUntil: 'domcontentloaded' });
  const cached = await page.evaluate(async () => {
    const { generateScript } = await import('/src/utils/scriptGenerator.ts');
    const data = JSON.parse(localStorage.getItem('botc-script-data'));
    const script = generateScript(data.originalJson, 'en');
    const a = script.all.find(c => c.id === 'custom_a2'), b = script.all.find(c => c.id === 'custom_b');
    return { color: script.jinx[a.name][b.name].backgroundColor, originalJson: data.originalJson };
  });
  assert.equal(cached.color, '#FFCC00', 'saved colors survive reload and regeneration');

  const cleanup = await page.evaluate(async originalJson => {
    const { scriptStore } = await import('/src/stores/ScriptStore.ts');
    const { generateScript } = await import('/src/utils/scriptGenerator.ts');
    scriptStore.updateScript({ originalJson, script: generateScript(originalJson, 'en') });
    const a = scriptStore.script.all.find(c => c.id === 'custom_a2'), b = scriptStore.script.all.find(c => c.id === 'custom_b');
    scriptStore.removeCustomJinx(a, b);
    const afterDelete = JSON.parse(scriptStore.originalJson)[0].jinx_backgrounds;
    const regenerated = generateScript(scriptStore.originalJson, 'en');
    const ruleRemoved = !regenerated.jinx[a.name]?.[b.name] && !regenerated.jinx[b.name]?.[a.name];
    const first = scriptStore.script.all.find(c => c.id === 'al-hadikhia'), second = scriptStore.script.all.find(c => c.id === 'mastermind');
    scriptStore.setJinxBackgrounds(second, [{ target: first, color: null }]);
    const afterReset = JSON.parse(scriptStore.originalJson)[0].jinx_backgrounds;
    scriptStore.setJinxBackgrounds(first, [{ target: second, color: '#123456' }]);
    scriptStore.removeCharacter(second);
    const afterRemove = JSON.parse(scriptStore.originalJson)[0].jinx_backgrounds;
    const removedFromGraph = !scriptStore.script.jinx[first.name]?.[second.name] && !scriptStore.script.jinx[second.name];
    scriptStore.clear();
    return { afterDelete, ruleRemoved, afterReset, afterRemove, removedFromGraph, cleared: !scriptStore.originalJson && !scriptStore.normalizedJson && !localStorage.getItem('botc-script-data') };
  }, cached.originalJson);
  assert.equal(cleanup.afterDelete.length, 1, 'deleting a custom jinx removes only its color');
  assert.equal(cleanup.ruleRemoved, true, 'the deleted custom rule does not reappear on regeneration');
  assert.equal(cleanup.afterReset, undefined, 'reset removes empty metadata');
  assert.equal(cleanup.afterRemove, undefined, 'removing a character removes its color pairs');
  assert.equal(cleanup.removedFromGraph, true, 'removing a character removes its live relationships');
  assert.equal(cleanup.cleared, true);
  const added = await page.evaluate(async () => {
    const { scriptStore } = await import('/src/stores/ScriptStore.ts');
    const { generateScript } = await import('/src/utils/scriptGenerator.ts');
    const json = JSON.stringify([
      { id: 'fresh_a', name: 'Fresh A', team: 'townsfolk', ability: '', image: '' },
      { id: 'fresh_b', name: 'Fresh B', team: 'outsider', ability: '', image: '' },
    ]);
    scriptStore.updateScript({ originalJson: json, script: generateScript(json, 'en') });
    const a = scriptStore.script.all.find(c => c.id === 'fresh_a'), b = scriptStore.script.all.find(c => c.id === 'fresh_b');
    scriptStore.addCustomJinx(a, b, 'New rule');
    scriptStore.setJinxBackgrounds(a, [{ target: b, color: '#ABCDEF' }]);
    const immediate = [scriptStore.script.jinx[a.name][b.name].backgroundColor, scriptStore.script.jinx[b.name][a.name].backgroundColor];
    const restored = generateScript(scriptStore.originalJson, 'en');
    return { immediate, restored: restored.jinx[a.name][b.name], meta: JSON.parse(scriptStore.originalJson)[0] };
  });
  assert.deepEqual(added.immediate, ['#ABCDEF', '#ABCDEF'], 'a newly added rule accepts color from either side immediately');
  assert.equal(added.restored.reason, 'New rule');
  assert.equal(added.restored.backgroundColor, '#ABCDEF');
  assert.equal(added.meta.id, '_meta', 'a missing meta entry is created when saving a color');
  const replacement = await page.evaluate(async () => {
    const { scriptStore } = await import('/src/stores/ScriptStore.ts');
    const old = scriptStore.script.all.find(c => c.id === 'fresh_b');
    scriptStore.replaceCharacter(old, { ...old, id: 'fresh_c', name: 'Fresh C' });
    return { backgrounds: JSON.parse(scriptStore.originalJson)[0].jinx_backgrounds,
      oldRelations: scriptStore.script.jinx['Fresh B'], otherRelations: scriptStore.script.jinx['Fresh A'] };
  });
  assert.equal(replacement.backgrounds, undefined, 'replacing a character removes its old pair colors');
  assert.equal(replacement.oldRelations, undefined);
  assert.equal(replacement.otherRelations, undefined);
  const reverseRemoval = await page.evaluate(async () => {
    const { scriptStore } = await import('/src/stores/ScriptStore.ts');
    const { generateScript } = await import('/src/utils/scriptGenerator.ts');
    const json = JSON.stringify([
      { id: 'fresh_a', name: 'Fresh A', team: 'townsfolk', ability: '', image: '' },
      { id: 'fresh_b', name: 'Fresh B', team: 'outsider', ability: '', image: '' },
    ]);
    scriptStore.updateScript({ originalJson: json, script: generateScript(json, 'en') });
    const a = scriptStore.script.all.find(c => c.id === 'fresh_a'), b = scriptStore.script.all.find(c => c.id === 'fresh_b');
    scriptStore.addCustomJinx(b, a, 'Reverse rule');
    scriptStore.setJinxBackgrounds(b, [{ target: a, color: '#789ABC' }]);
    scriptStore.removeCustomJinx(a, b);
    const restored = generateScript(scriptStore.originalJson, 'en');
    return { rule: restored.jinx[a.name]?.[b.name], backgrounds: JSON.parse(scriptStore.originalJson)[0].jinx_backgrounds };
  });
  assert.equal(reverseRemoval.rule, undefined, 'deleting from the opposite side removes the original rule');
  assert.equal(reverseRemoval.backgrounds, undefined);
  console.log('Jinx backgrounds: official/custom pairs, validation, editing, round trips, reload and cleanup passed.');
} finally {
  await browser.close();
}
