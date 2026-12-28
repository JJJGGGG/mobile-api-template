// The root's own files, such as .claude/hooks/. Each workspace lints itself.
import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import base, { logicRules, sizeRules } from './eslint.config.base.mjs';

export default defineConfig(
  { ignores: ['apps/**', 'packages/**'] },
  ...base,
  {
    files: ['**/*.{js,mjs,cjs}'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
    rules: { ...logicRules, ...sizeRules },
  },
  // Long describe blocks are fine
  {
    files: ['**/*.test.mjs'],
    rules: { 'max-lines-per-function': 'off' },
  },
);
