import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { messages } from '@/i18n';
import { stubApi, WithApi } from '../../../../__tests__/helpers/api';
import { LiveStatusCard } from './live-status-card';

const t = messages.en.health;
const originalFetch = global.fetch;
afterEach(() => {
  global.fetch = originalFetch;
});

const up = { status: 200, body: { status: 'ok', version: '1.2.3' } };
const renderCard = () => render(<LiveStatusCard />, { wrapper: WithApi });

describe('LiveStatusCard', () => {
  it('shows a loading state, then the status and server version', async () => {
    stubApi({ '/health/live': up });
    await renderCard();
    expect(screen.getByText(t.checking)).toBeTruthy();
    await waitFor(() => expect(screen.getByText(t.live.status.ok)).toBeTruthy());
    expect(screen.getByText(`${t.version}: 1.2.3`)).toBeTruthy();
    expect(screen.queryByText(t.checking)).toBeNull();
  });

  it.each([
    ['network', {}],
    ['server', { '/health/live': { status: 500, body: {} } }],
    ['contract', { '/health/live': { status: 200, body: { status: 'fine' } } }],
  ] as const)('explains a %s problem', async (problem, replies) => {
    stubApi(replies);
    await renderCard();
    await waitFor(() => expect(screen.getByText(t.problem[problem])).toBeTruthy());
  });

  it('checks again on request', async () => {
    const replies: Record<string, typeof up> = {};
    const fetchStub = stubApi(replies);
    await renderCard();
    await waitFor(() => expect(screen.getByText(t.problem.network)).toBeTruthy());
    replies['/health/live'] = up; // the API comes back
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    const answer = fetchStub.getMockImplementation()!;
    fetchStub.mockImplementationOnce((url) => held.then(() => answer(url)));
    await fireEvent.press(screen.getByRole('button', { name: t.again }));
    await waitFor(() => expect(screen.getByRole('button', { name: t.again })).toBeBusy());
    release();
    await waitFor(() => expect(screen.getByText(t.live.status.ok)).toBeTruthy());
  });
});
