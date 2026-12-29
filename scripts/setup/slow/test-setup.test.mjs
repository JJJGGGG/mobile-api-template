// `npm run test:setup`: runs setup on copies of the repo and checks each result. Slow: every copy
// installs, lints, type-checks and tests.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { repoFiles, uncommittedChanges } from '../apply.mjs';
import { PART_NAMES, stripParts } from '../markers.mjs';

const root = path.resolve(import.meta.dirname, '../../..');
const DEFAULTS = JSON.parse(readFileSync(path.join(root, 'app-identity.json'), 'utf8'));

const CASES = [
  {
    name: 'both parts, custom identity',
    flags: ['--parts', 'mobile,api', '--name', 'Sample App', '--domain', 'org.sample', '--scheme', 'sample'],
    identity: { displayName: 'Sample App', slug: 'sample-app', scheme: 'sample', appId: 'org.sample.sampleapp' },
    dropped: [],
  },
  { name: 'mobile only', flags: ['--parts', 'mobile'], identity: DEFAULTS, dropped: ['api'] },
  {
    name: 'API only',
    flags: ['--parts', 'api'],
    identity: { displayName: DEFAULTS.displayName, slug: DEFAULTS.slug },
    dropped: ['mobile'],
  },
];

// What no file may still say once a part is gone.
const TRACES = {
  mobile: /apps\/mobile|@app\/mobile|\bExpo\b|\.expo|EXPO_|expo prebuild|Maestro|Metro|React Native|react-native|apps\/\*\/(ios|android)|URL scheme|\bapp id\b|:8081/,
  api: /apps\/api|@app\/api|NestJS|Drizzle|drizzle|[Dd]ocker|compose\.yml|production (API )?image|API's bundle|API-side/,
};
// Lockfile entries of other packages, and deny lists, which are kept whole on purpose. env.test.ts
// allows any origin as test data.
const NOT_SEARCHED = ['package-lock.json', '.gitleaks.toml', '.claude/settings.json', 'apps/api/src/config/env.test.ts'];

// Running Expo from the root leaves .expo/ there, so every app keeps ignoring it.
const KEPT_LINES = ['.gitignore: .expo/'];

function run(cwd, command, args) {
  try {
    execFileSync(command, args, { cwd, stdio: 'pipe', env: { ...process.env, HUSKY: '0' } });
  } catch (error) {
    const output = `${error.stdout}${error.stderr}`.split('\n').slice(-60).join('\n');
    assert.fail(`${command} ${args.join(' ')} failed:\n${output}`);
  }
}

/** A repo of its own with the files of this one, as a new repo from the template would have. */
function copyOfRepo() {
  const copy = mkdtempSync(path.join(tmpdir(), 'setup-'));
  for (const file of repoFiles(root)) {
    mkdirSync(path.join(copy, path.dirname(file)), { recursive: true });
    copyFileSync(path.join(root, file), path.join(copy, file));
  }
  run(copy, 'git', ['init', '--quiet']);
  run(copy, 'git', ['add', '--all']);
  run(copy, 'git', ['-c', 'user.name=setup', '-c', 'user.email=setup@localhost', 'commit', '--quiet', '-m', 'template']);
  return copy;
}

const readJson = (copy, file) => JSON.parse(readFileSync(path.join(copy, file), 'utf8'));

function filesWith(copy, pattern) {
  return repoFiles(copy)
    .filter((file) => !NOT_SEARCHED.includes(file))
    .flatMap((file) => {
      const lines = readFileSync(path.join(copy, file), 'utf8').split('\n');
      return lines.filter((line) => pattern.test(line)).map((line) => `${file}: ${line.trim()}`);
    });
}

/** The lockfile entries of a workspace, and any that npm marks as left over. */
function staleLockEntries(copy, part) {
  const ofPart = (key) => key === `apps/${part}` || key.startsWith(`apps/${part}/`) || key === `node_modules/@app/${part}`;
  return Object.entries(readJson(copy, 'package-lock.json').packages)
    .filter(([key, entry]) => ofPart(key) || entry.extraneous)
    .map(([key]) => key);
}

/** The lines of the template's marked blocks for a part, which are still in that file of the copy. */
function markedLinesLeft(copy, part) {
  const others = new Set(PART_NAMES.filter((name) => name !== part));
  return repoFiles(copy)
    .filter((file) => !file.startsWith('scripts/') && existsSync(path.join(root, file)))
    .flatMap((file) => {
      const template = readFileSync(path.join(root, file), 'utf8');
      const outside = new Set(stripParts(template, others).split('\n'));
      const marked = new Set(template.split('\n').filter((line) => line.trim() && !outside.has(line)));
      const lines = readFileSync(path.join(copy, file), 'utf8').split('\n');
      return lines.filter((line) => marked.has(line)).map((line) => `${file}: ${line.trim()}`);
    });
}

