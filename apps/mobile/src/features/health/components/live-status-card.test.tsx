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

/** Keeps the next request unanswered until the returned function is called. */
function holdNextAnswer(fetchStub: ReturnType<typeof stubApi>) {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  const answer = fetchStub.getMockImplementation()!;
  fetchStub.mockImplementationOnce((url) => held.then(() => answer(url)));
  return () => release();
}

describe('LiveStatusCard', () => {
  it('shows a loading state, then the status and server version', async () => {
    const release = holdNextAnswer(stubApi({ '/health/live': up }));
    await renderCard();
    expect(screen.getByText(t.checking)).toBeTruthy();
    expect(screen.getAllByRole('progressbar')).toHaveLength(1);
    expect(screen.getByTestId('skeleton', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: t.again })).toBeDisabled();
    release();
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
    const release = holdNextAnswer(fetchStub);
    await fireEvent.press(screen.getByRole('button', { name: t.again }));
    await waitFor(() => expect(screen.getByRole('button', { name: t.again })).toBeDisabled());
    expect(screen.getAllByRole('progressbar')).toHaveLength(1);
    release();
    await waitFor(() => expect(screen.getByText(t.live.status.ok)).toBeTruthy());
  });

  it('keeps the status while checking it again, and spins only its button', async () => {
    const fetchStub = stubApi({ '/health/live': up });
    await renderCard();
    await waitFor(() => expect(screen.getByText(t.live.status.ok)).toBeTruthy());
    const release = holdNextAnswer(fetchStub);
    await fireEvent.press(screen.getByRole('button', { name: t.again }));
    await waitFor(() => expect(screen.getByRole('button', { name: t.again })).toBeBusy());
    expect(screen.getByText(t.live.status.ok)).toBeTruthy();
    expect(screen.queryByText(t.checking)).toBeNull();
    expect(screen.getAllByRole('progressbar')).toHaveLength(1);
    release();
    await waitFor(() => expect(screen.getByRole('button', { name: t.again })).not.toBeBusy());
  });
});
