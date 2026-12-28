---
name: expo
description: Expo SDK version, when to read its versioned docs, and the development build.
paths:
  - "apps/mobile/**"
---

# Expo

- **Decision:** The app uses Expo SDK v58.
  - **Why:** It was the current SDK when the template was made.
  - **Implications:**
    - v58 may be newer than an agent's training data, so when an Expo API fails with a type or runtime error, the agent reads the matching page in https://docs.expo.dev/versions/v58.0.0/.
    - Moving to a new SDK is the user's decision (`project-decisions.md`).

- **Decision:** The app runs as a development build, with `expo-dev-client`, not in Expo Go. (Claude)
  - **Why:** A development build runs the app's own native settings and config plugins, which Expo Go doesn't.
  - **Implications:**
    - `android/` and `ios/` are generated and gitignored, so native settings live in `app.json`, `app.config.js` (which adds the identity of `app-identity.json`) and `apps/mobile/plugins/`.
