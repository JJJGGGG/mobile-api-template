import fs from 'node:fs';
import path from 'node:path';
import { createVariantSwap } from './variant-resolver';
import { SHARED_SWAPS, SWAPS } from './variant-swaps';

const projectRoot = path.join(__dirname, '..');
const fileExists = (relativePath: string) => fs.existsSync(path.join(projectRoot, relativePath));
const load = (relativePath: string): Record<string, unknown> => require(path.join(projectRoot, relativePath));

const variants = Object.keys(SWAPS);
const entries = [SHARED_SWAPS, ...Object.values(SWAPS)].flatMap((table) => Object.entries<string>(table));

const variantFiles = fs
  .readdirSync(path.join(projectRoot, 'variants'), { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.tsx?$/.test(file) && !file.includes('.test.'));

// Also the files a replacement imports: check:release only finds the code that carries a marker.
describe.each(variantFiles)('variants/%s', (file) => {
  it("carries its folder's marker", () => {
    const folder = file.split(path.sep)[0] ?? '';
    const source = fs.readFileSync(path.join(projectRoot, 'variants', file), 'utf8');
    expect(source).toContain(`export const BUILD_VARIANT_MARKER = '__BUILD_VARIANT_${folder.toUpperCase()}__';`);
  });
});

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
});
