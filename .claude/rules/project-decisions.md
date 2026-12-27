---
name: project-decisions
description: Decisions that apply to the whole project.
---

<!-- adapt: replace the example with the app's own decisions, in the format of recording-decisions.md -->

# Project decisions

- **Decision:** The app and the API share their request and response shapes through `packages/contracts`. (example)
  - **Why:** One definition keeps both sides in step.
  - **Implications:**
    - A change to a shape is a change to the contracts package.
