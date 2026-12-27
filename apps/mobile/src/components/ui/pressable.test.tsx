import { fireEvent, render, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { minTouchTarget, space } from '@/theme';
import { Pressable } from './pressable';

describe('Pressable', () => {
  it('has its role and calls onPress', async () => {
    const onPress = jest.fn();
    await render(
      <Pressable accessibilityRole="link" accessibilityLabel="Terms" onPress={onPress}>
        <Text>Terms</Text>
      </Pressable>,
    );
    await fireEvent.press(screen.getByRole('link', { name: 'Terms' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('is at least as large as a touch target, also with a caller style', async () => {
    await render(
      <Pressable accessibilityRole="button" onPress={jest.fn()} style={{ alignItems: 'center', minHeight: 0, minWidth: 0 }}>
        <Text>Open</Text>
      </Pressable>,
    );
    expect(screen.getByRole('button')).toHaveStyle({
      minHeight: minTouchTarget,
      minWidth: minTouchTarget,
      alignItems: 'center',
    });
  });

  it('opens its href, keeping its role and its styles', async () => {
    const Start = () => (
      <Pressable accessibilityRole="button" href="/" style={() => ({ alignItems: 'flex-end' })}>
        <Text>Open</Text>
      </Pressable>
    );
    await renderRouter({ index: () => <Text>Home</Text>, start: Start }, { initialUrl: '/start' });
    expect(screen.getByRole('button')).toHaveStyle({ alignItems: 'flex-end', minHeight: minTouchTarget });
    await fireEvent.press(screen.getByRole('button'));
    expect(screen.getByText('Home')).toBeTruthy();
  });

  it('takes exactly one of onPress and href', () => {
    const child = <Text>Open</Text>;
    const wrong = [
      // @ts-expect-error neither
      <Pressable key="neither" accessibilityRole="button">
        {child}
      </Pressable>,
      // @ts-expect-error both
      <Pressable key="both" accessibilityRole="button" href="/" onPress={jest.fn()}>
        {child}
      </Pressable>,
    ];
    expect(wrong).toHaveLength(2);
  });

  it('gives the highlight room beside its content without moving it', async () => {
    await render(
      <Pressable accessibilityRole="button" onPress={jest.fn()}>
        <Text>Open</Text>
      </Pressable>,
    );
    expect(screen.getByRole('button')).toHaveStyle({ paddingHorizontal: space[2], marginHorizontal: -space[2] });
  });

  it('ignores presses while disabled', async () => {
    const onPress = jest.fn();
    await render(
      <Pressable accessibilityRole="button" onPress={onPress} disabled>
        <Text>Open</Text>
      </Pressable>,
    );
    await fireEvent.press(screen.getByRole('button'));
    expect(onPress).not.toHaveBeenCalled();
  });
});
