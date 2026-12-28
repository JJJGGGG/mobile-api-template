import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Stack } from '@/components/ui/stack';

export const BUILD_VARIANT_MARKER = '__BUILD_VARIANT_DEV__';

export function BuildLabel() {
  return (
    <Stack direction="horizontal" gap={2} align="center" wrap>
      <Chip label="DEV" />
      <Button variant="tertiary" label="Showcase" href="/showcase" />
    </Stack>
  );
}
