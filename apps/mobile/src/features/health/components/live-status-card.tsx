import { AppText } from '@/components/ui/app-text';
import { useT } from '@/i18n';
import { useLiveHealth } from '../hooks';
import { HealthCard } from './health-card';

export function LiveStatusCard() {
  const t = useT();
  const query = useLiveHealth();
  const { data } = query;

  return (
    <HealthCard title={t.health.live.title} query={query}>
      {data && (
        <>
          <AppText variant="bodyStrong" tone={data.status === 'ok' ? 'success' : 'danger'}>
            {t.health.live.status[data.status]}
          </AppText>
          <AppText tone="secondary">{`${t.health.version}: ${data.version}`}</AppText>
        </>
      )}
    </HealthCard>
  );
}
