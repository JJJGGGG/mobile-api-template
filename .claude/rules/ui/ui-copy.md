---
name: ui-copy
description: All UI text goes through i18n (English source); icons instead of emoji.
paths:
  - "apps/mobile/src/app/**/*.tsx"
  - "apps/mobile/src/components/**/*.tsx"
  - "apps/mobile/src/features/*/components/**/*.tsx"
  - "apps/mobile/src/i18n/**"
  - "apps/mobile/variants/**"
---

# UI copy

- **Decision:** All UI copy, including accessibility labels, goes through `src/i18n` with `useT()`, and is never hard-coded.
  - **Why:** A second language then needs no code changes.
  - **Implications:**
    - `en.ts` is the source; another language is typed as `Messages`, so a missing or extra key fails typecheck.
    - How to add text or a language is in `docs/i18n.md`.
    - Primitives take their text as props; the text they own, such as a menu's close label, comes from `useT()` too.
    - Build variants are the exception: their labels, selectors and the showcase, in `apps/mobile/variants/`, are untranslated English. (user)

- **Decision:** UI copy is short and plain, and speaks to the user as "you". (Claude) <!-- adapt: the app's tone -->
  - **Why:** It reads the same on every screen and translates well.

- **Decision:** The UI uses icons, never emoji.
  - **Why:** Icons follow the design system's colors and sizes, while emoji render differently on each platform.

- **Decision:** The configuration error screen shows the fixed English `reason` from `src/config/env.ts` untranslated, under a translated title and hint. (Claude)
  - **Why:** It is a developer diagnostic, which an end user never sees in a correctly built app.
