import { Text, type TextProps } from 'react-native';
import { compactMaxFontScale, type, type TypeRole, useTokens } from '@/theme';
import { type Tone, toneColor } from './tone';

// No dataDetectorType: text written by users never becomes a link or other detected data.
type AppTextProps = Omit<TextProps, 'dataDetectorType'> & {
  variant?: TypeRole;
  tone?: Tone;
  /** Caps font scaling for compact UI such as badges and chips. */
  compact?: boolean;
};

export function AppText({ variant = 'body', tone = 'primary', compact, style, ...rest }: AppTextProps) {
  const { color } = useTokens();
  return (
    <Text
      maxFontSizeMultiplier={compact ? compactMaxFontScale : undefined}
      style={[type[variant], { color: toneColor(color, tone) }, style]}
      {...rest}
      dataDetectorType="none"
    />
  );
}
