import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useT } from '@/i18n';
import { space } from '@/theme';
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

/** The frame of a health check: its loading and error states, and a way to check again. */
export function HealthCard({ title, query, children }: HealthCardProps) {
  const t = useT();
  const { isPending, isFetching, error, refetch } = query;
  const problem = error instanceof HealthUnavailableError ? error.problem : 'server';

  return (
    <Card>
      <AppText variant="heading" accessibilityRole="header">
        {title}
      </AppText>
      <View style={styles.status} accessibilityLiveRegion="polite">
        {isPending && <AppText tone="secondary">{t.health.checking}</AppText>}
        {error ? <AppText tone="danger">{t.health.problem[problem]}</AppText> : children}
      </View>
      {/* Always there: a retry with no data yet is pending again, and must not remove its own button. */}
      <Button variant="secondary" label={t.health.again} loading={isFetching} onPress={() => void refetch()} />
    </Card>
  );
}

const styles = StyleSheet.create({
  status: { gap: space[1] },
});
