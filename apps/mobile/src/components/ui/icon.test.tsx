import { render, screen } from '@testing-library/react-native';
import { iconSize } from '@/theme';
import { colorSchemes } from '@/theme/colors';
import { Icon } from './icon';

// The icon as a text of its glyph name, keeping its props, so a test can see what is drawn.
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => {
  const { Text } = require('react-native');
  return function MockIcon({ name, ...props }: { name: string }) {
    return <Text {...props}>{name}</Text>;
  };
});

const glyph = () => screen.getByText('menu-down', { includeHiddenElements: true });

describe('Icon', () => {
  it('draws the glyph of its name, sized and colored from tokens', async () => {
    await render(<Icon name="expand" size="lg" tone="danger" />);
    expect(glyph().props).toMatchObject({ size: iconSize.lg, color: colorSchemes.light.status.danger.text });
  });

  it('is skipped by screen readers without a label', async () => {
    await render(<Icon name="expand" />);
    expect(screen.queryByText('menu-down')).toBeNull();
  });

  it('is a labelled image with one', async () => {
    await render(<Icon name="expand" accessibilityLabel="More options" />);
    expect(screen.getByRole('image', { name: 'More options' })).toBeTruthy();
  });
});
