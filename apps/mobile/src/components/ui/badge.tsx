import { StyleSheet } from 'react-native';
import { Badge as PaperBadge } from 'react-native-paper';
import { compactMaxFontScale, iconSize, space } from '@/theme';

/** Larger counts are shown as this many and a plus. */
const MAX_COUNT = 99;

type BadgeProps = {
  /** What the badge says to a screen reader, such as "3 unread messages". */
  accessibilityLabel: string;
  /** Without a count the badge is a dot. */
  count?: number;
};

export function Badge({ accessibilityLabel, count }: BadgeProps) {
  const dot = count === undefined;
  return (
    <PaperBadge
      accessible
      accessibilityLabel={accessibilityLabel}
      maxFontSizeMultiplier={compactMaxFontScale}
      size={dot ? space[2] : iconSize.md}
      style={styles.badge}>
      {dot ? undefined : count > MAX_COUNT ? `${MAX_COUNT}+` : count}
    </PaperBadge>
  );
}

const styles = StyleSheet.create({ badge: { alignSelf: 'flex-start' } });
