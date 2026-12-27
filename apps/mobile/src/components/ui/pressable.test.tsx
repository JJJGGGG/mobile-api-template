import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { minTouchTarget } from '@/theme';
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
