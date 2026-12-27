import { healthLiveResponseSchema, healthReadyResponseSchema } from '@myapp/contracts';
import { ApiContractError, ApiNetworkError, ApiResponseError, type ApiClient } from '@/api';
import { HealthUnavailableError, type HealthProblem, type LiveStatus, type ReadyStatus } from './model';

export interface HealthRepository {
  getLive(): Promise<LiveStatus>;
  getReady(): Promise<ReadyStatus>;
}

function problemOf(error: unknown): HealthProblem | undefined {
  if (error instanceof ApiNetworkError) return 'network';
  if (error instanceof ApiResponseError) return 'server';
  if (error instanceof ApiContractError) return 'contract';
  return undefined;
}

async function explained<T>(request: Promise<T>): Promise<T> {
  try {
    return await request;
  } catch (error) {
    const problem = problemOf(error);
    throw problem ? new HealthUnavailableError(problem) : error;
  }
}

export function createHealthRepository(client: ApiClient): HealthRepository {
  return {
    getLive: () => explained(client.get('/health/live', healthLiveResponseSchema)),
    // Not ready is sent as a 503 with the same shape, which says what is down.
    getReady: () => explained(client.get('/health/ready', healthReadyResponseSchema, { successStatuses: [503] })),
  };
}
