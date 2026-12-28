// What `npm run setup` does (setup.mjs). It keeps the chosen parts, writes app-identity.json and
// removes itself. It never commits: review the changes with git.
import * as prompts from '@clack/prompts';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { collectAnswers, parseFlags, refusalOf, withoutPrompts } from './answers.mjs';
import { applyAnswers, droppedParts, ignoredIn, uncommittedChanges } from './apply.mjs';
import { defaultsFrom } from './identity.mjs';
import { PARTS, TEMPLATE } from './parts.mjs';

const root = path.resolve(import.meta.dirname, '../..');

function e2eLines(identity) {
  const { e2eIdentity } = createRequire(import.meta.url)('../../apps/mobile/scripts/identity.js');
  const { appId, scheme } = e2eIdentity(identity);
  return [`E2E build (derived): app id ${appId}, scheme ${scheme}`];
}

const removedPaths = (parts) => [...droppedParts(parts).flatMap((name) => PARTS[name].paths), ...TEMPLATE.paths];

function summaryOf({ parts, identity }) {
  const removed = removedPaths(parts);
  const lost = ignoredIn(root, removed);
  return [
    `Keep: ${parts.join(', ')} and packages/contracts`,
    `Remove: ${removed.join(', ')}`,
    ...(lost.length ? [`Also deleted, and git can't restore them: ${lost.join(', ')}`] : []),
    'Write in app-identity.json:',
    ...Object.entries(identity).map(([key, value]) => `  ${key}: ${value}`),
    ...(parts.includes('mobile') ? e2eLines(identity) : []),
    'Also rewrite README.md, and the shared files that mention what is removed.',
  ].join('\n');
}

function unlessCancelled(answer) {
  if (!prompts.isCancel(answer)) return answer;
  prompts.cancel('Nothing was changed.');
  return process.exit(1);
}

const withPrompts = {
  parts: async (initial) =>
    unlessCancelled(
      await prompts.multiselect({
        message: 'Which parts to keep?',
        options: initial.map((name) => ({ value: name, label: PARTS[name].label })),
        initialValues: initial,
        required: true,
      }),
    ),
  text: async ({ message, initial, validate }) =>
    unlessCancelled(await prompts.text({ message, initialValue: initial, validate: (value) => validate(value ?? '') })),
  confirm: async (answers) => {
    prompts.note(summaryOf(answers), 'Summary');
    return unlessCancelled(await prompts.confirm({ message: 'Go ahead?' }));
  },
};

// The changes are reviewed as a diff, so there must be nothing else in it.
function checkCleanTree() {
  if (uncommittedChanges(root)) throw new Error('Commit or stash your changes first: setup only runs on a clean tree.');
}

async function main() {
  const flags = parseFlags(process.argv.slice(2));
  if (!flags.yes && !process.stdin.isTTY) throw new Error('No terminal to ask in: pass --yes, with a flag per answer.');
  checkCleanTree();
  const current = JSON.parse(readFileSync(path.join(root, 'app-identity.json'), 'utf8'));
  const answers = await collectAnswers(flags, flags.yes ? withoutPrompts : withPrompts, defaultsFrom(current));
  if (!answers.confirmed) return prompts.cancel('Nothing was changed.');
  if (flags.yes) console.log(summaryOf(answers));
  const refusal = refusalOf(flags, ignoredIn(root, removedPaths(answers.parts)));
  if (refusal) throw new Error(refusal);
  applyAnswers(root, answers);
  // Brings the lockfile in step with the workspaces and dependencies that are left.
  const { status } = spawnSync('npm', ['install', '--no-audit', '--no-fund'], { cwd: root, stdio: 'inherit' });
  if (status !== 0) throw new Error('npm install failed: run it again before committing, or CI will fail.');
  console.log('Done. Nothing is committed: review the changes with git status and git diff, then commit');
  console.log('them, package-lock.json included.');
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
