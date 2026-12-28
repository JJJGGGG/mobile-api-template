---
name: ui-components
description: UI is built only from our primitives; the list of them and what may be used besides.
paths:
  - "apps/mobile/src/**/*.{ts,tsx}"
  - "apps/mobile/variants/**"
---

# UI components

- **Decision:** Build UI only from our primitives in `@/components/ui`; never use a UI primitive that we didn't define (from react-native-paper, React Native or any other library) unless the user permits it, and never add a new primitive unless the user permits it. (user)
  - **Why:** Tokens and accessibility are then decided in one place.
  - **Implications:**
    - If a primitive seems to be missing, stop and ask the user.
    - Lint rejects `react-native-paper`, `@expo/vector-icons`, and React Native's `Pressable`, `Button`, `TextInput`, `Modal`, `Text`, `Image`, `Switch`, `ActivityIndicator` and `Touchable*` outside `src/components/ui/`.
    - `src/app/_layout.tsx` and `src/theme/paper-theme.ts` may import only what they need to set up Paper.
    - `import type` and `export type` pass the ban, as they draw nothing. (Claude)
    - Test files are exempt, so a test may import a UI library. (user)
    - Lint doesn't see every UI element, such as `Animated.Text`; the rule covers it all the same. (Claude)
    - What the section "What may be used besides" permits is not a finding.
    - Apps may change the primitives.

## The primitives

In `apps/mobile/src/components/ui/`, one file each (`Divider` is in `card.tsx`), with typed props, tokens only, a test and a place in the `dev` showcase.

| Primitive | What it is |
|---|---|
| `AppText` | Text, with `variant` (type role), `tone`, `strong` and `numeric`. |
| `Icon` | Only the names in `theme/icons.ts`; size and tone from tokens. |
| `Pressable` | A tappable thing that doesn't look like a button; `accessibilityRole` `button` or `link` is required, and exactly one of `onPress` or `href`. |
| `Button` | `primary`, `secondary`, `tertiary` or `destructive`; icon, loading, disabled, hint; exactly one of `onPress` or `href`. |
| `IconButton` | An icon alone, with a required `accessibilityLabel`; `selected`. |
| `TextField` | Label, helper, error. |
| `Select` | A field that opens a menu: `options`, `value`, `onChange`, helper, error, disabled. |
| `Switch`, `Checkbox`, `Radio` | A labelled control, pressable as a whole row. |
| `Spinner` | Indeterminate loading, with an `accessibilityLabel`. |
| `ProgressBar` | Determinate with `progress`, indeterminate without. |
| `Skeleton` | A pulsing placeholder; still while the system's reduce-motion setting is on. |
| `Badge` | A count, or a dot; `accessibilityLabel` required. |
| `Chip` | A short tag, selectable or not. |
| `Image` | A bundled or on-device image, or one from a listed host, with required `alt`. |
| `Card`, `Divider` | A surface, and a line. |
| `Stack` | A column or row, with `gap` and `padding` from the space scale. |
| `Dialog` | Title, message or children, and actions drawn as `Button`s. |

The other files of the folder (`useAnnouncement`, `useReduceMotion`, `PortalHost`, the field, control row, press area and tone helpers) are internal to it, except that the root layout and sheet routes place `PortalHost`.

## What may be used besides

- **Decision:** `View`, `ScrollView` and `FlatList` are allowed outside `ui/`, `Stack` being preferred to `View`. (user)
  - **Why:** No primitive replaces scrolling and lists.

- **Decision:** A `Button` or `Pressable` that opens a route takes `href`, which it gives to expo-router's `Link` inside `ui/`. (user)
  - **Why:** A button with no action still fails typecheck, and a link needs no empty `onPress`.
  - **Implications:**
    - `Link` is not used outside `ui/`; lint doesn't check it. (Claude)
    - `Button` with `href` is announced as a button, and `Pressable` as its `accessibilityRole` says. (Claude)
    - `Dialog` actions take `onPress` only, because opening a route would leave the dialog open. (Claude)

- **From decision:** Links open only through `ExternalLink`, and routes are literal app paths (`mobile-architecture.md`).
  - **Implications:**
    - The caller of `href` passes the literal path; `ui/` only forwards it.

## Bottom sheets

- **Decision:** A bottom sheet is a route with expo-router's `formSheet` presentation, and it places its own `PortalHost`. (user)
  - **Why:** Dialogs and menus are drawn at the nearest host, and the root one is outside the sheet.
  - **Implications:**
    - A dialog in a sheet is confined to the sheet's area.
    - The sample is in `docs/design-system.md`.

## Patterns and labels

- **Decision:** A press highlight reaches past the content on both sides, and the content doesn't move. (user: it must look production-ready; the way of doing it is Claude's)
  - **Why:** A highlight flush against the text looks unfinished, and plain padding would break the alignment with the rest of the screen.
  - **Implications:**
    - `Pressable` does it; `Button` and `Select` draw their own box and don't, and the rows of `Switch`, `Checkbox` and `Radio` run to the borders of their container (next decision).
    - It is the `paddingHorizontal` and `marginHorizontal` of the area, so a caller's `padding` or `margin` shorthand doesn't replace them. (Claude)
    - Content narrower than the touch target takes less room in a row than its touch area, so neighbours can overlap it; use `IconButton` for an icon alone. (Claude)

- **Decision:** The press highlight of a `Switch`, `Checkbox` or `Radio` row runs to the borders of its card or screen, with square corners. (user)
  - **Why:** A highlight that reaches a little past the chips and fields looks misaligned.
  - **Implications:**
    - A row assumes its container has `space[4]` of horizontal padding, as `Card` and `Screen` do; in a `Dialog`, which has more, the highlight stops short of the borders. (Claude)

- **Decision:** The template has no patterns (list rows, banners, empty or error states) and no product components; each app builds its own on the primitives. (user)
  - **Why:** A pattern depends on the product.
- **Decision:** The labels of `Switch`, `Checkbox` and `Radio`, and a field's helper and error text, are indented by `space[2]`; chips and fields keep Paper's own padding. (user: the look; the amount is Claude's)
  - **Why:** It is the look the user chose on the phone.
  - **Implications:**
    - A row's label is inset by that step inside its container's padding; its control gets no extra step. (user)

- **Decision:** `Button` is built on Paper's `TouchableRipple`, so a label that doesn't fit wraps. (user)
  - **Why:** Large system text and translations must not cut a button's label.
  - **Implications:**
    - `IconButton` has no label to wrap and stays Paper's.
- **Decision:** Keep button and chip labels short. (user)
  - **Why:** A long label wraps a button and cuts a chip.
  - **Implications:**
    - A chip's label may stay on one line, as Paper draws it.
- **Decision:** `Select` draws its own rows inside Paper's `Menu`, so a long option label wraps. (Claude)
  - **Why:** Paper's `Menu.Item` cuts a label to one line.
- **Decision:** `Dialog` is Paper's `Dialog`. (user)
  - **Why:** It is the maintained component for it.
  - **Implications:**
    - Its backdrop's label can't be translated; see the open item in `accessibility.md`.
- **Decision:** `Checkbox` and `Radio` use Paper's Android style on both platforms. (Claude)
  - **Why:** Paper's iOS style draws nothing while unchecked.
- **From decision:** `Image` loads only from listed hosts (`mobile-architecture.md`).
  - **Implications:**
    - Besides those, `Image` takes only bundled and on-device files.

## Open items

- Bottom sheets are not checked on iOS: whether a `Select` menu or a `Dialog` opens above the sheet, and whether the keyboard covers a field.
