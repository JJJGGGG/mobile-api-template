import { Chip } from '@/components/ui/chip';
import { Stack } from '@/components/ui/stack';

export const BUILD_VARIANT_MARKER = '__BUILD_VARIANT_DEMO__';

export function BuildLabel() {
  return (
    <Stack direction="horizontal">
      <Chip label="DEMO" />
    </Stack>
  );
}
