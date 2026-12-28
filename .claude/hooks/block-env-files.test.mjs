// Runs the block-env-files hook as Claude Code does (JSON on stdin) and checks the exit
// code: 2 blocks the tool call, 0 lets it through.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const HOOK = join(import.meta.dirname, 'block-env-files.mjs');
const BLOCKED = 2;
const ALLOWED = 0;

function runHook(stdin) {
  return spawnSync(process.execPath, [HOOK], { input: stdin, encoding: 'utf8' }).status;
}

function call(toolName, toolInput) {
  return runHook(JSON.stringify({ tool_name: toolName, tool_input: toolInput }));
}

const cases = [
  ['Read', { file_path: '/repo/.env' }, BLOCKED],
  ['Read', { file_path: '/repo/.env.prod' }, BLOCKED],
  ['Read', { file_path: '/repo/.envrc' }, BLOCKED],
  ['Read', { file_path: '/repo/apps/sample/.env.local' }, BLOCKED],
  ['Read', { file_path: '/repo/.environment/x' }, BLOCKED],
  ['Read', { file_path: '/repo/.ENV' }, BLOCKED],
  ['Read', { file_path: '/repo/apps/sample/.Env.local' }, BLOCKED],
  ['Read', { file_path: '/repo/prod.env' }, BLOCKED],
  ['Read', { file_path: '/repo/apps/sample/Local.ENV' }, BLOCKED],
  ['Read', { file_path: '/repo/env.d.ts' }, ALLOWED],
  ['Read', { file_path: '/repo/.env.example' }, ALLOWED],
  ['Read', { file_path: '/repo/.ENV.EXAMPLE' }, ALLOWED],
  ['Read', { file_path: '/repo/src/environment.ts' }, ALLOWED],
  ['Edit', { file_path: '.env.production' }, BLOCKED],
  ['Write', { file_path: '/repo/.env.backup' }, BLOCKED],
  ['MultiEdit', { file_path: '/repo/.env' }, BLOCKED],
  ['NotebookEdit', { notebook_path: '/repo/.env' }, BLOCKED],
  ['Glob', { pattern: '**/.env*' }, BLOCKED],
  ['Glob', { pattern: '{.env,.env.local}' }, BLOCKED],
  ['Glob', { pattern: '*', path: '/repo/.env.d' }, BLOCKED],
  ['Glob', { pattern: '**/*.ts' }, ALLOWED],
  ['Glob', { pattern: '**/*' }, ALLOWED],
  ['Grep', { pattern: 'FAKE', path: '/repo/.env' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '.env*' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', path: '/repo', glob: '.e*' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*env*' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*.local' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '?env*' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '.[e]nv*' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '[^x]env*' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '[!x]env*' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*.{ts,local}' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*.test' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*.staging' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*.development' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*.ts .env' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: 'prod.env,*.ts' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*.ts .env.foo *.md' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '{x,{prod,local}.env}' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '{x,{prod,local}.*}' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '{x,{.e,y}*}' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '{a,b .env' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '.env.example,*.ts' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '**/.env.example *.md' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: 'prod.*' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: 'local.*' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*.ts,.env' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*.ts *.local' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*.preview' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*.production.local' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*.{ts,tsx} *.md' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*.test.ts' }, ALLOWED],
  ['Grep', { pattern: 'FAKE', glob: '*.ts' }, ALLOWED],
  ['Grep', { pattern: 'FAKE', glob: '**/*.{ts,tsx}' }, ALLOWED],
  ['Grep', { pattern: 'FAKE', glob: 'src/**/*.mjs' }, ALLOWED],
  ['Grep', { pattern: '\\.env', path: '/repo' }, ALLOWED],
  ['Grep', { pattern: 'FAKE' }, ALLOWED],
  ['Grep', { pattern: 'FAKE', glob: '.env.example' }, ALLOWED],
  ['Grep', { pattern: 'FAKE', glob: '**/.env.example' }, ALLOWED],
  ['Grep', { pattern: 'FAKE', glob: 'apps/*/src/**/*.{ts,tsx}' }, ALLOWED],
  ['Grep', { pattern: 'FAKE', glob: '.claude/**/*.mjs' }, ALLOWED],
  ['Grep', { pattern: 'FAKE', glob: '*' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*.log' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: 'secrets.*' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '.env/*.ts' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '*.{ts,env}' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: ['*.ts', '.env'] }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '[}] .env [{]' }, BLOCKED],
  ['Grep', { pattern: 'FAKE', glob: '{.en,x}v \\{' }, BLOCKED],
];

for (const [toolName, toolInput, expected] of cases) {
  const verb = expected === BLOCKED ? 'blocks' : 'allows';
  test(`${verb} ${toolName} ${JSON.stringify(toolInput)}`, () => {
    assert.equal(call(toolName, toolInput), expected);
  });
}

for (const raw of ['not json', 'null', '42']) {
  test(`blocks unreadable input ${raw}`, () => {
    assert.equal(runHook(raw), BLOCKED);
  });
}

for (const [name, target, expected] of [
  ['blocks a symlink to an env file', '.env', BLOCKED],
  ['allows a symlink to the example env file', '.env.example', ALLOWED],
]) {
  test(name, (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'env-hook-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    writeFileSync(join(dir, target), '');
    symlinkSync(join(dir, target), join(dir, 'notes'));
    assert.equal(call('Read', { file_path: join(dir, 'notes') }), expected);
  });
}
