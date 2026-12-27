import type { ColorRoles } from '@/theme';

/** The color roles that text and icons can take. */
export type Tone = 'primary' | 'secondary' | 'tertiary' | 'accent' | 'danger' | 'success' | 'onAction' | 'onInverse';

export function toneColor(color: ColorRoles, tone: Tone): string {
  return {
    primary: color.text.primary,
    secondary: color.text.secondary,
    tertiary: color.text.tertiary,
    accent: color.text.accent,
    danger: color.status.danger.text,
    success: color.status.success.text,
    onAction: color.text.onAction,
    onInverse: color.text.onInverse,
  }[tone];
}
