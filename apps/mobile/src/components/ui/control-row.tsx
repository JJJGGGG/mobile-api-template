// A labelled control, pressable as a whole. Internal to ui/.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';
import { minTouchTarget, space } from '@/theme';
import { AppText } from './app-text';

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
      // Changes how Android draws the press; the look approved on the phone has it.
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
    // The highlight runs to the borders of a card or a screen, whose padding is space[4], with square
    // corners. The label sits space[2] inside that padding, level with a field's helper text. The
    // control gets no such step: Paper's controls already bring their own room.
    marginHorizontal: -space[4],
    paddingStart: space[4] + space[2],
    paddingEnd: space[4],
    minHeight: minTouchTarget,
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  label: { flex: 1 },
});
