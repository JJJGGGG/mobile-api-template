import { StyleSheet } from 'react-native';
import { IconButton as PaperIconButton } from 'react-native-paper';
import { borderWidth, type IconName, minTouchTarget, radius, useTokens } from '@/theme';
import { Icon } from './icon';

type IconButtonProps = {
  icon: IconName;
  /** Required: an icon alone says nothing to a screen reader. */
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
  selected?: boolean;
};

export function IconButton({ icon, accessibilityLabel, onPress, disabled, selected }: IconButtonProps) {
  const { color } = useTokens();
  return (
    <PaperIconButton
      icon={() => <Icon name={icon} size="lg" tone={disabled ? 'tertiary' : 'secondary'} />}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: Boolean(disabled), selected }}
      disabled={disabled}
      onPress={onPress}
      // A ring, so the selected state doesn't depend on color alone.
      style={[styles.target, selected && { borderWidth: borderWidth.thick, borderColor: color.border.strong }]}
    />
  );
}

const styles = StyleSheet.create({
  target: { width: minTouchTarget, height: minTouchTarget, borderRadius: radius.full, margin: 0 },
});
