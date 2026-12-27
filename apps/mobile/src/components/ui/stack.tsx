import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { space } from '@/theme';

type Space = keyof typeof space;

type StackProps = {
  children: ReactNode;
  direction?: 'vertical' | 'horizontal';
  gap?: Space;
  padding?: Space;
  align?: ViewStyle['alignItems'];
  justify?: ViewStyle['justifyContent'];
  wrap?: boolean;
};

/** Lays its children out in a column or a row, spaced by the space scale. */
export function Stack({ children, direction = 'vertical', gap, padding, align, justify, wrap }: StackProps) {
  return (
    <View
      style={[
        direction === 'horizontal' && styles.row,
        wrap && styles.wrap,
        { gap: gap && space[gap], padding: padding && space[padding], alignItems: align, justifyContent: justify },
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  wrap: { flexWrap: 'wrap' },
});
