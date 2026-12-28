import { createVariantSwap } from './variant-resolver';

const projectRoot = '/project';
const real = 'src/config/real.ts';
const replacement = 'variants/demo/real.ts';
const shared = { 'src/config/transport-policy.ts': 'variants/shared/transport-policy.ts' };
const fileExists = () => true;
const sourceFile = (filePath: string) => ({ type: 'sourceFile', filePath });
const origin = '/project/src/features/health/hooks.ts';

function demoSwap(table: Record<string, string> = { [real]: replacement }, exists: (path: string) => boolean = fileExists) {
  const swap = createVariantSwap({ variant: 'demo', swaps: { demo: table }, shared, projectRoot, fileExists: exists });
  if (!swap) throw new Error('expected a swap for demo');
  return swap;
}

describe('createVariantSwap', () => {
  it('swaps a resolved file that is in the variant table', () => {
    expect(demoSwap()(sourceFile(`/project/${real}`), origin)).toEqual(sourceFile(`/project/${replacement}`));
  });

  it('applies the shared swaps to a variant that lists nothing', () => {
    expect(demoSwap({})(sourceFile('/project/src/config/transport-policy.ts'), origin)).toEqual(
      sourceFile('/project/variants/shared/transport-policy.ts'),
    );
  });

  it('leaves files outside the table and non-source resolutions unchanged', () => {
    const swap = demoSwap();
    const other = sourceFile('/project/src/config/other.ts');
    const asset = { type: 'assetFiles', filePaths: [`/project/${real}`] };
    expect(swap(other, origin)).toBe(other);
    expect(swap(asset, origin)).toBe(asset);
  });

  it('returns null without a variant, even with shared swaps', () => {
    for (const variant of [undefined, '']) {
      expect(createVariantSwap({ variant, swaps: {}, shared, projectRoot, fileExists })).toBeNull();
    }
  });

  it('throws on an unknown variant, including inherited object keys', () => {
    for (const variant of ['nope', 'constructor']) {
      expect(() => createVariantSwap({ variant, swaps: { demo: {} }, projectRoot, fileExists })).toThrow(
        `Unknown BUILD_VARIANT "${variant}"`,
      );
    }
  });

  it('throws when a variant file imports a module the variant replaces', () => {
    expect(() => demoSwap()(sourceFile(`/project/${real}`), `/project/${replacement}`)).toThrow(
      `${replacement} imports ${real}, which this variant replaces`,
    );
  });

  it.each(['src/config/env.ts', 'src/features/health/repository.ts', 'src/components/app/slot.tsx'])(
    'allows a swap of %s',
    (target) => {
      expect(() => demoSwap({ [target]: replacement })).not.toThrow();
    },
  );

  it.each(['src/features/health/service.ts', 'src/features/health/repository.fake.ts', 'src/app/index.tsx', 'src/api/client.ts'])(
    'rejects a swap of %s',
    (target) => {
      expect(() => demoSwap({ [target]: replacement })).toThrow('not in a folder that a variant may replace');
    },
  );

  it("rejects a replacement outside the variant's and the shared folder", () => {
    expect(() => demoSwap({ [real]: 'variants/e2e/real.ts' })).toThrow('must live in variants/demo/');
    expect(() => demoSwap({ [real]: 'src/config/other.ts' })).toThrow('must live in variants/demo/');
  });

  it('rejects a swap that names a missing file', () => {
    for (const missing of [real, replacement]) {
      expect(() => demoSwap({ [real]: replacement }, (path) => path !== missing)).toThrow('names a missing file');
    }
  });

  it('rejects a variant that lists a shared swap', () => {
    expect(() => demoSwap({ 'src/config/transport-policy.ts': replacement })).toThrow('already swapped for every variant');
  });
});
