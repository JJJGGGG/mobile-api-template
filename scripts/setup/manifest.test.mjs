// The parts list and the markers against the repo as it is, so neither goes stale unnoticed.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { repoFiles } from './apply.mjs';
import { PART_NAMES, stripParts } from './markers.mjs';
import { PARTS, TEMPLATE } from './parts.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const read = (file) => readFileSync(path.join(root, file), 'utf8');
const entries = [...Object.values(PARTS), TEMPLATE];

test('has one entry per part', () => {
  assert.deepEqual(Object.keys(PARTS), PART_NAMES);
});

test('lists only paths that exist', () => {
  const missing = entries.flatMap((part) => part.paths).filter((file) => !existsSync(path.join(root, file)));
  assert.deepEqual(missing, []);
});

test('replaces only text that is there once', () => {
  for (const [file, from] of entries.flatMap((part) => part.replace)) {
    assert.equal(read(file).split(from).length, 2, `${file}: ${from}`);
  }
});

test('deletes only JSON keys and values that exist', () => {
  for (const { file, key, value } of entries.flatMap((part) => part.json)) {
    const found = key.reduce((object, name) => object?.[name], JSON.parse(read(file)));
    assert.ok(value === undefined ? found !== undefined : found.includes(value), `${file}: ${key.join('.')}`);
  }
});

test('has only closed blocks of known parts', () => {
  // The setup tests hold broken markers on purpose.
  const files = repoFiles(root).filter((file) => !file.startsWith('scripts/setup/'));
  for (const file of files) assert.doesNotThrow(() => stripParts(read(file), new Set()), file);
});
