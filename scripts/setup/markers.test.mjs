import assert from 'node:assert/strict';
import test from 'node:test';
import { stripParts } from './markers.mjs';

const text = ['a', '<!-- part:api -->', 'api', '<!-- end:part -->', '  # part:mobile', 'mobile', '  # end:part', 'z', ''].join('\n');

test('keeps the blocks of kept parts and removes every marker line', () => {
  assert.equal(stripParts(text, new Set(['api', 'mobile'])), 'a\napi\nmobile\nz\n');
});

test('removes the blocks of dropped parts', () => {
  assert.equal(stripParts(text, new Set(['mobile'])), 'a\nmobile\nz\n');
});

test('keeps a block of two parts only when both stay', () => {
  const both = '# part:api+mobile\nshared\n# end:part\n';
  assert.equal(stripParts(both, new Set(['api'])), '');
  assert.equal(stripParts(both, new Set(['api', 'mobile'])), 'shared\n');
});

test('leaves no double blank line where a block was', () => {
  assert.equal(stripParts('a\n\n# part:api\nb\n# end:part\n\nc\n', new Set()), 'a\n\nc\n');
});

test('leaves a text without markers as it was', () => {
  assert.equal(stripParts('a\n\n\n\nb', new Set()), 'a\n\n\n\nb');
});

test('rejects an unclosed, unopened, nested or unknown block', () => {
  for (const broken of ['# part:api\n', '# end:part\n', '# part:api\n# part:mobile\n# end:part\n', '# part:web\n# end:part\n']) {
    assert.throws(() => stripParts(broken, new Set()), Error, broken);
  }
});

test('leaves an empty text when only blank lines remain', () => {
  assert.equal(stripParts('# part:api\nb\n# end:part\n\n', new Set()), '');
});
