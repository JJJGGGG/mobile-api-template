/**
 * Keeps the app's data out of Android's device-to-device transfer. `android.allowBackup: false` in
 * app.json turns cloud backup off, but from Android 12 a phone-to-phone transfer can still copy the
 * app's data unless its data extraction rules exclude it.
 *
 * Our own plugin because no maintained one does this (searched npm, 2026-12-27).
 *
 * Another plugin that sets the same attribute, such as expo-secure-store's, conflicts with this one:
 * turn that plugin's backup option off.
 */
const fs = require('node:fs');
const path = require('node:path');
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const RULES_NAME = 'no_device_transfer';
const RULES_REFERENCE = `@xml/${RULES_NAME}`;

// Every place an app can keep data, including the storage that is readable before the first unlock.
const DOMAINS = ['root', 'file', 'database', 'sharedpref', 'external'];
const ALL_DOMAINS = [...DOMAINS, ...['root', 'file', 'database', 'sharedpref'].map((domain) => `device_${domain}`)];

const section = (tag) =>
  [`  <${tag}>`, ...ALL_DOMAINS.map((domain) => `    <exclude domain="${domain}" path="." />`), `  </${tag}>`].join('\n');

const RULES_XML = `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
${section('cloud-backup')}
${section('device-transfer')}
</data-extraction-rules>
`;

/** Points the manifest's application at the rules. Throws rather than replace other rules. */
function pointToRules(manifest) {
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
  const current = application.$['android:dataExtractionRules'];
  if (current && current !== RULES_REFERENCE) {
    throw new Error(`with-no-device-transfer: the manifest already has the data extraction rules ${current}.`);
  }
  application.$['android:dataExtractionRules'] = RULES_REFERENCE;
  return manifest;
}

/** Writes the rules into the generated Android project, under the name the manifest points at. */
async function writeRules(platformProjectRoot) {
  const folder = path.join(platformProjectRoot, 'app/src/main/res/xml');
  await fs.promises.mkdir(folder, { recursive: true });
  await fs.promises.writeFile(path.join(folder, `${RULES_NAME}.xml`), RULES_XML);
}

function withNoDeviceTransfer(config) {
  const withManifest = withAndroidManifest(config, (mod) => {
    mod.modResults = pointToRules(mod.modResults);
    return mod;
  });
  return withDangerousMod(withManifest, [
    'android',
    async (mod) => {
      await writeRules(mod.modRequest.platformProjectRoot);
      return mod;
    },
  ]);
}

module.exports = withNoDeviceTransfer;
module.exports.pointToRules = pointToRules;
module.exports.writeRules = writeRules;
module.exports.RULES_XML = RULES_XML;
