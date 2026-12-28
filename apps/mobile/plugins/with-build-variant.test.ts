import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expo } from '../app.json';
import withBuildVariant, { addToBuildGradle, SNIPPET, writeE2eManifest, writeE2eName } from './with-build-variant';

const mainManifest = `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <queries><intent><data android:scheme="https"/></intent></queries>
  <application android:name=".MainApplication">
    <activity android:name=".MainActivity" android:exported="true">
      <intent-filter>
        <action android:name="android.intent.action.VIEW"/>
        <data android:scheme="myapp"/>
        <data android:scheme="exp+myapp"/>
      </intent-filter>
    </activity>
  </application>
</manifest>`;

const projects: string[] = [];
afterAll(() => projects.forEach((root) => rmSync(root, { recursive: true, force: true })));

function androidProject() {
  const root = mkdtempSync(path.join(tmpdir(), 'android-'));
  projects.push(root);
  mkdirSync(path.join(root, 'app/src/main'), { recursive: true });
  writeFileSync(path.join(root, 'app/src/main/AndroidManifest.xml'), mainManifest);
  return root;
}

const read = (root: string, file: string) => readFileSync(path.join(root, 'app/src', file, 'AndroidManifest.xml'), 'utf8');
const schemes = (manifest: string) => [...manifest.matchAll(/android:scheme="([^"]+)"/g)].map((match) => match[1]);

describe('with-build-variant', () => {
  it('is on in app.json', () => {
    expect(expo.plugins).toContain('./plugins/with-build-variant');
  });

  it('needs one scheme in app.json', () => {
    const config = { name: 'MyApp', slug: 'myapp', scheme: ['one', 'two'] };
    expect(() => withBuildVariant(config)).toThrow('needs one "scheme"');
  });

  it('sets up both the Gradle file and the finished project', () => {
    const { mods } = withBuildVariant({ name: 'MyApp', slug: 'myapp', scheme: 'myapp' }) as { mods?: { android?: object } };
    expect(Object.keys(mods?.android ?? {}).sort()).toEqual(['appBuildGradle', 'finalized']);
  });

  it('makes BUILD_VARIANT an input of the bundling tasks', () => {
    expect(SNIPPET).toContain('createBundle');
    expect(SNIPPET).toContain('inputs.property("buildVariant", System.getenv("BUILD_VARIANT") ?: "")');
    expect(addToBuildGradle('android {}\n')).toBe(`android {}\n${SNIPPET}`);
  });

  // Expo reads BUILD_VARIANT from these too, and Gradle's environment never shows it.
  it('makes the .env files a release loads inputs of the bundling tasks', () => {
    expect(SNIPPET).toContain('inputs.files([".env", ".env.local", ".env.production", ".env.production.local"]');
    expect(SNIPPET).toContain('"$rootDir/../$it"');
  });

  it('gives only an e2e build its id suffix, and its release its manifest and name', () => {
    const e2eOnly = SNIPPET.split('if (System.getenv("BUILD_VARIANT") == "e2e") {')[1];
    expect(e2eOnly).toContain('defaultConfig { applicationIdSuffix ".e2e" }');
    expect(e2eOnly).toContain('manifest.srcFile "src/e2e/AndroidManifest.xml"');
    expect(e2eOnly).toContain('res.srcDirs += "src/e2e/res"');
    expect(SNIPPET.match(/applicationIdSuffix|srcFile|srcDirs/g)).toHaveLength(3);
  });

  it('adds it once, also when run twice', () => {
    const once = addToBuildGradle('android {}\n');
    expect(addToBuildGradle(once)).toBe(once);
  });

  it('writes an e2e manifest that replaces the main activity, with -e2e schemes only', async () => {
    const root = androidProject();
    await writeE2eManifest(root, 'myapp');
    const e2e = read(root, 'e2e');
    expect(schemes(e2e)).toEqual(['myapp-e2e', 'exp+myapp-e2e']);
    expect(e2e).toContain('tools:node="replace"');
    expect(e2e).toContain('android:name=".MainActivity"');
    expect(e2e).toContain('android:exported="true"');
  });

  it('leaves the main manifest as it was', async () => {
    const root = androidProject();
    await writeE2eManifest(root, 'myapp');
    expect(read(root, 'main')).toBe(mainManifest);
  });

  it("names an e2e release after the app, with (E2E), escaped for Android", async () => {
    const root = androidProject();
    await writeE2eName(root, "Joe's App");
    const strings = readFileSync(path.join(root, 'app/src/e2e/res/values/strings.xml'), 'utf8');
    expect(strings).toContain(`<string name="app_name">Joe\\'s App (E2E)</string>`);
  });

  it('fails when the main activity lacks the scheme, instead of sharing it', async () => {
    await expect(writeE2eManifest(androidProject(), 'other')).rejects.toThrow('no "other" scheme');
  });
});
