// Shared source extraction for offline validation and model-assisted review.
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const root = 'src/utils/i18n/';
const read = path => fs.readFileSync(path, 'utf8');
const sourceFile = path => ts.createSourceFile(path, read(path), ts.ScriptTarget.Latest, true, path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
function findVariable(file, name) {
  let result;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(file) === name) result = node.initializer;
    ts.forEachChild(node, visit);
  }
  visit(file);
  if (!result) throw new Error(`Missing ${name} in ${file.fileName}`);
  return result;
}
function unwrap(node) {
  while (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node)) node = node.expression;
  return node;
}
function objectProperty(node, name) {
  node = unwrap(node);
  if (!ts.isObjectLiteralExpression(node)) throw new Error(`Expected object while reading ${name}`);
  const property = node.properties.find(item => ts.isPropertyAssignment(item) && (item.name.text ?? item.name.getText()) === name);
  if (!property || !ts.isPropertyAssignment(property)) throw new Error(`Missing property ${name}`);
  return property.initializer;
}
function stringLiteral(node) {
  node = unwrap(node);
  if (!ts.isStringLiteralLike(node)) throw new Error(`Expected static string: ${node.getText().slice(0, 80)}`);
  return node.text;
}
function stringObject(node) {
  node = unwrap(node);
  if (!ts.isObjectLiteralExpression(node)) throw new Error('Expected static string object');
  return Object.fromEntries(node.properties.filter(ts.isPropertyAssignment).map(property => [property.name.text, stringLiteral(property.initializer)]));
}
function table(path, variable, property = 'en') {
  const file = sourceFile(path);
  return stringObject(objectProperty(findVariable(file, variable), property));
}

// Evaluate only the project's pure, literal Chinese and English dictionaries after stripping TypeScript syntax.
const indexFile = sourceFile(`${root}index.ts`);
const aliases = {};
for (const declaration of indexFile.statements.filter(ts.isImportDeclaration)) {
  const specifier = declaration.moduleSpecifier.text;
  const named = declaration.importClause?.namedBindings;
  if (specifier.startsWith('./locales/') && specifier.endsWith('.json') && declaration.importClause?.name) {
    aliases[declaration.importClause.name.text] = JSON.parse(read(`${root}${specifier.slice(2)}`));
    continue;
  }
  if (!specifier.startsWith('./') || specifier === './localePacks' || !named || !ts.isNamedImports(named)) continue;
  const path = `${root}${specifier.slice(2)}.ts`, exports = {};
  const javascript = ts.transpileModule(read(path), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  vm.runInNewContext(javascript, { exports }, { filename: path, timeout: 1000 });
  for (const item of named.elements) aliases[item.name.text] = exports[(item.propertyName || item.name).text];
}
function baseTable(name) {
  const initializer = unwrap(findVariable(indexFile, name));
  if (!ts.isObjectLiteralExpression(initializer)) throw new Error(`Unexpected legacy table ${name}`);
  const result = {};
  for (const property of initializer.properties) {
    if (ts.isPropertyAssignment(property)) {
      result[property.name.text] = stringLiteral(property.initializer);
      continue;
    }
    if (!ts.isSpreadAssignment(property)) throw new Error(`Unexpected legacy entry in ${name}`);
    const alias = property.expression.getText(indexFile);
    const values = aliases[alias];
    if (!values || typeof values !== 'object') throw new Error(`Missing legacy alias ${alias}`);
    Object.assign(result, values);
  }
  return result;
}
const cn = baseTable('cn'), en = baseTable('en');

// Derive the remaining English source values directly from the controls that display them.
const baseline = {
  // Existing English falls back to Chinese for keys not present in en.
  ui: { ...cn, ...en },
  A4LivePreview: table('src/components/A4LivePreview.tsx', 'COPY'),
  A4LayoutGuide: table('src/components/A4LayoutGuide.tsx', 'COPY'),
  A4ScaleControl: table('src/components/A4ScaleControl.tsx', 'COPY'),
  ImageExportDialog: table('src/components/AppSub/ImageExportDialog.tsx', 'COPY'),
  ExplanationEditorDialog: table('src/components/ExplanationEditorDialog.tsx', 'labels'),
  a4PreviewText: table('src/utils/a4PreviewText.ts', 'A4_PREVIEW_TEXT'),
  footerText: stringObject(findVariable(sourceFile('src/utils/footerText.ts'), 'en')),
  officialStateCopy: { TITLES: {}, CONTENT: {} },
  templates: {},
  ...JSON.parse(read(`${root}locales/en-reference.json`)),
};
const officialSource = sourceFile('src/utils/officialStateCopy.ts');
for (const section of ['TITLES', 'CONTENT']) {
  for (const kind of ['madness', 'poisonedDrunk']) baseline.officialStateCopy[section][kind] = stringLiteral(objectProperty(objectProperty(findVariable(officialSource, section), kind), 'en'));
}
const templateFile = sourceFile('src/data/utils/specialRules.ts');
const templateCall = unwrap(findVariable(templateFile, 'specialRuleTemplates'));
if (!ts.isCallExpression(templateCall) || !ts.isPropertyAccessExpression(templateCall.expression) || !ts.isArrayLiteralExpression(templateCall.expression.expression)) throw new Error('Unexpected template table');
for (const item of templateCall.expression.expression.elements) {
  const id = stringLiteral(objectProperty(item, 'id'));
  baseline.templates[id] = Object.fromEntries(['title', 'content', 'description'].map(field => [field, stringLiteral(objectProperty(objectProperty(item, field), 'en'))]));
}
function flatten(object, prefix = '', out = {}) {
  for (const [key, value] of Object.entries(object)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out[full] = value;
    else if (value && typeof value === 'object' && !Array.isArray(value)) flatten(value, full, out);
    else out[full] = value;
  }
  return out;
}
const expected = flatten(baseline);

export { cn, en, expected };
export function uiPack(language) {
  if (language === 'cn' || language === 'en') return flatten({ ui: language === 'cn' ? cn : en });
  const pack = JSON.parse(read(root + 'locales/' + language + '.json'));
  Object.assign(pack.ui, JSON.parse(read(root + 'locales/site-' + language + '.json')));
  return flatten(pack);
}
