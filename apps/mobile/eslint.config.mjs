// The shared base plus Expo's rules (https://docs.expo.dev/guides/using-eslint/) and the app's
// architecture (.claude/rules/mobile-architecture.md).
import { defineConfig } from 'eslint/config';
import expoConfig from 'eslint-config-expo/flat.js';
import boundaries from 'eslint-plugin-boundaries';
import base from '../../eslint.config.base.mjs';
import lintBans from './scripts/lint-bans.js';

const { EXTERNAL_LINKS_WRAPPER, VARIANT_VALUE_IMPORTS, buildFlagBans, colorBans, forwardedHrefBans, hrefBans } = lintBans;
const { linkingBans, networkBans, networkGlobals, routerBans, stackBans, tokenBans, uiBans } = lintBans;

// Which features each feature may import, through their index.ts or model.ts. Keep it one-way:
// { orders: ['users'] } lets orders import users.
const featureDependencies = {};

// Import patterns for no-restricted-imports, each in relative and `@/` alias form.
const apiAccess = ['**/api', '**/api/*', '@/api', '@/api/*'];
const componentFiles = ['@/components/**', '@/features/*/components/**', '**/src/components/**', '**/src/features/*/components/**'];
const reactAndNative = [
  'react',
  'react-native',
  'react-native-*',
  '@react-native-*/*',
  'expo',
  'expo-*',
  '@expo/*',
  '@tanstack/*',
];
const appHooks = ['**/hooks/*', '@/hooks/*'];
const i18n = ['**/i18n', '**/i18n/*', '@/i18n', '@/i18n/*'];
const platformAdapters = '^(\\.\\.?/|@/)(.*/)?utils/';
// A file of the same feature, seen from the feature root
const sibling = (...files) => files.flatMap((file) => [`./${file}`, `@/features/*/${file}`]);
// A file of the same feature, seen from components/ at any depth
const fromComponents = (...files) => `^((\\.\\./)+|@/features/[^/]+/)(${files.join('|')})$`;

const ban = (group, message) => ({ group, message });
const banRegex = (regex, message) => ({ regex, message });

const themeColors = ban(['**/theme/colors', '@/theme/colors'], 'Read colors through useTokens() from @/theme.');

// Flat config replaces a rule's options per file instead of merging them, so every block lists all
// its patterns.
const restrict = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns: [themeColors, ...patterns] }],
});

const API_ONLY_IN_REPOSITORY = 'Only repository.ts imports api/.';
const COMPONENT_TESTS_NEXT_TO_COMPONENT =
  'Component tests live next to the component; __tests__/ is for screen-level flows that render routes.';
const noApi = ban(apiAccess, API_ONLY_IN_REPOSITORY);
const tests = ['**/*.test.ts', '**/*.test.tsx'];
const noClientHook = {
  group: ['**/hooks/api-client', '@/hooks/api-client'],
  importNames: ['useApiClient'],
  message: 'UI gets data through the feature hooks, never from the API client.',
};
const noTanstack = ban(['@tanstack/*'], 'Components get data through the feature hooks.');
const CLIENT = 'src/api/client.ts';
const restrictSyntaxInLayouts = (...selectors) => ({
  'no-restricted-syntax': ['error', ...selectors],
});
// Everywhere but in layouts, expo-router's Stack is banned too
const restrictSyntax = (...selectors) => restrictSyntaxInLayouts(...stackBans, ...selectors);

// Folders by type. First match wins, so specific paths come first.
const elements = [
  { type: 'app', pattern: 'src/app' },
  { type: 'feature', pattern: 'src/features/*', capture: ['feature'] },
  { type: 'domain', pattern: 'src/domain' },
  { type: 'ui', pattern: 'src/components/ui' },
  { type: 'app-ui', pattern: 'src/components/app' },
  { type: 'providers', pattern: 'src/hooks' },
  { type: 'api', pattern: 'src/api' },
  { type: 'utils', pattern: 'src/utils' },
  { type: 'support', pattern: 'src/theme' },
  { type: 'i18n', pattern: 'src/i18n' },
  { type: 'support', pattern: 'src/config' },
];

