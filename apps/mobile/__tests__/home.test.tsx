import { render, screen, waitFor } from '@testing-library/react-native';
import HomeScreen from '@/app/index';
import { messages } from '@/i18n';
import { stubApi, WithApi } from './helpers/api';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

const originalFetch = global.fetch;
afterEach(() => {
  global.fetch = originalFetch;
});

describe('HomeScreen', () => {
  it('shows the live and ready checks of the API', async () => {
    const fetchStub = stubApi({});
    await render(<HomeScreen />, { wrapper: WithApi });
    expect(screen.getByText(messages.en.health.live.title)).toBeTruthy();
    expect(screen.getByText(messages.en.health.ready.title)).toBeTruthy();
    await waitFor(() => expect(screen.getAllByText(messages.en.health.problem.network)).toHaveLength(2));
    expect(fetchStub.mock.calls.map(([url]) => url).sort()).toEqual([
      'http://api.test/health/live',
      'http://api.test/health/ready',
    ]);
  });
});
