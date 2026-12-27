// Every TanStack Query key of the app. A mutation invalidates the keys it changes.
export const queryKeys = {
  health: {
    live: ['health', 'live'] as const,
    ready: ['health', 'ready'] as const,
  },
};
