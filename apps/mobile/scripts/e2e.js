// The e2e build and its Maestro flows: `node scripts/e2e.js build|test`. They need the id and scheme
// of the e2e build, which the npm scripts and the flows can't read from app-identity.json.
const { spawnSync } = require('node:child_process');
const { e2eIdentity, readIdentity } = require('./identity');

const TASKS = {
  build: ({ appId }, extra) => ({
    command: 'expo',
    args: ['run:android', '--variant', 'release', '--no-bundler', '--app-id', appId, ...extra],
    env: { BUILD_VARIANT: 'e2e' },
  }),
  test: ({ appId, scheme }, extra) => ({
    command: 'maestro',
    args: ['test', '-e', `APP_ID=${appId}`, '-e', `SCHEME=${scheme}`, ...extra, '.maestro'],
    env: { MAESTRO_CLI_NO_ANALYTICS: '1' },
  }),
};

function e2eCommand(task, identity, extra = []) {
  if (!Object.hasOwn(TASKS, task)) throw new Error(`Name a task: ${Object.keys(TASKS).join(' or ')}.`);
  return TASKS[task](e2eIdentity(identity), extra);
}

function run([task, ...extra]) {
  const { command, args, env } = e2eCommand(task, readIdentity(), extra);
  const { status, error } = spawnSync(command, args, { stdio: 'inherit', env: { ...process.env, ...env } });
  if (error) throw error;
  process.exitCode = status ?? 1;
}

if (require.main === module) run(process.argv.slice(2));

module.exports = { e2eCommand };
