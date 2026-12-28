// A labelled control, pressable as a whole. Internal to ui/.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';
import { minTouchTarget, space } from '@/theme';
import { AppText } from './app-text';
import { pressArea } from './press-area';

type ControlRowProps = {
  role: 'switch' | 'checkbox' | 'radio';
  label: string;
  checked: boolean;
  disabled?: boolean;
  onPress: () => void;
  /** Paper's control. It only draws: the row takes the touch and speaks for it. */
  children: ReactNode;
};

export function ControlRow({ role, label, checked, disabled, onPress, children }: ControlRowProps) {
  return (
    <TouchableRipple
      accessible
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ checked, disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      // Clips the highlight to the rounded corners.
      borderless
      style={styles.target}>
      <View style={styles.row}>
        <AppText tone={disabled ? 'tertiary' : 'primary'} style={styles.label}>
          {label}
        </AppText>
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {children}
        </View>
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  target: {
    ...pressArea,
    // The label is indented a little from the fields' edge.
    paddingStart: pressArea.paddingHorizontal + space[2],
    minHeight: minTouchTarget,
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  label: { flex: 1 },
});
