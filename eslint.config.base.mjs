// Shared ESLint base. Each workspace's eslint.config.mjs spreads it and adds its own rules.
// Rules that catch bugs or bound size are errors; style rules are warnings.
import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

const sourceFiles = ['**/*.{ts,tsx}'];
const testFiles = ['**/*.{test,spec}.{ts,tsx}'];

export default defineConfig(
  {
    files: sourceFiles,
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    rules: {
      eqeqeq: ['error', 'always'],
      '@typescript-eslint/consistent-type-imports': 'warn',
    },
  },

  // Size and complexity for logic
  {
    files: sourceFiles,
    rules: {
      complexity: ['error', 8],
      'max-depth': ['error', 3],
      'max-params': ['error', 4],
      'max-lines-per-function': ['error', { max: 40, skipBlankLines: true, skipComments: true }],
    },
  },

  // Long describe blocks are fine
  {
    files: testFiles,
    rules: { 'max-lines-per-function': 'off' },
  },
);
