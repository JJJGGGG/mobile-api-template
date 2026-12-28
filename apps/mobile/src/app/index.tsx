import { BuildLabel } from '@/components/app/build-label';
import { ScrollScreen } from '@/components/app/screen';
import { AppText } from '@/components/ui/app-text';
import { LiveStatusCard, ReadyStatusCard } from '@/features/health';
import { useT } from '@/i18n';

export default function HomeScreen() {
  const t = useT();
  return (
    <ScrollScreen>
      <AppText variant="display" accessibilityRole="header">
        {t.home.title}
      </AppText>
      <BuildLabel />
      <LiveStatusCard />
      <ReadyStatusCard />
    </ScrollScreen>
  );
}
