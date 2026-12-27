import { fireEvent, render, screen } from '@testing-library/react-native';
import { space } from '@/theme';
import { colorSchemes } from '@/theme/colors';
import { Chip } from './chip';

// The icon as a text of its glyph name, so a test can see which one is drawn.
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => {
  const { Text } = require('react-native');
  return function MockIcon({ name, ...props }: { name: string }) {
    return <Text {...props}>{name}</Text>;
  };
});

const glyph = (name: string) => screen.queryByText(name, { includeHiddenElements: true });

describe('Chip', () => {
  it('is a button that says whether it is chosen', async () => {
    const onPress = jest.fn();
    await render(<Chip label="Open" onPress={onPress} selected={false} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Open' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button')).not.toBeSelected();
    await screen.rerender(<Chip label="Open" onPress={onPress} selected />);
    expect(screen.getByRole('button')).toBeSelected();
  });

  it('is not a button without onPress', async () => {
    await render(<Chip label="Open" />);
    expect(screen.getByLabelText('Open')).not.toBeDisabled();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('dims its icon while disabled', async () => {
    await render(<Chip label="Open" icon="info" onPress={jest.fn()} disabled />);
    expect(glyph('information')?.props.color).toBe(colorSchemes.light.text.tertiary);
  });

  it('takes touches beyond its height', async () => {
    await render(<Chip label="Open" onPress={jest.fn()} />);
    expect(JSON.stringify(screen.toJSON())).toContain(`"hitSlop":{"top":${space[2]},"bottom":${space[2]}}`);
  });

  it('ignores presses while disabled', async () => {
    const onPress = jest.fn();
    await render(<Chip label="Open" onPress={onPress} disabled />);
    await fireEvent.press(screen.getByRole('button', { name: 'Open' }));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('shows its icon, replaced by a check once chosen', async () => {
    await render(<Chip label="Open" icon="info" onPress={jest.fn()} />);
    expect(glyph('information')).toBeTruthy();
    await screen.rerender(<Chip label="Open" icon="info" onPress={jest.fn()} selected />);
    expect(glyph('information')).toBeNull();
    expect(glyph('check')).toBeTruthy();
  });
});
