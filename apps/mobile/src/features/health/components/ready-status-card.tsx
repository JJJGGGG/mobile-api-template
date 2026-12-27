import { AppText } from '@/components/ui/app-text';
import { useT } from '@/i18n';
import { useReadyHealth } from '../hooks';
import { HealthCard } from './health-card';

export function ReadyStatusCard() {
  const t = useT();
  const query = useReadyHealth();
  const { data } = query;

  return (
    <HealthCard title={t.health.ready.title} query={query}>
      {data && (
        <>
          <AppText variant="bodyStrong" tone={data.status === 'ok' ? 'success' : 'danger'}>
            {t.health.ready.status[data.status]}
          </AppText>
          <AppText tone="secondary">{t.health.ready.database[data.checks.database]}</AppText>
        </>
      )}
    </HealthCard>
  );
}
