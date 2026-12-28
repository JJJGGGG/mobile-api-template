import assert from 'node:assert/strict';
import test from 'node:test';
import { composeClaudeMd, composeReadme } from './titles.mjs';

test('names the README after the app and puts the checklist first', () => {
  const readme = '# Old\n\n## Commands\n\nrun\n\n## Adapt per app\n\n- [ ] one\n\n## More\n\ntext\n';
  assert.equal(
    composeReadme(readme, 'Sample'),
    '# Sample\n\n## Adapt per app\n\n- [ ] one\n\n## Commands\n\nrun\n\n## More\n\ntext\n',
  );
});

test('fails on a README without the checklist', () => {
  assert.throws(() => composeReadme('# Old\n\n## Commands\n', 'Sample'), /Adapt per app/);
});

test('names CLAUDE.md after the app, and takes the name as plain text', () => {
  assert.equal(composeClaudeMd('# Old <!-- adapt -->\n\ntext\n', "A$&'b"), "# A$&'b <!-- adapt -->\n\ntext\n");
});
