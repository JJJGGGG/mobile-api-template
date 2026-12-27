import type { ReactNode } from 'react';
import { View } from 'react-native';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Stack } from '@/components/ui/stack';
import { useT } from '@/i18n';
import { HealthUnavailableError } from '../model';

interface HealthQuery {
  isPending: boolean;
  isFetching: boolean;
  error: Error | null;
  refetch: () => unknown;
}

interface HealthCardProps {
  title: string;
  query: HealthQuery;
  /** The status, shown when the last check succeeded. */
  children: ReactNode;
}

function Checking() {
  const t = useT();
  return (
    <Stack gap={2}>
      {/* One element, or a screen reader says the text twice. */}
      <View accessible accessibilityLabel={t.health.checking}>
        <Stack direction="horizontal" gap={2} align="center">
          <Spinner accessibilityLabel={t.health.checking} size="md" />
          <AppText tone="secondary">{t.health.checking}</AppText>
        </Stack>
      </View>
      <Skeleton width="full" height="sm" />
    </Stack>
  );
}

function Problem({ error }: { error: Error }) {
  const t = useT();
  const problem = error instanceof HealthUnavailableError ? error.problem : 'server';
  return <AppText tone="danger">{t.health.problem[problem]}</AppText>;
}

/** The frame of a health check: its loading and error states, and a way to check again. */
export function HealthCard({ title, query, children }: HealthCardProps) {
  const t = useT();
  const { isPending, isFetching, error, refetch } = query;
  const result = error ? <Problem error={error} /> : <Stack gap={1}>{children}</Stack>;

  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {title}
      </AppText>
      <View accessibilityLiveRegion="polite">{isPending ? <Checking /> : result}</View>
      {/* Always there: a retry with no data yet is pending again, and must not remove its own button.
      It spins only while there is something to show, so a card never has two spinners. */}
      <Button
        variant="secondary"
        label={t.health.again}
        disabled={isPending}
        loading={isFetching && !isPending}
        onPress={() => void refetch()}
      />
    </Card>
  );
}
