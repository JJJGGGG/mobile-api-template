import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { space, useTokens } from '@/theme';

type ScreenProps = {
  children: ReactNode;
  style?: ViewStyle;
};

/** The canvas of a page, and the padding that keeps its content inside the safe area. */
function useScreenStyles(style: ViewStyle | undefined) {
  const insets = useSafeAreaInsets();
  const { color } = useTokens();
  return {
    root: [styles.root, { backgroundColor: color.background.canvas }],
    inner: [styles.padded, { paddingTop: insets.top + space[4], paddingBottom: insets.bottom + space[4] }, style],
  };
}

export function Screen({ children, style }: ScreenProps) {
  const { root, inner } = useScreenStyles(style);
  return <View style={[...root, ...inner]}>{children}</View>;
}

export function ScrollScreen({ children, style }: ScreenProps) {
  const { root, inner } = useScreenStyles(style);
  return (
    <ScrollView style={root} contentContainerStyle={inner}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  padded: { paddingHorizontal: space[4], gap: space[4] },
});
