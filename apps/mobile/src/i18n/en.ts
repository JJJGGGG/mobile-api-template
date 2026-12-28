// English UI copy, the source language. Another language is typed as `Messages`, so a missing or
// extra key fails tsc.
import { appName } from '@/config/app-identity';

export const en = {
  home: {
    title: appName,
  },
  health: {
    checking: 'Checking…',
    again: 'Check again',
    version: 'Server version',
    live: {
      title: 'Server',
      status: { ok: 'Running', error: 'Not running' },
    },
    ready: {
      title: 'Readiness',
      status: { ok: 'Ready', error: 'Not ready' },
      database: { ok: 'Database: connected', error: 'Database: error' },
    },
    problem: {
      network: 'Could not reach the server.',
      server: 'The server answered with an error.',
      contract: 'The server answered something unexpected.',
    },
  },
  ui: {
    closeMenu: 'Close menu',
  },
  config: {
    title: 'Incorrect configuration',
    hint: 'Check EXPO_PUBLIC_API_URL in apps/mobile/.env and restart Metro with --clear.',
  },
};

export type Messages = typeof en;
