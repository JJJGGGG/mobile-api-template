import { render, screen } from '@testing-library/react-native';
import { BuildLabel } from './build-label';

describe('BuildLabel', () => {
  it('shows nothing without a build variant', async () => {
    await render(<BuildLabel />);
    expect(screen.toJSON()).toBeNull();
  });
});
