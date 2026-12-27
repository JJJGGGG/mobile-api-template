import { render, screen } from '@testing-library/react-native';
import { compactMaxFontScale, space } from '@/theme';
import { Badge } from './badge';

const badge = () => screen.getByLabelText('Unread messages');

describe('Badge', () => {
  it('shows its count, capped at 99', async () => {
    await render(<Badge accessibilityLabel="Unread messages" count={7} />);
    expect(badge()).toHaveTextContent('7');
    await screen.rerender(<Badge accessibilityLabel="Unread messages" count={120} />);
    expect(badge()).toHaveTextContent('99+');
  });

  it('is a dot without a count', async () => {
    await render(<Badge accessibilityLabel="Unread messages" />);
    expect(badge()).toHaveStyle({ height: space[2], minWidth: space[2] });
    expect(badge()).toHaveTextContent('');
  });

  it('caps its font scaling', async () => {
    await render(<Badge accessibilityLabel="Unread messages" count={1} />);
    expect(badge().props.maxFontSizeMultiplier).toBe(compactMaxFontScale);
  });
});
