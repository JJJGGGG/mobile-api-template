import { StyleSheet, View } from 'react-native';
import { Chip as PaperChip } from 'react-native-paper';
import { compactMaxFontScale, type IconName, minTouchTarget, space } from '@/theme';
import { Icon } from './icon';

type ChipProps = {
  /** Keep it short: it stays on one line. */
  label: string;
  icon?: IconName;
  /** Set it for a chip that can be chosen. A chosen chip shows a check in place of its icon. */
  selected?: boolean;
  /** Without it the chip only shows its label. */
  onPress?: () => void;
  disabled?: boolean;
};

export function Chip({ label, icon, selected, onPress, disabled }: ChipProps) {
  const shown = selected ? 'check' : icon;
  // Ours in both cases: Paper would keep a custom icon on a chosen chip, leaving only color to tell.
  const glyph = shown ? () => <Icon name={shown} tone={disabled ? 'tertiary' : 'primary'} /> : undefined;
  const chip = (
    <PaperChip
      accessibilityLabel={label}
      icon={glyph}
      selected={selected}
      showSelectedCheck={false}
      onPress={onPress}
      disabled={disabled}
      // Paper's chip is lower than a touch target, and only its inner area takes the touch.
      hitSlop={{ top: space[2], bottom: space[2] }}
      maxFontSizeMultiplier={compactMaxFontScale}
      style={[styles.chip, onPress && styles.target]}>
      {label}
    </PaperChip>
  );
  if (onPress) return chip;

  // Paper marks a chip without onPress as disabled, so screen readers get the label alone.
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={label}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {chip}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { alignSelf: 'flex-start', justifyContent: 'center' },
  target: { minHeight: minTouchTarget },
});
