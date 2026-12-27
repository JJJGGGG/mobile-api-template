import { expo } from '../../../app.json';
import { redirectIncomingLink } from './incoming-link';

const BLOCKED = [
  'myapp://details',
  'myapp://details?id=3',
  'myapp://(group)/details?id=3',
  'myapp://det%61ils',
  '/details',
  'myapp://?screen=details&id=3',
  'myapp:///?id=3',
  'myapp://#/details',
  'exp+myapp://details',
  'https://example.com/',
];

describe('redirectIncomingLink', () => {
  // Built from app.json, so a renamed scheme fails here until the list follows.
  it.each(['/', `${expo.scheme}://`, `${expo.scheme}:///`])('opens Home for %p, launching the app or not', (path) => {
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
