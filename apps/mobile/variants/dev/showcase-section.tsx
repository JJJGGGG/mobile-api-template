import type { ReactNode } from 'react';
import { AppText } from '@/components/ui/app-text';
import { Card } from '@/components/ui/card';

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
