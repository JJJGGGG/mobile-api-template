import { StyleSheet } from 'react-native';
import { ProgressBar as PaperProgressBar } from 'react-native-paper';
import { radius, space, useTokens } from '@/theme';

type ProgressBarProps = {
  /** What is progressing, for screen readers. */
  accessibilityLabel: string;
  /** From 0 to 1. Without it the bar is indeterminate. */
  progress?: number;
};

export function ProgressBar({ accessibilityLabel, progress }: ProgressBarProps) {
  const { color } = useTokens();
  return (
    <PaperProgressBar
      accessibilityLabel={accessibilityLabel}
      progress={progress}
      indeterminate={progress === undefined}
      color={color.action.primary}
      style={[styles.bar, { backgroundColor: color.surface.muted }]}
    />
  );
}

const styles = StyleSheet.create({ bar: { height: space[1], borderRadius: radius.full } });
