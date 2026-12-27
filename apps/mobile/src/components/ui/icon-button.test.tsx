import { fireEvent, render, screen } from '@testing-library/react-native';
import { borderWidth } from '@/theme';
import { colorSchemes } from '@/theme/colors';
import { IconButton } from './icon-button';

// The icon as a text of its glyph name, keeping its props, so a test can see what is drawn.
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => {
  const { Text } = require('react-native');
  return function MockIcon({ name, ...props }: { name: string }) {
    return <Text {...props}>{name}</Text>;
  };
});

const glyph = () => screen.getByText('close', { includeHiddenElements: true });
const button = () => screen.getByRole('button', { name: 'Close' });
const tree = () => JSON.stringify(screen.toJSON());

describe('IconButton', () => {
  it('is a labelled button that calls onPress', async () => {
    const onPress = jest.fn();
    await render(<IconButton icon="close" accessibilityLabel="Close" onPress={onPress} />);
    await fireEvent.press(button());
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('draws its icon, dimmed while disabled', async () => {
    const color = colorSchemes.light;
    await render(<IconButton icon="close" accessibilityLabel="Close" onPress={jest.fn()} />);
    expect(glyph().props.color).toBe(color.text.secondary);
    await screen.rerender(<IconButton icon="close" accessibilityLabel="Close" onPress={jest.fn()} disabled />);
    expect(glyph().props.color).toBe(color.text.tertiary);
  });

  it('shows the selected state with a ring, and says it', async () => {
    await render(<IconButton icon="close" accessibilityLabel="Close" onPress={jest.fn()} />);
    expect(tree()).not.toContain(`"borderWidth":${borderWidth.thick}`);
    await screen.rerender(<IconButton icon="close" accessibilityLabel="Close" onPress={jest.fn()} selected />);
    expect(button()).toBeSelected();
    expect(tree()).toContain(`"borderWidth":${borderWidth.thick}`);
  });

  it('ignores presses while disabled', async () => {
    const onPress = jest.fn();
    await render(<IconButton icon="close" accessibilityLabel="Close" onPress={onPress} disabled />);
    await fireEvent.press(button());
    expect(onPress).not.toHaveBeenCalled();
    expect(button()).toBeDisabled();
  });
});
