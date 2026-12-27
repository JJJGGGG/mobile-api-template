// Expo Router finds the hook by its export name, so a rename would turn the link block off without an error.
import { redirectSystemPath } from '@/app/+native-intent';
import { redirectIncomingLink } from '@/utils/links/incoming-link';

it('sends the links from outside the app through redirectIncomingLink', () => {
  expect(redirectSystemPath).toBe(redirectIncomingLink);
});
