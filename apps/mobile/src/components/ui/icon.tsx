import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { type IconName, icons, iconSize, useTokens } from '@/theme';
import { type Tone, toneColor } from './tone';

type IconProps = {
  name: IconName;
  size?: keyof typeof iconSize;
  tone?: Tone;
  /** Only for an icon that says something no text next to it says. Without it the icon is not read. */
  accessibilityLabel?: string;
};

export function Icon({ name, size = 'md', tone = 'primary', accessibilityLabel }: IconProps) {
  const { color } = useTokens();
  const spoken = accessibilityLabel !== undefined;
  return (
    <MaterialCommunityIcons
      name={icons[name]}
      size={iconSize[size]}
      color={toneColor(color, tone)}
      accessible={spoken}
      accessibilityRole={spoken ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityElementsHidden={!spoken}
      importantForAccessibility={spoken ? 'yes' : 'no'}
    />
  );
}
