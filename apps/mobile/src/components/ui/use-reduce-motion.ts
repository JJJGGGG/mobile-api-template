import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** The system's reduce-motion setting, followed while the app runs. Internal to ui/.
 * Not Reanimated's useReducedMotion, which keeps the value from startup. */
export function useReduceMotion(): boolean {
  // Still until the setting is known, so nothing moves for someone who turned motion off.
  const [reduceMotion, setReduceMotion] = useState(true);
  useEffect(() => {
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    return () => subscription.remove();
  }, []);
  return reduceMotion;
}
