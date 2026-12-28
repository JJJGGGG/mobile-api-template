// Build variants (docs/build-variants.md): per variant, real file → replacement, relative to the
// project root. Read by metro.config.js; variant-swaps.test.ts checks every entry.

// Added to every variant, so no variant lists it.
const SHARED_SWAPS = {
  'src/config/transport-policy.ts': 'variants/shared/transport-policy.ts',
};

const SWAPS = {
  dev: {},
};

module.exports = { SHARED_SWAPS, SWAPS };
