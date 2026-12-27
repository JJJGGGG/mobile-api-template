import type { HealthLiveResponse, HealthReadyResponse } from '@myapp/contracts';

export type CheckStatus = HealthReadyResponse['checks']['database'];

export function liveHealth(version: string): HealthLiveResponse {
  return { status: 'ok', version };
}

export function readyHealth(version: string, database: CheckStatus): HealthReadyResponse {
  return { status: database, version, checks: { database } };
}
