/**
 * What a build variant needs from the Android build (docs/build-variants.md):
 *
 * - Gradle bundles the JavaScript again when BUILD_VARIANT changes. The bundling task's inputs are
 *   the source files and its own settings, so without this a release build can reuse the bundle of
 *   the previous variant. Expo also reads BUILD_VARIANT from the app's .env files, which Gradle's
 *   environment never shows, so their contents are inputs too.
 * - An e2e build installs next to the development build, with its own application id and URL
 *   schemes, so each link is answered by one app. Its release is named with "(E2E)" after the app's
 *   name, to tell the two apart on the phone.
 *
 * All of it is decided at build time, from BUILD_VARIANT, so switching needs no prebuild.
 *
 * Our own plugin because no maintained plugin covers this.
 */
const fs = require('node:fs');
const path = require('node:path');
const { AndroidConfig, XML, withAppBuildGradle, withFinalizedMod } = require('expo/config-plugins');

const E2E_ID_SUFFIX = '.e2e';
const E2E_SCHEME_SUFFIX = '-e2e';
const E2E_MANIFEST = 'src/e2e/AndroidManifest.xml';
const E2E_RES = 'src/e2e/res';
const E2E_NAME_SUFFIX = ' (E2E)';

const SNIPPET = `
// Added by plugins/with-build-variant.js: the bundle depends on BUILD_VARIANT and the .env files.
tasks.matching { it.name.startsWith("createBundle") && it.name.endsWith("JsAndAssets") }.configureEach {
    inputs.property("buildVariant", System.getenv("BUILD_VARIANT") ?: "")
    // The files Expo loads for a bundle; a missing one is fine.
    inputs.files([".env", ".env.local", ".env.production", ".env.production.local"].collect { "$rootDir/../$it" })
}
// An e2e build has its own id, and its release has its own name and URL schemes.
if (System.getenv("BUILD_VARIANT") == "e2e") {
    android {
        defaultConfig { applicationIdSuffix "${E2E_ID_SUFFIX}" }
        sourceSets {
            release {
                manifest.srcFile "${E2E_MANIFEST}"
                res.srcDirs += "${E2E_RES}"
            }
        }
    }
}
`;

/** Adds the snippet to the app's build.gradle, once. */
function addToBuildGradle(contents) {
  return contents.includes(SNIPPET) ? contents : `${contents}${SNIPPET}`;
}

/**
 * The manifest of an e2e release: the app's main activity, replaced by one whose schemes end in
 * -e2e. It is a whole second activity because Android's manifest merge can't rename a scheme.
 * The main manifest stays as it is, since Expo's CLI reads the development build's scheme there.
 */
function e2eManifest(manifest, scheme) {
  const activity = structuredClone(AndroidConfig.Manifest.getMainActivityOrThrow(manifest));
  const own = [scheme, `exp+${scheme}`];
  const data = (activity['intent-filter'] ?? []).flatMap((filter) => filter.data ?? []);
  const renamed = data.filter((entry) => own.includes(entry.$['android:scheme']));
  if (renamed.length === 0) throw new Error(`with-build-variant: the main activity has no "${scheme}" scheme.`);
  for (const entry of renamed) entry.$['android:scheme'] += E2E_SCHEME_SUFFIX;
  activity.$['tools:node'] = 'replace';
  return {
    manifest: {
      $: {
        'xmlns:android': 'http://schemas.android.com/apk/res/android',
        'xmlns:tools': 'http://schemas.android.com/tools',
      },
      application: [{ activity: [activity] }],
    },
  };
}

/** Writes the e2e manifest into the generated Android project, from its finished main manifest. */
async function writeE2eManifest(platformProjectRoot, scheme) {
  const { readAndroidManifestAsync, writeAndroidManifestAsync } = AndroidConfig.Manifest;
  const main = await readAndroidManifestAsync(path.join(platformProjectRoot, 'app/src/main/AndroidManifest.xml'));
  const target = path.join(platformProjectRoot, 'app', E2E_MANIFEST);
  await fs.promises.mkdir(path.dirname(target), { recursive: true });
  await writeAndroidManifestAsync(target, e2eManifest(main, scheme));
}

/** The app name of an e2e release, which overrides the one of the main resources. */
async function writeE2eName(platformProjectRoot, name) {
  const { buildResourceItem } = AndroidConfig.Resources;
  const item = buildResourceItem({ name: 'app_name', value: `${name}${E2E_NAME_SUFFIX}` });
  const target = path.join(platformProjectRoot, 'app', E2E_RES, 'values/strings.xml');
  await XML.writeXMLAsync({ path: target, xml: { resources: { string: [item] } } });
}

function withBuildVariant(config) {
  if (typeof config.scheme !== 'string') throw new Error('with-build-variant: app-identity.json needs one "scheme".');
  const { name, scheme } = config;
  const withGradle = withAppBuildGradle(config, (mod) => {
    if (mod.modResults.language !== 'groovy') throw new Error('with-build-variant: build.gradle must be Groovy.');
    mod.modResults.contents = addToBuildGradle(mod.modResults.contents);
    return mod;
  });
  // Finalized: after every other plugin has written the main manifest.
  return withFinalizedMod(withGradle, [
    'android',
    async (mod) => {
      await writeE2eManifest(mod.modRequest.platformProjectRoot, scheme);
      await writeE2eName(mod.modRequest.platformProjectRoot, name);
      return mod;
    },
  ]);
}

module.exports = withBuildVariant;
module.exports.addToBuildGradle = addToBuildGradle;
module.exports.writeE2eManifest = writeE2eManifest;
module.exports.writeE2eName = writeE2eName;
module.exports.SNIPPET = SNIPPET;
module.exports.E2E_ID_SUFFIX = E2E_ID_SUFFIX;
module.exports.E2E_SCHEME_SUFFIX = E2E_SCHEME_SUFFIX;