const ofType = (...types) => types.map((t) => ({ element: { type: t } }));
// i18n is allowed wherever support is, except in app components, which take translated text as props
const supportTypes = ['support', 'i18n'];
const sharedForFeatures = ofType('api', 'ui', 'app-ui', 'providers', 'utils', ...supportTypes);
const policy = (from, allow) => ({ from, allow: { to: allow } });

// Who may import whom. Anything not listed is an error.
const policies = [
  // domain/ is the shared kernel: every element may import it
  policy(ofType(...new Set(elements.map((e) => e.type))), ofType('domain')),
  policy(ofType('app'), ofType('feature', 'ui', 'app-ui', 'providers', 'utils', ...supportTypes)),
  policy(ofType('feature'), sharedForFeatures),
  ...Object.entries(featureDependencies).map(([feature, dependencies]) =>
    policy(
      [{ element: { type: 'feature', captured: { feature } } }],
      dependencies.map((name) => ({ element: { type: 'feature', captured: { feature: name } } })),
    ),
  ),
  policy(ofType('ui'), ofType(...supportTypes)),
  policy(ofType('app-ui'), ofType('ui', 'support')),
  policy(ofType('providers'), ofType('api', ...supportTypes, 'utils')),
  policy(ofType('api'), ofType(...supportTypes, 'utils')),
  policy(ofType('utils'), ofType(...supportTypes)),
  policy(ofType('support'), ofType('support')), // theme and config stay strict: no i18n
  policy(ofType('i18n'), ofType(...supportTypes, 'providers', 'utils')),
  // Last, so it overrides the allows above: other folders reach a feature only through index.ts,
  // or model.ts for pure code that can't load React Native
  {
    disallow: { to: { element: { type: 'feature', fileInternalPath: '!{index,model}.ts' } } },
    message: 'Import {{ to.element.captured.feature }} through its index.ts (or model.ts for pure code).',
  },
];

