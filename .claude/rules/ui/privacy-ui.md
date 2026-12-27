---
name: privacy-ui
description: Keeping privacy copy truthful.
paths:
  - "apps/mobile/src/**/*.tsx"
  - "apps/mobile/src/i18n/**"
---

<!-- adapt: add the app's own privacy claims and cues -->

# Privacy in the UI

- **Decision:** Privacy copy is always true.
  - **Why:** Users decide what to share based on it.
  - **Implications:**
    - A change in what the app stores or sends updates the copy in the same change.

- **Decision:** The app never claims encryption or on-device processing it doesn't do.
  - **Why:** A false claim is worse than none.
