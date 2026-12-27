import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expo } from '../app.json';
import { pointToRules, RULES_XML, writeRules } from './with-no-device-transfer';

const manifest = (attributes: Record<string, string> = {}) => ({
  manifest: { application: [{ $: { 'android:name': '.MainApplication', ...attributes } }] },
});

const sectionOf = (tag: string) => RULES_XML.split(`<${tag}>`)[1]?.split(`</${tag}>`)[0] ?? '';

describe('with-no-device-transfer', () => {
  // Without both settings, one kind of copy stays on.
  it('is on in app.json, with Android backup off', () => {
    expect(expo.android.allowBackup).toBe(false);
    expect(expo.plugins).toContain('./plugins/with-no-device-transfer');
  });

  it.each(['cloud-backup', 'device-transfer'])('excludes every storage domain from %s', (tag) => {
    const excluded = [...sectionOf(tag).matchAll(/<exclude domain="(\w+)" path="\." \/>/g)].map((match) => match[1]);
    expect(excluded.sort()).toEqual(
      ['database', 'device_database', 'device_file', 'device_root', 'device_sharedpref', 'external', 'file', 'root', 'sharedpref'],
    );
    expect(sectionOf(tag)).not.toContain('<include');
  });

  it('points the application at the rules, also when run twice', () => {
    const changed = pointToRules(pointToRules(manifest()));
    expect(changed.manifest.application[0]?.$).toMatchObject({ 'android:dataExtractionRules': '@xml/no_device_transfer' });
  });

  it('writes the rules where the manifest looks for them', async () => {
    const root = mkdtempSync(path.join(tmpdir(), 'rules-'));
    try {
      await writeRules(root);
      expect(readFileSync(path.join(root, 'app/src/main/res/xml/no_device_transfer.xml'), 'utf8')).toBe(RULES_XML);
    } finally {
      rmSync(root, { recursive: true });
    }
  });

  it('refuses to replace rules that something else set', () => {
    expect(() => pointToRules(manifest({ 'android:dataExtractionRules': '@xml/other' }))).toThrow('@xml/other');
  });
});
