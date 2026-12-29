---
name: project-decisions
description: Decisions that apply to the whole project.
---

<!-- adapt: replace the example with the app's own decisions, in the format of recording-decisions.md -->

# Project decisions

<!-- part:mobile -->
- **Decision:** The app's first release is in one language, English. (example) <!-- adapt -->
  - **Why:** One language keeps the first release small.
  - **Implications:**
    - User-facing text still goes through i18n, so a second language needs no code changes.
<!-- end:part -->

- **Decision:** Moving a tool or library to a new major version is the user's decision. (user)
  - **Why:** A major upgrade can change behavior across every workspace.

- **Decision:** CI stays lean: it runs no coverage, mutation testing, Maestro flows or CodeQL. (user)
  - **Why:** A private repository on GitHub's free plan has limited Actions minutes and no CodeQL.
  - **Implications:**
    - Nothing that needs a paid plan goes into a workflow.

<!-- part:api -->
- **Decision:** The API image is built in CI only when its Docker files or `docker.yml` change. (user)
  - **Why:** It saves minutes, and the bundle smoke test already covers the API build.
  - **Implications:**
    - It is a workflow of its own, so the filter costs no extra job. (Claude)
    - `docker` is never a required check, and a change outside those files can break the image unnoticed. (Claude)
<!-- end:part -->

<!-- part:mobile -->
- **Decision:** Dependabot ignores version updates of the Expo SDK's packages, which are updated with `npx expo install --fix`. (user)
  - **Why:** A version the SDK doesn't support can pass the tests and break the app on a device.
  - **Implications:**
    - Security updates still arrive, once they are turned on in the repository's settings.
    - CI fails when a package drifts from what the Expo SDK supports (`expo install --check`). (user)
    - The check runs offline, against the installed `expo`, so a new Expo patch release can't fail an unrelated pull request. (Claude)
<!-- end:part -->

<!-- part:api -->
- **Decision:** Dependabot ignores Node majors in Docker; `.nvmrc` and the image move together by hand. (user)
  - **Why:** CI would not notice an image on another major than `.nvmrc`.
<!-- end:part -->
- **Decision:** Anything sensitive, such as cryptography, gets its own package in `packages/`, and lint bans its library everywhere else. (user)
  - **Why:** Sensitive code is then reviewed in one place.

<!-- part:template -->
- **Decision:** The template is licensed under MIT-0, and apps created from it don't inherit the license. (user)
  - **Why:** Anyone can use the template without keeping a notice, and an app stays all rights reserved.
  - **Implications:**
    - `npm run setup` deletes `LICENSE` and writes "All rights reserved" in the README, whatever parts are kept.
    - A repository created from the template still has `LICENSE` in its first commit. (user)
<!-- end:part -->