/** The app keeps its health example, and nothing tells how to reach an API of this repo. */
function checkWithoutApi(copy) {
  assert.ok(existsSync(path.join(copy, 'apps/mobile/src/features/health')), 'the health feature is gone');
  const instructions = ['README.md', 'apps/mobile/CLAUDE.md', 'apps/mobile/.env.example'];
  const local = filesWith(copy, /:3000|port 3000|adb reverse/).filter((line) => instructions.includes(line.split(':')[0]));
  assert.deepEqual(local, []);
  const env = readFileSync(path.join(copy, 'apps/mobile/.env.example'), 'utf8');
  assert.match(env, /^EXPO_PUBLIC_API_URL=https:\/\/api\.example\.com$/m);
}

/** The template's license stays in the template: an app is all rights reserved. */
function checkLicense(copy) {
  assert.equal(existsSync(path.join(copy, 'LICENSE')), false, 'LICENSE remains');
  // The lockfile names the licenses of the dependencies.
  const mentions = repoFiles(copy)
    .filter((file) => file !== 'package-lock.json')
    .filter((file) => /\bMIT\b/.test(readFileSync(path.join(copy, file), 'utf8')));
  assert.deepEqual(mentions, []);
  assert.match(readFileSync(path.join(copy, 'README.md'), 'utf8'), /^## License\n\nAll rights reserved\.$/m);
}

function checkResult(copy, { identity, dropped }) {
  assert.deepEqual(readJson(copy, 'app-identity.json'), identity);
  for (const part of dropped) {
    assert.equal(existsSync(path.join(copy, 'apps', part)), false, `apps/${part} remains`);
    assert.deepEqual(filesWith(copy, TRACES[part]).filter((line) => !KEPT_LINES.includes(line)), []);
    assert.deepEqual(staleLockEntries(copy, part), []);
    assert.deepEqual(markedLinesLeft(copy, part), []);
  }
  // Fails when a leftover .expo/ would show as untracked.
  run(copy, 'git', ['check-ignore', '--quiet', '.expo/state.json']);
  if (dropped.includes('api')) checkWithoutApi(copy);
  checkLicense(copy);
  assert.equal(existsSync(path.join(copy, 'scripts')), false, 'an empty scripts/ remains');
  assert.equal(existsSync(path.join(copy, '.github/workflows/template.yml')), false);
  assert.deepEqual(filesWith(copy, /part:|end:part|test:setup|npm run setup|@clack|Template:|these \d+ cards/), []);
  assert.match(readFileSync(path.join(copy, 'CLAUDE.md'), 'utf8'), /^# /);
  assert.equal(readFileSync(path.join(copy, 'package-lock.json'), 'utf8').includes('@clack'), false);
}

/** With an ignored file in a dropped part, setup must change nothing until --delete-ignored. */
function setupOverIgnoredFiles(copy, { flags, dropped }) {
  const args = ['scripts/setup/setup.mjs', ...flags, '--yes'];
  if (dropped.length === 0) return run(copy, 'node', args);
  writeFileSync(path.join(copy, 'apps', dropped[0], 'local.db'), '');
  assert.throws(() => execFileSync('node', args, { cwd: copy, stdio: 'pipe' }), /--delete-ignored/);
  assert.equal(execFileSync('git', ['status', '--porcelain'], { cwd: copy }).toString(), '');
  run(copy, 'node', [...args, '--delete-ignored']);
}

for (const scenario of CASES) {
  test(scenario.name, (context) => {
    const copy = copyOfRepo();
    context.after(() => rmSync(copy, { recursive: true, force: true }));
    run(copy, 'npm', ['ci', '--no-audit', '--no-fund']);
    setupOverIgnoredFiles(copy, scenario);
    checkResult(copy, scenario);
    // Fails when the lockfile and the manifests disagree, as CI would.
    run(copy, 'npm', ['ci', '--dry-run', '--ignore-scripts']);
    for (const script of ['lint', 'typecheck', 'test']) run(copy, 'npm', ['run', script]);
  });
}

test('without installed dependencies, says what to run and changes nothing', (context) => {
  const copy = copyOfRepo();
  context.after(() => rmSync(copy, { recursive: true, force: true }));
  const { status, stderr } = spawnSync('node', ['scripts/setup/setup.mjs'], { cwd: copy, encoding: 'utf8' });
  assert.equal(status, 1);
  assert.equal(stderr, 'Run npm install first, then npm run setup.\n');
  assert.equal(uncommittedChanges(copy), '');
});
