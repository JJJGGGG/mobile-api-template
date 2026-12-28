---
name: design-tokens
description: Styling approach and design tokens (color, type, spacing, radius) for UI code and the theme.
paths:
  - "apps/mobile/src/app/**/*.tsx"
  - "apps/mobile/src/components/**/*.tsx"
  - "apps/mobile/src/features/*/components/**/*.tsx"
  - "apps/mobile/src/theme/**"
  - "apps/mobile/variants/**"
---

# Design tokens

The token roles and what an app adapts: `docs/design-system.md`.

- **Decision:** All UI is styled with `StyleSheet.create` plus react-native-paper (MD3), and no other styling library is added.
  - **Why:** One styling approach keeps the screens consistent and the design system in one place.

- **Decision:** Components never contain literal colors, font sizes, spacing or radii; they take them from `@/theme`.
  - **Why:** Tokens make every change happen in one place.
  - **Implications:**
    - A missing value is added as a new role in `src/theme/` first, keeping the scales small.
    - What lint rejects is in `apps/mobile/scripts/lint-bans.js`; it catches accidents, so the rest, such as a value held in a variable, is left to review.
    - Lint also misses sums (`4 + 4`), sizes written as strings (`'37%'`), `scale` and `rotate`, `flex`, `zIndex`, `aspectRatio`, size keys not in its list (such as `outlineWidth`), named colors (`'red'`) under keys not named like a color, a font or a negative number inside a ternary or fallback, and a negative size prop. (Claude)
    - Which files each ban covers is in the "Guards" section of `mobile-architecture.md`. (Claude)

- **Decision:** UI reads colors and elevation only through `useTokens()`; there is only a light color set for now. (user)
  - **Why:** Dark mode can then be added with a second color set and no component changes.
  - **Implications:**
    - Color-dependent styles are built inside the component; sizes and type roles are plain imports and can sit in `StyleSheet.create`.
    - `@/theme` doesn't export the color sets, and lint rejects importing `@/theme/colors`; tests may import it.
    - Dark mode also needs `userInterfaceStyle` in `app.json` and a native rebuild.

- **Decision:** Colors are named by their role (for example `color.text.secondary`), never by their appearance.
  - **Why:** Role names stay correct when the palette changes.
  - **Implications:**
    - A new role is added to `src/theme/colors.ts` and to the pairs in `src/theme/contrast.test.ts`.

- **Decision:** The type roles are `display`, `title`, `heading`, `body`, `label` and `caption`, and `AppText` adds `strong` and `numeric` to any of them. (user)
  - **Why:** Emphasis and tabular numbers apply to any role, so they are not roles of their own.
  - **Implications:**
    - `strong` is the `emphasisWeight` token, never a free-form weight.
    - `numeric` is tabular numbers; no role has them by itself.
    - On Android, `emphasisWeight` is 500 and `display`, `title` and `heading` are 700, so `strong` makes those three lighter. (Claude)

- **Decision:** Spacing uses a 4pt scale.
  - **Why:** A single base unit keeps gaps and alignments consistent.
  - **Implications:**
    - The scale is read with brackets, `space[4]`.

- **Decision:** The font is the `fontFamily` token, which is unset, so text uses the system fonts. (user)
  - **Why:** System fonts look native and need no download, and a later font is named in one place.
  - **Implications:**
    - Components never set `fontFamily`; the type roles and the Paper theme take it from the token.

- **Decision:** Changing the look of the app means editing token values; there are no per-component tokens. (user)
  - **Why:** One shared set of roles is enough until a visual identity shows otherwise.
  - **Implications:**
    - A new layout still means editing components.
