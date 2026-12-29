// What each part of the template is, for `npm run setup` to remove. Blocks inside shared files are
// marked there (markers.mjs); whole files, JSON keys and words inside a line are listed here.
// manifest.test.mjs checks that every entry still matches the repo.

// npm install keeps a removed workspace in the lockfile, as extraneous, unless its entries go first.
function lockEntries(part) {
  return [`apps/${part}`, `node_modules/@app/${part}`].map((entry) => ({
    file: 'package-lock.json',
    key: ['packages', entry],
  }));
}

/** `replace` entries are [file, text, replacement]; `json` entries are a key to delete in a file. */
export const PARTS = {
  mobile: {
    label: 'Mobile app (Expo)',
    paths: [
      'apps/mobile',
      '.claude/rules/expo.md',
      '.claude/rules/mobile-architecture.md',
      '.claude/rules/react-compiler.md',
      '.claude/rules/ui',
      'docs/build-variants.md',
      'docs/design-system.md',
      'docs/i18n.md',
    ],
    json: [
      { file: 'package.json', key: ['scripts', 'check:release'] },
      { file: '.claude/settings.json', key: ['enabledPlugins'] },
      { file: '.vscode/extensions.json', key: ['recommendations'], value: 'expo.vscode-expo-tools' },
      ...lockEntries('mobile'),
    ],
    replace: [
      ['.claude/agents/security-reviewer.md', ', app.json and app.config.*;', ';'],
      ['.claude/agents/clean-code-reviewer.md', 'the slug, URL scheme or app id of', 'the slug of'],
      ['.claude/rules/security.md', 'in the production image or the app.', 'in the production image.'],
      ['.claude/rules/project-decisions.md', 'mutation testing, Maestro flows or CodeQL', 'mutation testing or CodeQL'],
      [
        'docs/security.md',
        ' Nothing secret goes behind the `EXPO_PUBLIC_` prefix, because it is inlined into the app bundle.',
        '',
      ],
    ],
  },
  api: {
    label: 'API (NestJS)',
    paths: [
      'apps/api',
      'docker-compose.yml',
      '.env.example',
      '.dockerignore',
      '.github/workflows/docker.yml',
      '.claude/rules/api-architecture.md',
    ],
    json: [
      ...['dev:up', 'dev:migrate', 'stack:up', 'dev:down', 'dev:reset', 'dev:logs'].map((script) => ({
        file: 'package.json',
        key: ['scripts', script],
      })),
      ...lockEntries('api'),
    ],
    replace: [
      ['.claude/agents/security-reviewer.md', 'Dockerfile*, .dockerignore, docker-compose*, ', ''],
      ['.claude/rules/security.md', 'in the production image or the app.', 'in the app.'],
      ['.claude/rules/security.md', 'reach the app bundle or the production API image.', 'reach the app bundle.'],
      [
        '.claude/rules/security.md',
        "neither the app's Android bundle nor the API's bundle held them.",
        "the app's Android bundle held none of them.",
      ],
      [
        'apps/mobile/.env.example',
        '# Phone over USB: keep localhost and run `adb reverse tcp:3000 tcp:3000`.\n# Android emulator: http://10.0.2.2:3000\n',
        '',
      ],
      ['apps/mobile/.env.example', 'EXPO_PUBLIC_API_URL=http://localhost:3000', 'EXPO_PUBLIC_API_URL=https://api.example.com'],
    ],
  },
};

/** What only the template needs: its license and setup itself, which every new app loses. */
export const TEMPLATE = {
  paths: ['LICENSE', 'scripts/setup', '.github/workflows/template.yml'],
  json: [
    { file: 'package.json', key: ['scripts', 'setup'] },
    { file: 'package.json', key: ['scripts', 'test:setup'] },
    { file: 'package.json', key: ['scripts', 'test:setup-logic'] },
    { file: 'package.json', key: ['devDependencies', '@clack/prompts'] },
  ],
  replace: [
    ['package.json', ' && npm run test:setup-logic', ''],
    ['README.md', 'The template is licensed under [MIT No Attribution](LICENSE) (MIT-0).', 'All rights reserved.'],
  ],
};
