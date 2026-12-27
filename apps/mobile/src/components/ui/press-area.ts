import { radius, space } from '@/theme';

/**
 * Gives a press highlight room on both sides of the content, without moving the content: the equal
 * negative margin takes back the padding. Internal to ui/.
 */
export const pressArea = {
  paddingHorizontal: space[2],
  marginHorizontal: -space[2],
  borderRadius: radius.sm,
} as const;
