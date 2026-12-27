// Contracts are pure TypeScript: zod and relative imports only, no Node or
// browser globals. See .claude/rules/contracts.md.
import { defineConfig } from 'eslint/config';
import base from '../../eslint.config.base.mjs';

// Allows relative paths and the packages named here; everything else is an error.
const onlyImports = (packages) => ({
  'no-restricted-imports': [
    'error',
    {
      patterns: [
        {
          regex: `^(?!\\.{1,2}/|(${packages.join('|')})$)`,
          message: 'packages/contracts may import only zod and relative paths.',
        },
      ],
    },
  ],
});

export default defineConfig(
  ...base,
  { files: ['**/*.{ts,tsx}'], rules: onlyImports(['zod']) },
  { files: ['**/*.{test,spec}.{ts,tsx}'], rules: onlyImports(['zod', 'vitest']) },
  { ignores: ['eslint.config.mjs'] },
);
