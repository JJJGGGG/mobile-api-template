// Runs the esbuild bundle the way production does: main.mjs from a folder with no node_modules,
// in a clean environment. A missing @Inject, an unbundled dependency or a CJS/ESM mix-up only
// shows up here, not in the unit tests, which load the TypeScript sources.
import { type ChildProcess, spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bundleOptions } from '../scripts/bundle.mjs';
import { testEnv } from './helpers/create-test-app';

let bundleDir = '';
const running: ChildProcess[] = [];

beforeAll(async () => {
  bundleDir = await mkdtemp(join(tmpdir(), 'api-bundle-'));
  await build({
    ...bundleOptions({ entryPoints: { main: resolve('src/main.ts') }, outdir: bundleDir }),
    logLevel: 'silent',
  });
}, 60_000);

afterAll(async () => {
  for (const child of running) child.kill();
  await rm(bundleDir, { recursive: true, force: true });
});

function start(env: Record<string, string>) {
  const child = spawn(process.execPath, [join(bundleDir, 'main.mjs')], { cwd: bundleDir, env });
  running.push(child);
  let output = '';
  child.stdout.on('data', (chunk: Buffer) => (output += chunk.toString()));
  child.stderr.on('data', (chunk: Buffer) => (output += chunk.toString()));
  const exited = new Promise<number | null>((done) => child.on('exit', done));
  return { output: () => output, exited };
}

async function freePort(): Promise<number> {
  const server = net.createServer();
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const { port } = server.address() as net.AddressInfo;
  await new Promise((done) => server.close(done));
  return port;
}

async function startServer() {
  const port = await freePort();
  const server = start({ ...testEnv, PORT: String(port) });
  const url = `http://127.0.0.1:${port}`;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const up = await fetch(`${url}/health/live`).then((response) => response.ok, () => false);
    if (up) return { ...server, url };
    await new Promise((done) => setTimeout(done, 100));
  }
  throw new Error(`main.mjs did not start:\n${server.output()}`);
}

describe('main.mjs', () => {
  it('starts without a database: live answers 200 and ready answers 503', async () => {
    const { url } = await startServer();
    const live = await fetch(`${url}/health/live`);
    const ready = await fetch(`${url}/health/ready`);
    expect([live.status, ready.status]).toEqual([200, 503]);
    expect(await ready.json()).toMatchObject({ checks: { database: 'error' } });
  }, 30_000);

  it('refuses to start without its variables, and names them', async () => {
    const run = start({});
    expect(await run.exited).not.toBe(0);
    for (const name of ['NODE_ENV', 'DB_HOST', 'DB_SSL']) expect(run.output()).toContain(name);
  });
});
