import { StyleSheet, View } from 'react-native';
import { borderWidth, type ColorRoles, type IconName, radius, space, useTokens } from '@/theme';
import { AppText } from './app-text';
import { Icon } from './icon';
import { Pressable } from './pressable';
import { Spinner } from './spinner';
import type { Tone } from './tone';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive';

export type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  accessibilityHint?: string;
};

const labelTones: Record<ButtonVariant, Tone> = {
  primary: 'onAction',
  secondary: 'primary',
  tertiary: 'accent',
  destructive: 'danger',
};

function containerStyle(color: ColorRoles, variant: ButtonVariant, state: { pressed: boolean; inactive: boolean }) {
  const outlined = variant === 'secondary' || variant === 'destructive';
  const border = outlined && { borderWidth: borderWidth.thin, borderColor: color.border.strong };
  if (state.inactive) {
    const disabled = { backgroundColor: color.surface.muted, borderColor: color.surface.muted };
    return variant === 'tertiary' ? null : [border, disabled];
  }
  if (variant === 'primary') {
    return { backgroundColor: state.pressed ? color.action.primaryPressed : color.action.primary };
  }
  return [border, state.pressed && { backgroundColor: color.surface.muted }];
}

// Built on our Pressable and not on Paper's Button, which cuts a long label to one line.
export function Button({ label, onPress, variant = 'primary', icon, disabled, loading, accessibilityHint }: ButtonProps) {
  const { color } = useTokens();
  const inactive = Boolean(disabled || loading);
  const tone = inactive ? 'tertiary' : labelTones[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: Boolean(loading) }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [styles.base, containerStyle(color, variant, { pressed, inactive })]}>
      <View style={styles.content}>
        {loading ? (
          <Spinner accessibilityLabel={label} size="md" tone={tone} />
        ) : (
          icon && <Icon name={icon} tone={tone} />
        )}
        <AppText variant="label" tone={tone} style={styles.label}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignSelf: 'flex-start',
    paddingHorizontal: space[4],
    paddingVertical: space[2],
    borderRadius: radius.md,
    alignItems: 'center',
  },
  content: { flexDirection: 'row', alignItems: 'center', gap: space[2], flexShrink: 1 },
  label: { flexShrink: 1, textAlign: 'center' },
});
