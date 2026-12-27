import type { ReactNode } from 'react';
import { Portal } from 'react-native-paper';

/**
 * Where the dialogs and menus below it are drawn. Internal to the design system: it is placed once
 * inside the app's providers, so that what a dialog shows can use them.
 */
export function PortalHost({ children }: { children: ReactNode }) {
  return <Portal.Host>{children}</Portal.Host>;
}
