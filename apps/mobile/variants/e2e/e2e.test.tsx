import { fireEvent, render, screen } from '@testing-library/react-native';
import { createApiClient } from '@/api';
import { HealthUnavailableError } from '@/features/health/model';
import { BuildLabel } from './build-label';
import { createHealthRepository } from './health-repository';
import { chooseHealthState } from './state';

const fetchFn = jest.fn();
const repository = createHealthRepository(createApiClient({ baseUrl: 'https://api.invalid', fetchFn }));

afterEach(() => {
  chooseHealthState('ready');
  expect(fetchFn).not.toHaveBeenCalled();
});

describe('the e2e variant', () => {
  it('starts with everything up', async () => {
    await expect(repository.getLive()).resolves.toMatchObject({ status: 'ok' });
    await expect(repository.getReady()).resolves.toMatchObject({ status: 'ok', checks: { database: 'ok' } });
  });

  it('answers not ready, with the server still running, in "ready 503"', async () => {
    chooseHealthState('ready-503');
    await expect(repository.getLive()).resolves.toMatchObject({ status: 'ok' });
    await expect(repository.getReady()).resolves.toMatchObject({ status: 'error', checks: { database: 'error' } });
  });

  it('fails the live check as unreachable in "live error", and only that one', async () => {
    chooseHealthState('live-error');
    await expect(repository.getLive()).rejects.toEqual(new HealthUnavailableError('network'));
    await expect(repository.getReady()).resolves.toMatchObject({ status: 'ok' });
  });

  it('changes what the next check answers from the selector, and marks the choice', async () => {
    await render(<BuildLabel />);
    expect(screen.getByLabelText('E2E')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'State: ready 503' }));
    expect(screen.getByRole('button', { name: 'State: ready 503' })).toBeSelected();
    await expect(repository.getReady()).resolves.toMatchObject({ status: 'error' });
  });
});
