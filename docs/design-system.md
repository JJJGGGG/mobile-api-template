# Design system

The app's visual language: the primitives, the tokens they use, and what each app adapts. The rules that code follows are in `.claude/rules/ui/`.

<!-- adapt: the app's visual direction, in two or three lines -->

**Direction:** not chosen yet. The token files hold placeholder values: a grey scale and one blue.

## The rule

UI is built only from our primitives in `@/components/ui`. No UI primitive from react-native-paper, React Native or another library is used, and no primitive is added, without the user's permission (`.claude/rules/ui/ui-components.md`).

Styling is `StyleSheet.create` with tokens from `@/theme`, with react-native-paper (MD3) inside the primitives, themed from the same tokens. There is no other styling library, and only a light color set.

## Primitives

What each one does and its props are in `.claude/rules/ui/ui-components.md`.

| Group | Primitives |
|---|---|
| Text and icons | `AppText`, `Icon` |
| Actions | `Pressable`, `Button`, `IconButton` |
| Forms | `TextField`, `Select`, `Switch`, `Checkbox`, `Radio` |
| Status | `Spinner`, `ProgressBar`, `Skeleton`, `Badge`, `Chip` |
| Display and layout | `Image`, `Card`, `Divider`, `Stack` |
| Overlays | `Dialog` |

The template has no patterns (list rows, banners, empty or error states) and no product components: each app builds its own on the primitives.

## Tokens

The values live in `apps/mobile/src/theme/`, not here.

| Role group | What it covers | File |
|---|---|---|
| `background`, `surface`, `text`, `action`, `border`, `status`, `shadow`, `scrim`, `noFill` | Every color, by role | `colors.ts` |
| `space` | A 4pt scale: gaps and padding | `tokens.ts` |
| `radius`, `borderWidth` | Corners and lines | `tokens.ts` |
| `type` | The roles `display`, `title`, `heading`, `body`, `label` and `caption` | `tokens.ts` |
| `emphasisWeight`, `numericVariant` | What `AppText`'s `strong` and `numeric` add to any role | `tokens.ts` |
| `fontFamily`, `compactMaxFontScale` | The font, and the cap for badges and chips | `tokens.ts` |
| `iconSize`, `blockSize`, `minTouchTarget` | Sizes | `tokens.ts` |
| `elevationFor`, `pulse`, `dialogBodyShare` | Shadows, the skeleton's fade, how tall a dialog's content gets | `tokens.ts` |
| `icons` | The icons, named by what they mean | `icons.ts` |

Colors and elevation are read with `useTokens()`; everything else is a plain import from `@/theme`.

`contrast.test.ts` holds every text and background pair and every boundary pair, and fails when a listed pair is below WCAG AA or a text or background role has no pair. A new border role is not caught.

## What each app adapts

| What | Where |
|---|---|
| Palette | `src/theme/colors.ts`, then `contrast.test.ts` |
| Font | `fontFamily` in `src/theme/tokens.ts`, plus its files and a loading step (`apps/mobile/CLAUDE.md`) |
| Shape and type scale | `src/theme/tokens.ts` |
| Icons | `src/theme/icons.ts` |
| Identity | The direction above, the app icon and splash image in `apps/mobile/assets/images/`, and the name in `app-identity.json` |
| Splash color | `backgroundColor` of `expo-splash-screen` in `apps/mobile/app.json`, which no token updates |

## Bottom sheets

A bottom sheet is a route with expo-router's `formSheet` presentation, not a component. Add to the layout how it is presented (`src/app/_layout.tsx`):

```tsx
<Stack screenOptions={{ headerShown: false }}>
  <Stack.Screen name="sheet" options={{ presentation: 'formSheet', sheetAllowedDetents: [0.75, 1] }} />
</Stack>
```

Then create the route, such as `src/app/sheet.tsx`, with its content wrapped in `PortalHost`:

```tsx
import { useState } from 'react';
import { ScrollView } from 'react-native';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { PortalHost } from '@/components/ui/portal-host';
import { Select } from '@/components/ui/select';
import { Stack } from '@/components/ui/stack';
import { TextField } from '@/components/ui/text-field';
import { useTokens } from '@/theme';

const options = [
  { value: 'short', label: 'Short' },
  { value: 'long', label: 'A longer option' },
] as const;

export default function SheetScreen() {
  const { color } = useTokens();
  const [choice, setChoice] = useState<'short' | 'long'>();
  const [text, setText] = useState('');
  const [asking, setAsking] = useState(false);
  const close = () => setAsking(false);

  return (
    <PortalHost>
      <ScrollView style={{ backgroundColor: color.surface.default }} keyboardShouldPersistTaps="handled">
        <Stack padding={4} gap={4}>
          <Select label="Option" options={options} value={choice} onChange={setChoice} />
          <Button label="Open dialog" onPress={() => setAsking(true)} />
          <TextField label="Name" value={text} onChangeText={setText} />
        </Stack>
      </ScrollView>
      <Dialog
        visible={asking}
        title="Title"
        actions={[{ label: 'Close', onPress: close }]}
        onDismiss={close}
      />
    </PortalHost>
  );
}
```

The sample's text goes through `useT()` in an app. Open the sheet with `<Button label="…" href="/sheet" />`.

- **Why `PortalHost`:** dialogs and `Select` menus are drawn at the nearest host. The root one is outside the sheet, and on iOS a sheet is a separate native screen, so they would be expected to open behind it. iOS is not checked. On an Android phone, `Select` opened above the sheet without the inner host too.
- **The trade-off:** a dialog is confined to the sheet's area, so on a short sheet it has little room.
- **Heights:** use fixed fractions. `fitToContents` is not tried, and `PortalHost` fills its parent, so it is not expected to work with it.
