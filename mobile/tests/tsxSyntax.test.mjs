import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

// Keep this in npm test so CI catches malformed TSX early, even if the
// separate full TypeScript typecheck step was accidentally skipped.
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const sourceFiles = readdirSync(root)
  .filter(name => /\.(tsx?|jsx?)$/.test(name) && name !== 'app.config.js')
  .sort();

test('every mobile TS/TSX entry point parses without JSX errors', () => {
  assert.ok(sourceFiles.includes('App.tsx'), 'Main application must be checked');
  assert.ok(sourceFiles.includes('OrganizerPanel.tsx'), 'Organizer panel must be checked');
  for (const name of sourceFiles) {
    const file = join(root, name);
    const kind = name.endsWith('.tsx') ? ts.ScriptKind.TSX
      : name.endsWith('.jsx') ? ts.ScriptKind.JSX
      : name.endsWith('.js') ? ts.ScriptKind.JS : ts.ScriptKind.TS;
    const source = ts.createSourceFile(
      file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, kind,
    );
    const messages = source.parseDiagnostics.map(d => {
      const position = source.getLineAndCharacterOfPosition(d.start || 0);
      return `${name}:${position.line + 1}:${position.character + 1} ${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`;
    });
    assert.deepEqual(messages, [], `Invalid TypeScript/JSX in ${name}`);
  }
});
