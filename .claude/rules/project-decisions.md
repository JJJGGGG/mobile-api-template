---
name: project-decisions
description: Decisions that apply to the whole project.
---

<!-- adapt: replace the example with the app's own decisions, in the format of recording-decisions.md -->

# Project decisions

- **Decision:** The app's first release is in one language, English. (example) <!-- adapt -->
  - **Why:** One language keeps the first release small.
  - **Implications:**
    - User-facing text still goes through i18n, so a second language needs no code changes.

- **Decision:** Moving a tool or library to a new major version is the user's decision. (user)
  - **Why:** A major upgrade can change behavior across every workspace.
