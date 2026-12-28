import type { ReactNode } from 'react';
import { AppText } from '@/components/ui/app-text';
import { Card } from '@/components/ui/card';

export const BUILD_VARIANT_MARKER = '__BUILD_VARIANT_DEV__';

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {title}
      </AppText>
      {children}
    </Card>
  );
}
