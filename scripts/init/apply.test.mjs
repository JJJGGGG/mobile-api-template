import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { ignoredIn, repoFiles } from './apply.mjs';

test('lists the files init may edit: no link, ignored file or deleted file', (context) => {
  const root = mkdtempSync(path.join(tmpdir(), 'files-'));
  context.after(() => rmSync(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: root });
  git('init', '--quiet');
  writeFileSync(path.join(root, '.gitignore'), '.env\n');
  writeFileSync(path.join(root, '.env'), '');
  writeFileSync(path.join(root, 'gone.md'), '');
  git('add', 'gone.md');
  rmSync(path.join(root, 'gone.md'));
  mkdirSync(path.join(root, 'folder'));
  writeFileSync(path.join(root, 'folder/kept.md'), '');
  symlinkSync('folder', path.join(root, 'link'));
  assert.deepEqual(repoFiles(root).sort(), ['.gitignore', 'folder/kept.md']);
});

test('names the ignored files that removing a folder would lose, but no installed package', (context) => {
  const root = mkdtempSync(path.join(tmpdir(), 'ignored-'));
  context.after(() => rmSync(root, { recursive: true, force: true }));
  execFileSync('git', ['init', '--quiet'], { cwd: root });
  writeFileSync(path.join(root, '.gitignore'), '.env\nnode_modules/\n');
  for (const folder of ['gone/node_modules/dep', 'kept']) mkdirSync(path.join(root, folder), { recursive: true });
  for (const file of ['gone/.env', 'gone/index.js', 'gone/node_modules/dep/index.js', 'kept/.env']) {
    writeFileSync(path.join(root, file), '');
  }
  assert.deepEqual(ignoredIn(root, ['gone', 'missing.md']), ['gone/.env']);
});
