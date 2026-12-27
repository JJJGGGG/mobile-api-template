import { healthLiveResponseSchema, healthReadyResponseSchema } from '@myapp/contracts';
import { ApiContractError, ApiNetworkError, ApiResponseError, type ApiClient } from '@/api';
import { HealthUnavailableError } from './model';
import { createHealthRepository } from './repository';

const clientThatRejects = (error: Error) => ({ get: jest.fn().mockRejectedValue(error) }) as unknown as ApiClient;

describe('createHealthRepository', () => {
  it('gets /health/live with its contract schema', async () => {
    const get = jest.fn().mockResolvedValue({ status: 'ok', version: '1.0.0' });
    const repository = createHealthRepository({ get } as unknown as ApiClient);
    await expect(repository.getLive()).resolves.toEqual({ status: 'ok', version: '1.0.0' });
    expect(get).toHaveBeenCalledWith('/health/live', healthLiveResponseSchema);
  });

  it('gets /health/ready taking a 503 as an answer', async () => {
    const down = { status: 'error', version: '1.0.0', checks: { database: 'error' } };
    const get = jest.fn().mockResolvedValue(down);
    const repository = createHealthRepository({ get } as unknown as ApiClient);
    await expect(repository.getReady()).resolves.toEqual(down);
    expect(get).toHaveBeenCalledWith('/health/ready', healthReadyResponseSchema, { successStatuses: [503] });
  });

  it.each([
    ['network', new ApiNetworkError()],
    ['server', new ApiResponseError(500, undefined)],
    ['contract', new ApiContractError('/health/live')],
  ])('maps the %s failure to HealthUnavailableError', async (problem, error) => {
    const repository = createHealthRepository(clientThatRejects(error));
    await expect(repository.getLive()).rejects.toMatchObject({ name: 'HealthUnavailableError', problem });
    await expect(repository.getReady()).rejects.toBeInstanceOf(HealthUnavailableError);
  });

  it('lets an unexpected error through', async () => {
    const repository = createHealthRepository(clientThatRejects(new RangeError('bug')));
    await expect(repository.getLive()).rejects.toBeInstanceOf(RangeError);
  });
});
