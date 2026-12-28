// Learn more https://docs.expo.dev/guides/customizing-metro
const fs = require('node:fs');
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');
const { createVariantSwap } = require('./scripts/variant-resolver');
const { SHARED_SWAPS, SWAPS } = require('./scripts/variant-swaps');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Build variants (docs/build-variants.md); the swap table is in scripts/variant-swaps.js.
const swap = createVariantSwap({
  variant: process.env.BUILD_VARIANT,
  swaps: SWAPS,
  shared: SHARED_SWAPS,
  projectRoot: __dirname,
  fileExists: (relativePath) => fs.existsSync(path.join(__dirname, relativePath)),
});
// Without a variant the resolver is left untouched, so a normal build resolves as Expo does.
if (swap) {
  config.resolver.resolveRequest = (context, moduleName, platform) =>
    swap(context.resolveRequest(context, moduleName, platform), context.originModulePath);
}

module.exports = config;
