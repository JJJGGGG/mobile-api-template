import { expo } from '../app.json';
import { addVariantInput, SNIPPET } from './with-variant-input';

describe('with-variant-input', () => {
  it('is on in app.json', () => {
    expect(expo.plugins).toContain('./plugins/with-variant-input');
  });

  it('makes BUILD_VARIANT an input of the bundling tasks', () => {
    expect(SNIPPET).toContain('createBundle');
    expect(SNIPPET).toContain('inputs.property("buildVariant", System.getenv("BUILD_VARIANT") ?: "")');
    expect(addVariantInput('android {}\n')).toBe(`android {}\n${SNIPPET}`);
  });

  it('adds it once, also when run twice', () => {
    const once = addVariantInput('android {}\n');
    expect(addVariantInput(once)).toBe(once);
  });
});
