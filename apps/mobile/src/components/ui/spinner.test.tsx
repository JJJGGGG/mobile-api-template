import { render, screen } from '@testing-library/react-native';
import { iconSize } from '@/theme';
import { colorSchemes } from '@/theme/colors';
import { Spinner } from './spinner';

describe('Spinner', () => {
  it('is a busy progress bar with its label', async () => {
    await render(<Spinner accessibilityLabel="Loading orders" />);
    const spinner = screen.getByRole('progressbar', { name: 'Loading orders' });
    expect(spinner).toBeBusy();
  });

  it('is large and in the accent color by default, and takes another size and tone', async () => {
    const color = colorSchemes.light;
    const drawn = () => JSON.stringify(screen.toJSON());
    await render(<Spinner accessibilityLabel="Loading" />);
    expect(drawn()).toContain(`"width":${iconSize.lg}`);
    expect(drawn()).toContain(color.text.accent);
    await screen.rerender(<Spinner accessibilityLabel="Loading" size="xl" tone="danger" />);
    expect(drawn()).toContain(`"width":${iconSize.xl}`);
    expect(drawn()).toContain(color.status.danger.text);
  });
});
