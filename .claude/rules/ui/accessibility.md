---
name: accessibility
description: Accessibility rules and open items for the app's UI.
paths:
  - "apps/mobile/src/**/*.tsx"
  - "apps/mobile/src/theme/**"
  - "apps/mobile/variants/**"
---

# Accessibility

- **Decision:** The app meets WCAG 2.2 AA.
  - **Why:** The app must be usable by people with visual, motor or hearing impairments, and AA is the widely accepted standard.
  - **Implications:**
    - Text has a contrast of at least 4.5:1 and UI boundaries at least 3:1, so every new color pair is added to `src/theme/contrast.test.ts` before it is used.
    - Every pressable element has an accessible name and a role.
    - State changes (such as loading, success or errors) are announced to screen readers.
    - `accessibilityLiveRegion` works only on Android, so a status message also needs `useAnnouncement` for iOS; today only a field's error calls it, and a loading `Button` only marks itself busy.
    - Meaning is never shown by color alone.
    - `Skeleton` stops while the system's reduce-motion setting is on; other motion doesn't yet (see "Open items").

- **Decision:** Every pressable element is at least 44pt (iOS) or 48dp (Android), using `minTouchTarget` or `hitSlop`.
  - **Why:** These are Apple's and Google's design guideline sizes, stricter than the 24px WCAG AA minimum.

- **Decision:** All text scales with the system font size, and only badges and chips cap it.
  - **Why:** Badges and chips break their layout at very large sizes, while other text must scale freely.
  - **Implications:**
    - Paper's `TextInput` and `HelperText` cap scaling by default, so a field removes the cap and doesn't use `HelperText`.

## Open items

- The backdrop of a `Dialog` is read by screen readers as "Close modal", in English in every language, because Paper's `Dialog` has no prop for that label. Accepted for now. (user)
- `Spinner`, an indeterminate `ProgressBar` and the `Select` and `Dialog` transitions keep moving while reduce motion is on. (Claude)
