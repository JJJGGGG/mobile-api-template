---
name: accessibility
description: Accessibility rules and open items for the app's UI.
paths:
  - "apps/mobile/src/**/*.tsx"
  - "apps/mobile/src/theme/**"
---

# Accessibility

## Open items

- The backdrop of a `Dialog` is read by screen readers as "Close modal", in English in every language, because Paper's `Dialog` has no prop for that label. Accepted for now. (user)
