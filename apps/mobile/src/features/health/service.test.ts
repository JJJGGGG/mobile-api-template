import { createFakeHealthRepository } from './repository.fake';
import { createHealthService } from './service';

const live = { status: 'ok', version: '1.0.0' } as const;
const ready = { ...live, checks: { database: 'ok' } } as const;

describe('createHealthService', () => {
  it('returns what the repository reports', async () => {
    const service = createHealthService(createFakeHealthRepository({ live, ready }));
    await expect(service.checkLive()).resolves.toEqual(live);
    await expect(service.checkReady()).resolves.toEqual(ready);
  });

  it('lets repository errors through', async () => {
    const service = createHealthService(createFakeHealthRepository({ error: new Error('down') }));
    await expect(service.checkLive()).rejects.toThrow('down');
    await expect(service.checkReady()).rejects.toThrow('down');
  });
});
