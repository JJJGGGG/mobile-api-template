import type { HealthLiveResponse, HealthReadyResponse } from '@myapp/contracts';

/** What GET /health/live and /health/ready report. The shapes are the contract's. */
export type LiveStatus = HealthLiveResponse;
export type ReadyStatus = HealthReadyResponse;

export type HealthProblem = 'network' | 'server' | 'contract';

/** Why a health check got no status, in terms the UI can explain; carries no server text. */
export class HealthUnavailableError extends Error {
  override name = 'HealthUnavailableError';
  constructor(readonly problem: HealthProblem) {
    super(`Health check failed: ${problem}`);
  }
}
