import { fireEvent, render, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { StyleSheet, Text } from 'react-native';
import { colorSchemes } from '@/theme/colors';
import { Button, type ButtonVariant } from './button';

// The icon as its name, so a test can see which one is drawn.
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => {
  const { Text } = require('react-native');
  return function MockIcon({ name, ...props }: { name: string }) {
    return <Text {...props}>{name}</Text>;
  };
});

const color = colorSchemes.light;
const labelColor = () => StyleSheet.flatten(screen.getByText('Save').props.style).color;

describe('Button', () => {
  it('is a labelled button that calls onPress', async () => {
    const onPress = jest.fn();
    await render(<Button label="Save" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it.each<[ButtonVariant, string]>([
    ['primary', color.text.onAction],
    ['secondary', color.text.primary],
    ['tertiary', color.text.accent],
    ['destructive', color.status.danger.text],
  ])('colors the %s label from its role', async (variant, expected) => {
    await render(<Button label="Save" variant={variant} onPress={jest.fn()} />);
    expect(labelColor()).toBe(expected);
  });

  it.each<[ButtonVariant, object]>([
    ['primary', { backgroundColor: color.action.primary }],
    ['secondary', { borderColor: color.border.strong }],
    ['destructive', { borderColor: color.border.strong }],
  ])('draws the %s container', async (variant, style) => {
    await render(<Button label="Save" variant={variant} onPress={jest.fn()} />);
    expect(screen.getByRole('button')).toHaveStyle(style);
  });

  it('takes no room outside its fill', async () => {
    await render(<Button label="Save" onPress={jest.fn()} />);
    expect(screen.getByRole('button')).toHaveStyle({ marginHorizontal: 0 });
  });

  it('fills a disabled button, except the tertiary one', async () => {
    await render(<Button label="Save" onPress={jest.fn()} disabled />);
    expect(screen.getByRole('button')).toHaveStyle({ backgroundColor: color.surface.muted });
    await screen.rerender(<Button label="Save" variant="tertiary" onPress={jest.fn()} disabled />);
    expect(screen.getByRole('button')).not.toHaveStyle({ backgroundColor: color.surface.muted });
  });

  it('shows its icon, replaced by a busy spinner while loading', async () => {
    await render(<Button label="Save" icon="expand" onPress={jest.fn()} />);
    expect(screen.getByText('menu-down', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByRole('button')).not.toBeBusy();
    await screen.rerender(<Button label="Save" icon="expand" onPress={jest.fn()} loading />);
    expect(screen.queryByText('menu-down', { includeHiddenElements: true })).toBeNull();
    expect(screen.getByRole('button')).toBeBusy();
    expect(JSON.stringify(screen.toJSON())).toContain('progressbar');
  });

  it.each<[ButtonVariant, string]>([
    ['primary', color.action.primaryPressed],
    ['secondary', color.surface.muted],
  ])('changes the %s fill while pressed', async (variant, backgroundColor) => {
    await render(<Button label="Save" variant={variant} onPress={jest.fn()} />);
    expect(screen.getByRole('button')).not.toHaveStyle({ backgroundColor });
    await fireEvent(screen.getByRole('button'), 'responderGrant', { nativeEvent: {}, persist: jest.fn() });
    expect(screen.getByRole('button')).toHaveStyle({ backgroundColor });
  });

  const openFrom = async (state: { disabled?: boolean; loading?: boolean }) => {
    const Start = () => <Button label="Save" href="/" {...state} />;
    await renderRouter({ index: () => <Text>Home</Text>, start: Start }, { initialUrl: '/start' });
  };

  it('opens its href, still announced and drawn as a button', async () => {
    await openFrom({});
    expect(screen.getByRole('button', { name: 'Save' })).toHaveStyle({ backgroundColor: color.action.primary });
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Home')).toBeTruthy();
  });

  it.each([{ disabled: true }, { loading: true }])('does not open its href with %o', async (state) => {
    await openFrom(state);
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(screen.queryByText('Home')).toBeNull();
  });

  it('takes exactly one of onPress and href', () => {
    const wrong = [
      // @ts-expect-error neither
      <Button key="neither" label="Save" />,
      // @ts-expect-error both
      <Button key="both" label="Save" href="/" onPress={jest.fn()} />,
    ];
    expect(wrong).toHaveLength(2);
  });

  it.each([{ disabled: true }, { loading: true }])('ignores presses with %o', async (state) => {
    const onPress = jest.fn();
    await render(<Button label="Save" onPress={onPress} {...state} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole('button')).toBeDisabled();
    expect(labelColor()).toBe(color.text.tertiary);
  });
});
