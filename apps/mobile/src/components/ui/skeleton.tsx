import { useEffect } from 'react';
import Animated, { cancelAnimation, ReduceMotion, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { blockSize, pulse, radius as radii, useTokens } from '@/theme';
import { useReduceMotion } from './use-reduce-motion';

type SkeletonProps = {
  width: keyof typeof blockSize;
  height: keyof typeof blockSize;
  radius?: keyof typeof radii;
};

/** A placeholder block for content that is loading. Screen readers skip it: say what loads with a Spinner or text. */
export function Skeleton({ width, height, radius = 'sm' }: SkeletonProps) {
  const { color } = useTokens();
  const reduceMotion = useReduceMotion();
  const opacity = useSharedValue<number>(pulse.opaque);

  useEffect(() => {
    if (reduceMotion) return;
    // Never: Reanimated's own check reads the setting once at startup, and useReduceMotion follows it.
    const fade = withTiming(pulse.faded, { duration: pulse.halfMs, reduceMotion: ReduceMotion.Never });
    opacity.set(withRepeat(fade, -1, true, undefined, ReduceMotion.Never));
    return () => {
      cancelAnimation(opacity);
      opacity.set(pulse.opaque);
    };
  }, [reduceMotion, opacity]);

  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="skeleton"
      style={[
        { width: blockSize[width], height: blockSize[height], borderRadius: radii[radius], backgroundColor: color.surface.muted },
        animated,
      ]}
    />
  );
}
