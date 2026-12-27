import { describe, expect, it, vi } from 'vitest';
import { FakeHealthRepository } from './health.repository.fake';
import { HealthService } from './health.service';

function setup() {
  const repository = new FakeHealthRepository();
  return { repository, service: new HealthService(repository, '1.0.0') };
}

describe('HealthService', () => {
  it('is live without asking the database', () => {
    const { repository, service } = setup();
    const ping = vi.spyOn(repository, 'ping');
    expect(service.live()).toEqual({ status: 'ok', version: '1.0.0' });
    expect(ping).not.toHaveBeenCalled();
  });

  it('is ready when the database answers', async () => {
    const { service } = setup();
    expect(await service.ready()).toEqual({ status: 'ok', version: '1.0.0', checks: { database: 'ok' } });
  });

  it('is not ready when the database does not answer', async () => {
    const { repository, service } = setup();
    repository.reachable = false;
    expect(await service.ready()).toEqual({ status: 'error', version: '1.0.0', checks: { database: 'error' } });
  });
});
