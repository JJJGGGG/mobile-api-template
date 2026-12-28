import { Badge } from '@/components/ui/badge';
import { Card, Divider } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Image } from '@/components/ui/image';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Stack } from '@/components/ui/stack';
import { type IconName, icons } from '@/theme';
import { Section } from './showcase-section';

export const BUILD_VARIANT_MARKER = '__BUILD_VARIANT_DEV__';

const iconNames = Object.keys(icons).filter((name): name is IconName => name in icons);

export function ShowcaseDisplay() {
  return (
    <>
      <Section title="Icons">
        {iconNames.map((name) => (
          <Stack key={name} direction="horizontal" gap={2} align="center">
            <Icon name={name} />
            <AppText>{name}</AppText>
          </Stack>
        ))}
      </Section>
      <Section title="Labels">
        <Stack direction="horizontal" gap={2} align="center" wrap>
          <Badge accessibilityLabel="Unread" />
          <Badge accessibilityLabel="3 unread" count={3} />
          <Badge accessibilityLabel="More than 99 unread" count={120} />
          <Chip label="Label chip" />
          <Chip label="With icon" icon="info" />
        </Stack>
        <Divider />
        <Card variant="raised">
          <AppText>Raised card</AppText>
        </Card>
      </Section>
      <Section title="Loading">
        <Spinner accessibilityLabel="Loading" />
        <ProgressBar accessibilityLabel="Progress" progress={0.6} />
        <ProgressBar accessibilityLabel="Loading bar" />
        <Skeleton width="full" height="sm" />
      </Section>
      <Section title="Image">
        {/* No host is listed by default, so this shows what a refused address looks like. */}
        <Image source={{ uri: 'https://example.com/a.png' }} alt="Image from an unlisted host" width="full" height="sm" />
      </Section>
    </>
  );
}
