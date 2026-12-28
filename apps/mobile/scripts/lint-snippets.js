/* global __dirname */
// Lints in-memory snippets with the app's real ESLint config, for lint-bans.test.ts. Reads
// [{ filePath, code }] on stdin and prints each snippet's restriction messages.
const path = require('node:path');
const fs = require('node:fs');
const { ESLint } = require('eslint');

const RULES = [
  'no-restricted-syntax',
  'no-restricted-imports',
  'no-restricted-globals',
  '@typescript-eslint/no-restricted-imports',
  'boundaries/dependencies',
  'import/no-restricted-paths',
  'boundaries/no-unknown-files',
  'react/no-multi-comp',
  'complexity',
  'max-depth',
  'max-params',
  'max-lines-per-function',
];

async function main() {
  // Only these rules are read, so the others are not run.
  const eslint = new ESLint({ cwd: path.join(__dirname, '..'), ruleFilter: ({ ruleId }) => RULES.includes(ruleId) });
  const snippets = JSON.parse(fs.readFileSync(0, 'utf8'));
  const results = await Promise.all(snippets.map(({ code, filePath }) => eslint.lintText(code, { filePath })));
  const messages = results.map(([result]) =>
    result.messages.filter((m) => m.fatal || RULES.includes(m.ruleId)).map((m) => m.message),
  );
  process.stdout.write(JSON.stringify(messages));
}

void main();
