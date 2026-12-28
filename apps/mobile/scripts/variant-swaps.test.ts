import fs from 'node:fs';
import path from 'node:path';
import { createVariantSwap } from './variant-resolver';
import { SHARED_SWAPS, SWAPS } from './variant-swaps';

const projectRoot = path.join(__dirname, '..');
const fileExists = (relativePath: string) => fs.existsSync(path.join(projectRoot, relativePath));
const load = (relativePath: string): Record<string, unknown> => require(path.join(projectRoot, relativePath));

const variants = Object.keys(SWAPS);
const entries = [SHARED_SWAPS, ...Object.values(SWAPS)].flatMap((table) => Object.entries<string>(table));

describe('the shared transport policy', () => {
  it('allows plain http', () => {
    expect(load(SHARED_SWAPS['src/config/transport-policy.ts']).allowsHttp).toBe(true);
  });
});

describe.each(variants)('SWAPS.%s', (variant) => {
  it('passes the resolver checks Metro runs at startup', () => {
    expect(() =>
      createVariantSwap({ variant, swaps: SWAPS, shared: SHARED_SWAPS, projectRoot, fileExists }),
    ).not.toThrow();
  });
});

describe.each(entries)('the swap of %s for %s', (real, replacement) => {
  it('exports everything the real module does', () => {
    expect(Object.keys(load(replacement))).toEqual(expect.arrayContaining(Object.keys(load(real))));
  });

  it("carries its folder's marker, which check:release looks for", () => {
    const folder = replacement.split('/')[1] ?? '';
    expect(load(replacement).BUILD_VARIANT_MARKER).toBe(`__BUILD_VARIANT_${folder.toUpperCase()}__`);
  });
});
