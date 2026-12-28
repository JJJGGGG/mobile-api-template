// Build variants (docs/build-variants.md): per variant, real file → replacement, relative to the
// project root. Read by metro.config.js; variant-swaps.test.ts checks every entry.

// Added to every variant, so no variant lists it.
const SHARED_SWAPS = {
  'src/config/transport-policy.ts': 'variants/shared/transport-policy.ts',
};

const SWAPS = {
  dev: {
    'src/components/app/build-label.tsx': 'variants/dev/build-label.tsx',
    'src/components/app/showcase.tsx': 'variants/dev/showcase.tsx',
  },
  demo: {
    'src/config/env.ts': 'variants/shared/env.ts',
    'src/features/health/repository.ts': 'variants/demo/health-repository.ts',
    'src/components/app/build-label.tsx': 'variants/demo/build-label.tsx',
  },
  e2e: {
    'src/config/env.ts': 'variants/shared/env.ts',
    'src/features/health/repository.ts': 'variants/e2e/health-repository.ts',
    'src/components/app/build-label.tsx': 'variants/e2e/build-label.tsx',
  },
};

module.exports = { SHARED_SWAPS, SWAPS };
