import assert from 'node:assert/strict';
import test from 'node:test';
import { collectAnswers, parseFlags, refusalOf, withoutPrompts } from './answers.mjs';

const defaults = { name: 'Todo', domain: 'org.todo' };
const answer = (args, ask) => collectAnswers(parseFlags(args), ask, defaults);

/** Answers like a person who presses Enter, and records what was asked. */
function recorder(replies = {}) {
  const asked = [];
  const reply = (id, initial) => {
    asked.push(id);
    return replies[id] ?? initial;
  };
  return {
    asked,
    parts: async (initial) => reply('parts', initial),
    text: async ({ id, initial }) => reply(id, initial),
    confirm: async () => reply('confirm', true),
  };
}

test('asks in order, offering values derived from the earlier answers', async () => {
  const ask = recorder({ name: 'Sample App', domain: 'org.sample' });
  const answers = await answer([], ask);
  assert.deepEqual(ask.asked, ['parts', 'name', 'domain', 'slug', 'scheme', 'appId', 'confirm']);
  assert.deepEqual(answers, {
    parts: ['mobile', 'api'],
    identity: { displayName: 'Sample App', slug: 'sample-app', scheme: 'sampleapp', appId: 'org.sample.sampleapp' },
    confirmed: true,
  });
});

test('asks nothing that a flag answers', async () => {
  const ask = recorder();
  const answers = await answer(['--parts', 'mobile', '--name', 'Sample', '--app-id', 'org.x.y'], ask);
  assert.deepEqual(ask.asked, ['domain', 'slug', 'scheme', 'confirm']);
  assert.deepEqual(answers.parts, ['mobile']);
  assert.equal(answers.identity.appId, 'org.x.y');
});

test('without the mobile app, asks for and writes no scheme or app id', async () => {
  const ask = recorder({ name: 'Sample App' });
  const answers = await answer(['--parts', 'api'], ask);
  assert.deepEqual(ask.asked, ['name', 'slug', 'confirm']);
  assert.deepEqual(answers.identity, { displayName: 'Sample App', slug: 'sample-app' });
});

test('without the mobile app, fails on a flag that only it uses', async () => {
  for (const flag of ['--domain', '--scheme', '--app-id']) {
    const args = ['--parts', 'api', flag, 'org.sample.app', '--yes'];
    await assert.rejects(answer(args, withoutPrompts), new RegExp(`${flag} is only for the mobile app`));
  }
});

test('takes the defaults without prompts', async () => {
  const answers = await answer(['--yes'], withoutPrompts);
  assert.deepEqual(answers.identity, { displayName: 'Todo', slug: 'todo', scheme: 'todo', appId: 'org.todo.todo' });
  assert.deepEqual(answers.parts, ['mobile', 'api']);
});

test('fails on a bad flag, naming it', async () => {
  await assert.rejects(answer(['--scheme', 'http', '--yes'], withoutPrompts), /--scheme/);
  await assert.rejects(answer(['--parts', 'web', '--yes'], withoutPrompts), /--parts/);
  await assert.rejects(answer(['--parts', '', '--yes'], withoutPrompts), /--parts/);
  assert.throws(() => parseFlags(['--colour', 'blue']));
});

test('fails without prompts when a name gives no valid value to take', async () => {
  await assert.rejects(answer(['--name', '日本', '--yes'], withoutPrompts), /--slug/);
});

test('without prompts, deletes ignored files only when told to', () => {
  const lost = ['apps/api/local.db'];
  assert.match(refusalOf(parseFlags(['--yes']), lost), /apps\/api\/local\.db.*--delete-ignored/s);
  assert.equal(refusalOf(parseFlags(['--yes', '--delete-ignored']), lost), undefined);
  assert.equal(refusalOf(parseFlags(['--yes']), []), undefined);
  // With prompts, the summary lists them and the person confirms.
  assert.equal(refusalOf(parseFlags([]), lost), undefined);
});
