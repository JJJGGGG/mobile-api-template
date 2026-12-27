import { render, screen, waitFor } from '@testing-library/react-native';
import { messages } from '@/i18n';
import { stubApi, WithApi } from '../../../../__tests__/helpers/api';
import { ReadyStatusCard } from './ready-status-card';

const t = messages.en.health;
const originalFetch = global.fetch;
afterEach(() => {
  global.fetch = originalFetch;
});

const answer = (status: number, state: 'ok' | 'error') => ({
  '/health/ready': { status, body: { status: state, version: '1.0.0', checks: { database: state } } },
});

describe('ReadyStatusCard', () => {
  it.each([
    [200, 'ok'],
    [503, 'error'],
  ] as const)('shows what a %s answer reports', async (status, state) => {
    stubApi(answer(status, state));
    await render(<ReadyStatusCard />, { wrapper: WithApi });
    await waitFor(() => expect(screen.getByText(t.ready.status[state])).toBeTruthy());
    expect(screen.getByText(t.ready.database[state])).toBeTruthy();
    expect(screen.queryByText(t.problem.server)).toBeNull();
  });
});
