import { ActivityIndicator } from 'react-native-paper';
import { iconSize, useTokens } from '@/theme';
import { type Tone, toneColor } from './tone';

type SpinnerProps = {
  /** What is loading, for screen readers. */
  accessibilityLabel: string;
  size?: keyof typeof iconSize;
  tone?: Tone;
};

export function Spinner({ accessibilityLabel, size = 'lg', tone = 'accent' }: SpinnerProps) {
  const { color } = useTokens();
  return <ActivityIndicator accessibilityLabel={accessibilityLabel} size={iconSize[size]} color={toneColor(color, tone)} />;
}
