export const BUILD_VARIANT_MARKER = '__BUILD_VARIANT_E2E__';

/** What the fakes answer. A Maestro flow chooses it with the selector on Home. */
export const healthStates = {
  ready: 'State: ready',
  'ready-503': 'State: ready 503',
  'live-error': 'State: live error',
} as const;

export type HealthState = keyof typeof healthStates;

let current: HealthState = 'ready';

export const healthState = () => current;

export function chooseHealthState(state: HealthState) {
  current = state;
}
