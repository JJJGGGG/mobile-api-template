import type { ReactNode } from 'react';
import { Portal } from 'react-native-paper';

/**
 * Where the dialogs and menus below it are drawn. Internal to the design system: the root layout
 * places it inside the app's providers, so that what a dialog shows can use them, and a sheet route
 * places its own, so that they open inside the sheet.
 */
export function PortalHost({ children }: { children: ReactNode }) {
  return <Portal.Host>{children}</Portal.Host>;
}