export default defineConfig(
  expoConfig,
  ...base,
  { ignores: ['dist/**', 'android/**', 'ios/**', '.expo/**'] },

  // Expo's config only warns about these, and a warning doesn't fail CI
  {
    files: ['**/*.{ts,tsx,js,jsx}'],
    rules: {
      'react-hooks/exhaustive-deps': 'error',
      'react-hooks/incompatible-library': 'error',
      'react-hooks/unsupported-syntax': 'error',
    },
  },

  // Screens and components: JSX inflates the base's logic limits
  {
    files: ['src/app/**/*.tsx', 'src/components/**/*.tsx', 'src/features/*/components/**/*.tsx', 'variants/**/*.tsx'],
    rules: {
      complexity: ['error', 12],
      'max-lines-per-function': ['error', { max: 100, skipBlankLines: true, skipComments: true }],
    },
  },
  // Long describe blocks are fine, also in component tests
  {
    files: tests,
    rules: {
      'max-lines-per-function': 'off',
      // jest.mock factories and per-test module isolation need require().
      '@typescript-eslint/no-require-imports': 'off',
      'import/first': 'off',
    },
  },

  // Route files declare one component: the default-exported screen or layout (.claude/rules/mobile-architecture.md)
  {
    files: ['src/app/**/*.tsx'],
    rules: { 'react/no-multi-comp': 'error' },
  },

  // Between folders
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: tests, // tests wire real providers and fakes from any layer
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: { alwaysTryTypes: true } },
      'boundaries/include': ['src/**/*'],
      'boundaries/elements': elements,
    },
    rules: {
      'boundaries/dependencies': ['error', { default: 'disallow', policies }],
      // A file outside every element is outside the architecture.
      'boundaries/no-unknown-files': 'error',
    },
  },

  // Outside the features, nothing reaches the API client except api/ itself and the client provider
  {
    files: ['src/{app,components}/**/*.{ts,tsx}'],
    ignores: tests,
    rules: restrict(noApi, noClientHook, noTanstack),
  },
  {
    files: ['src/{hooks,domain,utils,theme,i18n,config}/**/*.{ts,tsx}'],
    ignores: [...tests, 'src/hooks/api-client.tsx'],
    rules: restrict(noApi),
  },

  // Inside a feature: one block per file kind, with disjoint files
  {
    files: ['src/features/*/model.ts', 'src/domain/**/*.ts'],
    ignores: tests,
    rules: restrict(
      noApi,
      ban(
        [...reactAndNative, ...appHooks, ...i18n, ...sibling('repository', 'repository.fake', 'service', 'hooks', 'components/*')],
        'model.ts and domain/ are pure: types and functions only.',
      ),
      banRegex(platformAdapters, 'model.ts and domain/ are pure: no platform adapters.'),
    ),
  },
  {
    files: ['src/features/*/repository.ts'],
    rules: restrict(
      ban(
        [...reactAndNative, ...appHooks, ...sibling('service', 'hooks', 'components/*')],
        'repository.ts only talks to the API client and returns models.',
      ),
    ),
  },
  {
    files: ['src/features/*/repository.fake.ts'],
    rules: restrict(noApi),
  },
  {
    files: ['src/features/*/service.ts'],
    rules: {
      ...restrict(
        noApi,
        ban(
          [...reactAndNative, ...appHooks, ...sibling('repository.fake', 'hooks', 'components/*')],
          'service.ts gets data through repositories passed in as parameters.',
        ),
      ),
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: sibling('repository'),
              allowTypeImports: true,
              message: 'Import the repository interface with import type.',
            },
          ],
        },
      ],
    },
  },
  {
    // hooks.ts builds the feature's service from its repository (there is no services container)
    files: ['src/features/*/hooks.ts'],
    rules: restrict(noApi, ban(sibling('components/*'), 'hooks.ts does not import components.')),
  },
  {
    files: ['src/features/*/components/**'],
    ignores: tests,
    rules: restrict(
      noApi,
      noClientHook,
      banRegex(fromComponents('repository', 'repository\\.fake', 'service'), 'Components get data through the feature hooks.'),
      noTanstack,
    ),
  },
  {
    // Any other feature file, such as index.ts or a helper
    files: ['src/features/**/*.{ts,tsx}'],
    ignores: [
      ...tests,
      'src/features/*/model.ts',
      'src/features/*/repository.ts',
      'src/features/*/repository.fake.ts',
      'src/features/*/service.ts',
      'src/features/*/hooks.ts',
      'src/features/*/components/**',
    ],
    rules: restrict(noApi, noClientHook),
  },

  // Network, links, literal style values, UI libraries, the dev flag and BUILD_VARIANT. Flat config replaces a
  // rule's options per file block, so every block lists all its selectors.
  // .ts files are checked for colors only: size bans would flag plain numbers in logic
  { files: ['src/**/*.ts'], rules: restrictSyntax(...buildFlagBans, ...linkingBans, ...networkBans, ...colorBans, ...uiBans()) },
  { files: ['src/theme/**/*.ts'], rules: restrictSyntax(...buildFlagBans, ...linkingBans, ...networkBans, ...uiBans()) },
  // Components never hold literal style values; they live in src/theme/
  {
    files: ['src/**/*.tsx'],
    rules: restrictSyntax(...buildFlagBans, ...linkingBans, ...hrefBans, ...networkBans, ...tokenBans, ...uiBans()),
  },
  // The primitives are where the UI libraries are imported
  { files: ['src/components/ui/**/*.ts'], rules: restrictSyntax(...buildFlagBans, ...linkingBans, ...networkBans, ...colorBans) },
  {
    files: ['src/components/ui/**/*.tsx'],
    rules: restrictSyntax(...buildFlagBans, ...linkingBans, ...forwardedHrefBans, ...networkBans, ...tokenBans),
  },
  // The two files outside them that need a UI library, each limited to what it imports
  {
    files: ['src/theme/paper-theme.ts'],
    rules: restrictSyntax(
      ...buildFlagBans,
      ...linkingBans,
      ...networkBans,
      ...uiBans({ 'react-native-paper': ['configureFonts', 'MD3LightTheme', 'MD3Theme'] }),
    ),
  },
  {
    files: ['src/app/**/_layout.tsx'],
    rules: restrictSyntaxInLayouts(...buildFlagBans, ...linkingBans, ...hrefBans, ...networkBans, ...tokenBans, ...uiBans()),
  },
  {
    files: ['src/app/_layout.tsx'],
    rules: restrictSyntaxInLayouts(
      ...buildFlagBans,
      ...linkingBans,
      ...hrefBans,
      ...networkBans,
      ...tokenBans,
      ...uiBans({ 'react-native-paper': ['PaperProvider'], '@expo/vector-icons/MaterialCommunityIcons': ['default'] }),
    ),
  },
  // The wrapper may open links, but its routes are chosen there like anywhere else
  {
    files: [EXTERNAL_LINKS_WRAPPER],
    rules: restrictSyntax(...buildFlagBans, ...routerBans, ...hrefBans, ...networkBans, ...tokenBans, ...uiBans()),
  },
  { files: [CLIENT], rules: restrictSyntax(...buildFlagBans, ...linkingBans, ...colorBans, ...uiBans()) },
  { files: ['src/**/*.{ts,tsx}'], ignores: [CLIENT], rules: { 'no-restricted-globals': ['error', ...networkGlobals] } },
  // Tests state expected values, spy on Linking and stub fetch
  {
    files: ['src/**/*.test.{ts,tsx}'],
    rules: { 'no-restricted-syntax': 'off', 'no-restricted-globals': 'off' },
  },
  // The rules above read TypeScript files only, so no other kind may hide in src/
  {
    files: ['src/**/*.{js,jsx,mjs,cjs}'],
    rules: restrictSyntax({ selector: 'Program', message: 'src/ holds TypeScript files only.' }),
  },

  // Build variants (docs/build-variants.md): src/ never knows they exist
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'import/no-restricted-paths': [
        'error',
        {
          basePath: import.meta.dirname,
          zones: [{ target: './src', from: './variants', message: 'src/ never imports a build variant.' }],
        },
      ],
    },
  },
  // Replacement files are app code: the same bans as src/, and few values from src/
  {
    files: ['variants/**/*.{ts,tsx}'],
    ignores: tests,
    rules: {
      ...restrictSyntax(...buildFlagBans, ...linkingBans, ...hrefBans, ...networkBans, ...tokenBans, ...uiBans()),
      'no-restricted-globals': ['error', ...networkGlobals],
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: `^(@/|(\\.\\./)+src/)(?!(${VARIANT_VALUE_IMPORTS.join('|')})$)`,
              allowTypeImports: true,
              message: 'Variants import from src/ only types, and values listed in VARIANT_VALUE_IMPORTS (scripts/lint-bans.js).',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['variants/**/*.{js,jsx,mjs,cjs}'],
    rules: restrictSyntax({ selector: 'Program', message: 'variants/ holds TypeScript files only.' }),
  },

  // Screen-level flow tests render routes; component tests live next to the component.
  // jest.mock() and jest.requireActual() are calls, not imports, so they stay allowed.
  {
    files: ['__tests__/**'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: componentFiles,
              allowTypeImports: true,
              message: COMPONENT_TESTS_NEXT_TO_COMPONENT,
            },
          ],
        },
      ],
    },
  },
);
