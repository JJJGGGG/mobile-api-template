import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const script = path.join(__dirname, 'check-release-bundle.sh');
const folders: string[] = [];

afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

function exportWith(files: Record<string, string>) {
  const folder = mkdtempSync(path.join(tmpdir(), 'export-'));
  folders.push(folder);
  for (const [name, content] of Object.entries(files)) writeFileSync(path.join(folder, name), content);
  return folder;
}

const check = (args: string[], env: Record<string, string> = {}) =>
  spawnSync('bash', [script, ...args], { encoding: 'utf8', env: { ...process.env, BUILD_VARIANT: '', ...env } });

describe('check-release-bundle.sh', () => {
  it('passes an export without markers', () => {
    expect(check([exportWith({ 'entry.js': 'var a = 1;' })]).status).toBe(0);
  });

  it.each(['SHARED', 'DEV', 'DEMO', 'E2E', 'E2E-SLOW'])('fails an export with the %s marker', (name) => {
    const result = check([exportWith({ 'entry.js': `var a = "__BUILD_VARIANT_${name}__";` })]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('build variant code is in the bundle');
  });

  it('fails an export with no bundle, which would prove nothing', () => {
    const result = check([exportWith({ 'metadata.json': '{}' })]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('no bundle found');
  });

  it('refuses to export while BUILD_VARIANT is set', () => {
    const result = check([], { BUILD_VARIANT: 'dev' });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('unset BUILD_VARIANT');
  });
});
