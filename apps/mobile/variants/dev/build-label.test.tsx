import { render, screen } from '@testing-library/react-native';
import { BuildLabel } from './build-label';

jest.mock('expo-router', () => ({
  Link: ({ href, children }: { href: string; children: unknown }) => {
    const { View } = require('react-native');
    return <View testID={`link-${href}`}>{children as never}</View>;
  },
}));

describe('the dev BuildLabel', () => {
  it('names the build and links to the showcase', async () => {
    await render(<BuildLabel />);
    expect(screen.getByLabelText('DEV')).toBeTruthy();
    expect(screen.getByTestId('link-/showcase')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Showcase' })).toBeTruthy();
  });
});
