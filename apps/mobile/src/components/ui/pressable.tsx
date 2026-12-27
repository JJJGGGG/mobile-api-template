import { type Href, Link } from 'expo-router';
import type { ReactElement } from 'react';
import { type PressableStateCallbackType, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { TouchableRipple, type TouchableRippleProps } from 'react-native-paper';
import { minTouchTarget } from '@/theme';
import { pressArea } from './press-area';

/** A literal path inside the app, also checked against the app's routes where they are typed. */
export type AppPath = Href & `/${string}`;

/** Exactly one of the two: what a press does, or the route it opens. */
export type PressAction = { onPress: () => void; href?: never } | { href: AppPath; onPress?: never };

type PressableProps = Pick<
  TouchableRippleProps,
  'accessibilityLabel' | 'accessibilityHint' | 'accessibilityState' | 'disabled'
> & PressAction & {
  accessibilityRole: 'button' | 'link';
  style?: StyleProp<ViewStyle> | ((state: PressableStateCallbackType) => StyleProp<ViewStyle>);
  /** One element: group several in a Stack. */
  children: ReactElement;
};

type SurfaceProps = Omit<TouchableRippleProps, 'style'> & { surfaceStyle: TouchableRippleProps['style'] };

// Link's asChild drops a style function and throws on a style array of its child, so the style
// reaches the ripple under another name, which Link doesn't merge.
function Surface({ surfaceStyle, ...props }: SurfaceProps) {
  return <TouchableRipple {...props} borderless style={surfaceStyle} />;
}

/** A tappable area with press feedback, for things that don't look like a button. */
export function Pressable({ style, children, href, ...rest }: PressableProps) {
  const surface = (
    <Surface
      {...rest}
      // Link gives its child the role "link"; the caller's role is the one announced.
      role={rest.accessibilityRole}
      // The minimum comes last, so no caller style can shrink the target.
      surfaceStyle={
        typeof style === 'function'
          ? (state) => [styles.content, style(state), styles.target]
          : [styles.content, style, styles.target]
      }>
      {children}
    </Surface>
  );
  if (href === undefined) return surface;
  return (
    <Link href={href} asChild>
      {surface}
    </Link>
  );
}

const styles = StyleSheet.create({
  content: { ...pressArea, justifyContent: 'center' },
  target: { minHeight: minTouchTarget, minWidth: minTouchTarget },
});
