// Offline fault injection. No provider, credentials or model calls.
import assert from 'node:assert/strict';
import { gameIssue } from '../localization/semantics.mjs';
import { parse, plan, prompt } from '../localization/review.mjs';
import { hash } from '../localization/source.mjs';

const items = [
  { key: 'role.empath.ability', en: 'Each night, you learn', target: 'Jede Nacht lernst du' },
  { key: 'role.poppygrower.ability', en: 'they learn who each other are', target: 'Dann lernen sie sich heute Nacht kennen.' },
];
const job = { lang: 'de', focus: 'usage', items };
assert.ok(gameIssue('de', 'role.cacklejack.ability', 'Each day', 'Jede Nacht wählst du 1 Spieler.'));
assert.equal(gameIssue('de', 'role.cacklejack.ability', 'Each day', 'Wähle jeden Tag 1 Spieler. Heute Nacht wechselt ein anderer Spieler den Charakter.'), undefined);
assert.ok(gameIssue('ja', 'role.jiubao.ability', 'even if you die', '死亡しても仍々。'));
assert.ok(gameIssue('de', 'jinx.riot.xuncha.reason', 'nominates and executes', 'Nominiert und hinarbeitet'));
const valid = '1|WORD|lernst|学习和得知混淆\n2|OK';
assert.deepEqual(parse(job, valid).map(v => v.status), ['WORD', 'OK']);
assert.equal(parse(job, 'OK').length, 0);
assert.equal(parse(job, '1|OK').length, 1);
assert.equal(parse(job, valid + '\n3|OK').length, 0);
assert.equal(parse(job, '1|OK\n1|OK\n2|OK')[0].key, items[1].key);
assert.equal(parse(job, '1|WORD|lernen|串行\n2|OK').length, 1);
assert.equal(parse(job, '1|WORD||空引文').length, 0);
assert.equal(parse(job, '1|GUESS|lernst|臆测').length, 0);
assert.equal(parse(job, '1|OK|额外文字').length, 0);
assert.notEqual(hash(prompt(job)), hash(prompt({ ...job, focus: 'rules' })));
assert.notEqual(hash(prompt(job)), hash(prompt({ ...job, items: [{ ...items[0], target: 'neu' }] })));
const sample = [...items, {key:'role.a.name'}, {key:'ui:ui.title'}, {key:'jinx.a.b.reasonLegacy'}];
const jobs = plan({de:sample}, 'full', 1);
assert.ok(jobs.every(j => j.items.length === 1));
assert.deepEqual(new Set(jobs.flatMap(j => j.items)), new Set(sample));
assert.deepEqual(jobs.filter(j => j.items.includes(items[0])).map(j => j.focus), ['rules','usage']);
for (const [lang, value] of [
  ['de','Der Empath lernt'], ['de','Lernt'], ['de','Gelernt'], ['de','„Lern“-Markierung'],
  ['pl','uczysz się'], ['ja','学習する'], ['ko','학습함'], ['vi','Đã Học'], ['th','เรียนรู้'],
]) assert.ok(gameIssue(lang, 'role.any.ability', 'you learn', value), value);
for (const [lang, value] of [
  ['de', items[1].target], ['de','Jede Nacht erfährst du'], ['fr','vous apprenez'], ['es','aprendes'],
  ['ko','배우가 누구인지 알게 됩니다.'], ['vi','Nhà Toán Học'],
]) assert.equal(gameIssue(lang, 'role.any.ability', 'you learn', value), undefined);
assert.ok(gameIssue('ja', 'role.4821bbf4.ability', 'you learn a character', 'キャラクターを1つ知る'));
assert.ok(gameIssue('de', 'role.52f8d9f5.ability', 'you learn a player', 'Du erfährst einen Spieler.'));
assert.ok(gameIssue('ru', 'role.9335de5d.ability', 'you turn', 'Вы поворачиваетесь к противнику.'));
assert.ok(gameIssue('de', 'role.kaixinhou.ability', '', 'Wenn böse Spieler leben, ...'));
assert.ok(gameIssue('ja', 'role.any.ability', '', '最も recently'));
assert.ok(gameIssue('es', 'role.any.ability', '', 'Un Townsfolk'));
assert.equal(gameIssue('pl', 'role.any.ability', '', 'Outsider'), undefined);
console.log('Semantic regression and review protocol tests passed.');
