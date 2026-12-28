import { readIdentity } from '../../../scripts/identity';
import { redirectIncomingLink } from './incoming-link';

const { scheme } = readIdentity();

const BLOCKED = [
  `${scheme}://details`,
  `${scheme}://details?id=3`,
  `${scheme}://(group)/details?id=3`,
  `${scheme}://det%61ils`,
  '/details',
  `${scheme}://?screen=details&id=3`,
  `${scheme}:///?id=3`,
  `${scheme}://#/details`,
  `exp+${scheme}://details`,
  'https://example.com/',
];

describe('redirectIncomingLink', () => {
  // Built from app-identity.json, so a renamed scheme fails here until the list follows.
  it.each(['/', `${scheme}://`, `${scheme}:///`])('opens Home for %p, launching the app or not', (path) => {
    expect(redirectIncomingLink({ path, initial: true })).toBe('/');
    expect(redirectIncomingLink({ path, initial: false })).toBe('/');
  });

  it.each(BLOCKED)('opens Home instead of %p when it launches the app', (path) => {
    expect(redirectIncomingLink({ path, initial: true })).toBe('/');
  });

  it.each(BLOCKED)('ignores %p while the app is running', (path) => {
    expect(redirectIncomingLink({ path, initial: false })).toBe('');
  });
});

it('allows no link of its own when the app has no single scheme', () => {
  jest.isolateModules(() => {
    jest.doMock('@/config/app-identity', () => ({ appScheme: undefined }));
    const { redirectIncomingLink: redirect } = require('./incoming-link') as { redirectIncomingLink: typeof redirectIncomingLink };
    expect(redirect({ path: `${scheme}://`, initial: false })).toBe('');
    expect(redirect({ path: 'undefined://', initial: false })).toBe('');
    expect(redirect({ path: '/', initial: false })).toBe('/');
  });
});
