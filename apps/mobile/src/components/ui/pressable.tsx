import type { ReactElement } from 'react';
import { type PressableStateCallbackType, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { TouchableRipple, type TouchableRippleProps } from 'react-native-paper';
import { minTouchTarget } from '@/theme';

type PressableProps = Pick<
  TouchableRippleProps,
  'accessibilityLabel' | 'accessibilityHint' | 'accessibilityState' | 'disabled'
> & {
  accessibilityRole: 'button' | 'link';
  onPress: () => void;
  style?: StyleProp<ViewStyle> | ((state: PressableStateCallbackType) => StyleProp<ViewStyle>);
  /** One element: group several in a Stack. */
  children: ReactElement;
};

/** A tappable area with press feedback, for things that don't look like a button. */
export function Pressable({ style, children, ...rest }: PressableProps) {
  return (
    <TouchableRipple
      {...rest}
      borderless
      // The minimum comes last, so no caller style can shrink the target.
      style={
        typeof style === 'function'
          ? (state) => [styles.content, style(state), styles.target]
          : [styles.content, style, styles.target]
      }>
      {children}
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: 'center' },
  target: { minHeight: minTouchTarget, minWidth: minTouchTarget },
});
