import { AppText } from '@/components/ui/app-text';
import { ShowcaseControls } from './showcase-controls';
import { ShowcaseDisplay } from './showcase-display';
import { ShowcaseTheme } from './showcase-theme';

export const BUILD_VARIANT_MARKER = '__BUILD_VARIANT_DEV__';

export function Showcase() {
  return (
    <>
      <AppText variant="display" accessibilityRole="header">
        Showcase
      </AppText>
      <ShowcaseTheme />
      <ShowcaseDisplay />
      <ShowcaseControls />
    </>
  );
}
