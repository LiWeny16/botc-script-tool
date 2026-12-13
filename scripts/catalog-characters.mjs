import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

export function normalizeId(id) {
  return String(id).toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g, '');
}

export function readCharacterNames(ROOT) {
  const entries = new Map();
  const roles = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/sources/roles.json'), 'utf8'));
  for (const role of roles) entries.set(normalizeId(role.id), { en: role.name, team: role.team });

  // Read Chinese names from the project's canonical TypeScript data without evaluating it.
  const source = fs.readFileSync(path.join(ROOT, 'src/data/characters/characters.ts'), 'utf8');
  const file = ts.createSourceFile('characters.ts', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(file) === 'ZH_CORE_CHARACTERS'
        && node.initializer && ts.isObjectLiteralExpression(node.initializer)) {
      for (const property of node.initializer.properties) {
        if (!ts.isPropertyAssignment(property) || !ts.isObjectLiteralExpression(property.initializer)) continue;
        const id = ts.isStringLiteral(property.name) || ts.isIdentifier(property.name) ? property.name.text : '';
        const fields = {};
        for (const field of property.initializer.properties) {
          if (ts.isPropertyAssignment(field) && ts.isStringLiteral(field.initializer)) {
            fields[field.name.getText(file).replace(/^["']|["']$/g, '')] = field.initializer.text;
          }
        }
        const key = normalizeId(id);
        if (key && fields.name) entries.set(key, { ...entries.get(key), cn: fields.name, team: fields.team || entries.get(key)?.team });
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return entries;
}
