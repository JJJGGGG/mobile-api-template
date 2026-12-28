import { StyleSheet, Text, type TextProps } from 'react-native';
import { emphasisWeight, numericVariant, type, type TypeRole, useTokens } from '@/theme';
import { type Tone, toneColor } from './tone';

// No dataDetectorType: text written by users never becomes a link or other detected data.
type AppTextProps = Omit<TextProps, 'dataDetectorType'> & {
  variant?: TypeRole;
  tone?: Tone;
  /** The emphasis weight, on any role. */
  strong?: boolean;
  /** Tabular numbers, on any role. */
  numeric?: boolean;
};

export function AppText({ variant = 'body', tone = 'primary', strong, numeric, style, ...rest }: AppTextProps) {
  const { color } = useTokens();
  return (
    <Text
      style={[
        type[variant],
        strong && styles.strong,
        numeric && styles.numeric,
        { color: toneColor(color, tone) },
        style,
      ]}
      {...rest}
      dataDetectorType="none"
    />
  );
}

const styles = StyleSheet.create({
  strong: { fontWeight: emphasisWeight },
  numeric: { fontVariant: numericVariant },
});
