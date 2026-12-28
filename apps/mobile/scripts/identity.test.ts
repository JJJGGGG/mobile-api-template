import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import appJson from '../app.json';
import appConfig from '../app.config';
import { e2eIdentity, readIdentity } from './identity';

const sample = { displayName: 'Sample App', slug: 'sample-app', scheme: 'sample', appId: 'org.sample.app' };

describe('readIdentity', () => {
  // Stryker runs the tests on a copy of the app, two folders deeper.
  it('finds the file in a parent folder', () => {
    const root = mkdtempSync(path.join(tmpdir(), 'identity-'));
    const nested = path.join(root, 'apps/mobile/.stryker-tmp/sandbox');
    mkdirSync(nested, { recursive: true });
    writeFileSync(path.join(root, 'app-identity.json'), JSON.stringify(sample));
    expect(readIdentity(nested)).toEqual(sample);
    rmSync(root, { recursive: true, force: true });
  });

  it('fails when no folder above holds it', () => {
    expect(() => readIdentity(path.parse(__dirname).root)).toThrow('app-identity.json');
  });
});

describe('e2eIdentity', () => {
  it('derives the id and scheme of the e2e build', () => {
    expect(e2eIdentity(sample)).toEqual({ appId: 'org.sample.app.e2e', scheme: 'sample-e2e' });
  });
});

describe('app.config.js', () => {
  it('lays the identity over app.json and keeps the rest', () => {
    const identity = readIdentity();
    const config = appConfig({ config: appJson.expo });
    expect(config).toMatchObject({
      name: identity.displayName,
      slug: identity.slug,
      scheme: identity.scheme,
      ios: { bundleIdentifier: identity.appId },
      android: { package: identity.appId, allowBackup: false },
    });
    expect(config.plugins).toBe(appJson.expo.plugins);
  });
});
