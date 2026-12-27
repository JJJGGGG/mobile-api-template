// The icons of the app, named by what they mean, adapted per app. UI draws only these, through
// the Icon, Button and IconButton primitives.
import type MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';

type Glyph = ComponentProps<typeof MaterialCommunityIcons>['name'];

export const icons = {
  // Status
  success: 'check-circle',
  error: 'alert-circle',
  warning: 'alert',
  info: 'information',
  // Actions and affordances
  check: 'check',
  close: 'close',
  expand: 'menu-down',
  externalLink: 'open-in-new',
} as const satisfies Record<string, Glyph>;

export type IconName = keyof typeof icons;
