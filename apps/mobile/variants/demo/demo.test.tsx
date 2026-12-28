import { healthLiveResponseSchema, healthReadyResponseSchema } from '@myapp/contracts';
import { render, screen } from '@testing-library/react-native';
import { createApiClient } from '@/api';
import { BuildLabel } from './build-label';
import { createHealthRepository } from './health-repository';

describe('the demo variant', () => {
  it('answers with sample data in the shape of the contract, without the network', async () => {
    const fetchFn = jest.fn();
    const repository = createHealthRepository(createApiClient({ baseUrl: 'https://api.invalid', fetchFn }));
    const live = await repository.getLive();
    const ready = await repository.getReady();
    expect(healthLiveResponseSchema.parse(live).status).toBe('ok');
    expect(healthReadyResponseSchema.parse(ready).status).toBe('ok');
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('names the build', async () => {
    await render(<BuildLabel />);
    expect(screen.getByLabelText('DEMO')).toBeTruthy();
  });
});
