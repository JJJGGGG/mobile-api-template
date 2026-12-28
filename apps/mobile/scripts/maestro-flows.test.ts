import fs from 'node:fs';
import path from 'node:path';
import { expo } from '../app.json';
import { E2E_ID_SUFFIX, E2E_SCHEME_SUFFIX } from '../plugins/with-build-variant';
import packageJson from '../package.json';
import { en } from '../src/i18n/en';
import { healthStates } from '../variants/e2e/state';

const folder = path.join(__dirname, '../.maestro');
const flows = fs.readdirSync(folder).map((file) => [file, fs.readFileSync(path.join(folder, file), 'utf8')] as const);

const strings = (group: object): string[] =>
  Object.values(group).flatMap((value: string | object) => (typeof value === 'string' ? [value] : strings(value)));
const shown = [...strings(en), ...Object.values(healthStates), 'E2E'];

describe('the android:e2e script', () => {
  it('opens the id that the build gets', () => {
    expect(packageJson.scripts['android:e2e']).toContain(`--app-id ${expo.android.package}${E2E_ID_SUFFIX}`);
  });
});

// Maestro is not installed by npm, so this catches a flow that the app's copy left behind.
describe.each(flows)('the Maestro flow %s', (_file, flow) => {
  it('drives the e2e build', () => {
    expect(flow).toContain(`appId: ${expo.android.package}${E2E_ID_SUFFIX}\n`);
  });

  it('opens links only with the e2e scheme', () => {
    const links = [...flow.matchAll(/openLink: *(.*)$/gm)].map((match) => match[1] ?? '');
    expect(links.filter((link) => !link.startsWith(`"${expo.scheme}${E2E_SCHEME_SUFFIX}:`))).toEqual([]);
  });

  it('names only text that the e2e build shows', () => {
    // The inline value of every key that selects by text; a key with a block under it has none.
    const keys = 'assertVisible|assertNotVisible|tapOn|text|element|below|above|leftOf|rightOf|visible|notVisible';
    const values = [...flow.matchAll(new RegExp(`(?<!\\w)(?:${keys}): *(\\S.*)$`, 'gm'))].map((match) => match[1] ?? '');
    expect(values.length).toBeGreaterThan(0);
    // Double-quoted only, or a selector would slip past the check below.
    expect(values.filter((value) => !/^"[^"]+"$/.test(value))).toEqual([]);
    expect(shown).toEqual(expect.arrayContaining(values.map((value) => value.slice(1, -1))));
  });
});
