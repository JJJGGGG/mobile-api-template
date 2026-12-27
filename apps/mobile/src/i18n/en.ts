// English UI copy, the source language. Another language is typed as `Messages`, so a missing or
// extra key fails tsc.
export const en = {
  home: {
    title: 'MyApp',
  },
  config: {
    title: 'Incorrect configuration',
    hint: 'Check EXPO_PUBLIC_API_URL in apps/mobile/.env and restart Metro with --clear.',
  },
};

export type Messages = typeof en;
