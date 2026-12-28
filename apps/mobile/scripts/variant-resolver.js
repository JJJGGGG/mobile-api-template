// Build variants (docs/build-variants.md): swaps a resolved module for its variant's replacement.
// Pure (no Metro, no env, no fs), so metro.config.js stays thin and the rules are unit-tested.
const path = require('node:path');

// The only places a variant may replace a file.
const SWAP_TARGETS = [/^src\/config\//, /^src\/features\/[^/]+\/repository\.ts$/, /^src\/components\/app\//];
const SHARED_FOLDER = 'variants/shared/';

const toPosix = (filePath) => filePath.split(path.sep).join('/');

function problemWith({ variant, real, replacement, fileExists }) {
  if (!SWAP_TARGETS.some((target) => target.test(real))) {
    return `${real} is not in a folder that a variant may replace`;
  }
  if (![`variants/${variant}/`, SHARED_FOLDER].some((folder) => replacement.startsWith(folder))) {
    return `replacement ${replacement} must live in variants/${variant}/ or ${SHARED_FOLDER}`;
  }
  if (!fileExists(real) || !fileExists(replacement)) return `swap ${real} → ${replacement} names a missing file`;
  return undefined;
}

/** The variant's full table: its own swaps plus the ones every variant gets. */
function tableFor({ variant, swaps, shared }) {
  if (!Object.hasOwn(swaps, variant)) {
    throw new Error(`Unknown BUILD_VARIANT "${variant}". Known variants: ${Object.keys(swaps).join(', ')}.`);
  }
  const repeated = Object.keys(swaps[variant]).find((real) => Object.hasOwn(shared, real));
  if (repeated) throw new Error(`BUILD_VARIANT "${variant}": ${repeated} is already swapped for every variant.`);
  return { ...shared, ...swaps[variant] };
}

/**
 * Returns `swap(resolution, originModulePath)`, which maps Metro's normal resolution of a request
 * to the variant's replacement when the resolved file is in the variant's table, or null when no
 * variant is set. `swaps` maps each variant to { 'src/…/real.ts': 'variants/<name>/real.ts' },
 * relative to `projectRoot`, and `shared` holds the swaps of every variant. `fileExists` takes such
 * a relative path. An unknown variant or a bad table throws.
 */
function createVariantSwap({ variant, swaps, shared = {}, projectRoot, fileExists }) {
  if (!variant) return null;
  const table = tableFor({ variant, swaps, shared });
  for (const [real, replacement] of Object.entries(table)) {
    const problem = problemWith({ variant, real, replacement, fileExists });
    if (problem) throw new Error(`BUILD_VARIANT "${variant}": ${problem}.`);
  }
  const relative = (filePath) => toPosix(path.relative(projectRoot, filePath));

  return (resolution, originModulePath) => {
    if (resolution.type !== 'sourceFile') return resolution;
    const real = relative(resolution.filePath);
    if (!Object.hasOwn(table, real)) return resolution;
    // From a variant file the request would be swapped too; only `import type` is allowed there.
    const origin = relative(originModulePath);
    if (origin.startsWith('variants/')) {
      throw new Error(`${origin} imports ${real}, which this variant replaces. Use import type only.`);
    }
    return { type: 'sourceFile', filePath: path.join(projectRoot, table[real]) };
  };
}

module.exports = { createVariantSwap };
