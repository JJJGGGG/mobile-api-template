/**
 * Makes Gradle bundle the JavaScript again when BUILD_VARIANT changes (docs/build-variants.md). The
 * bundling task's inputs are the source files and its own settings, so without this a release build
 * can reuse the bundle of the previous variant. Expo also reads BUILD_VARIANT from the app's .env
 * files, which Gradle's environment never shows, so their contents are inputs too.
 *
 * Our own plugin because no maintained plugin covers this.
 */
const { withAppBuildGradle } = require('expo/config-plugins');

const SNIPPET = `
// Added by plugins/with-variant-input.js: the bundle depends on BUILD_VARIANT and the .env files.
tasks.matching { it.name.startsWith("createBundle") && it.name.endsWith("JsAndAssets") }.configureEach {
    inputs.property("buildVariant", System.getenv("BUILD_VARIANT") ?: "")
    // The files Expo loads for a bundle; a missing one is fine.
    inputs.files([".env", ".env.local", ".env.production", ".env.production.local"].collect { "$rootDir/../$it" })
}
`;

/** Adds the input to the app's build.gradle, once. */
function addVariantInput(contents) {
  return contents.includes(SNIPPET) ? contents : `${contents}${SNIPPET}`;
}

function withVariantInput(config) {
  return withAppBuildGradle(config, (mod) => {
    if (mod.modResults.language !== 'groovy') throw new Error('with-variant-input: build.gradle must be Groovy.');
    mod.modResults.contents = addVariantInput(mod.modResults.contents);
    return mod;
  });
}

module.exports = withVariantInput;
module.exports.addVariantInput = addVariantInput;
module.exports.SNIPPET = SNIPPET;
