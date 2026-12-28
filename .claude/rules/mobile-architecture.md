---
paths:
  - "apps/mobile/**"
---
# Mobile architecture

Feature-first: each domain lives in `apps/mobile/src/features/<domain>/`. Routes in `src/app/` compose features: they may call a feature's public hooks and pass the results to its components; no logic, no data access.

## Layers

- **Decision:** Code is organized feature-first: each domain lives in `src/features/<domain>/` with `model`, `repository`, `repository.fake`, `service`, `hooks`, `components` and an `index.ts` public API. (user)
  - **Why:** Grouping by domain keeps each change inside one folder; top-level layer folders scatter one domain across the tree.
  - **Implications:**
    - `eslint-plugin-boundaries` and file-level lint rules in `apps/mobile/eslint.config.mjs` enforce the folders and import directions.
    - `scripts/lint-bans.test.ts` proves the rules fire.

- **Decision:** `repository.ts` is the only file of a feature that reaches the API, through the one client in `src/api/`, which parses every response with `@app/contracts`. (user)
  - **Why:** One place per feature for data access keeps services testable with a fake, and raw JSON is never trusted.
  - **Implications:**
    - Only repository files import `src/api/`, plus `src/hooks/api-client.tsx` (below).

- **Decision:** The API client has a timeout, tells `fetch` to reject redirects and returns only parsed bodies. (user)
  - **Why:** A redirect could send a request, and later its auth headers, to another host.
  - **Implications:**
    - The timeout is 10 seconds, including while reading the body. (Claude)
    - Only paths that stay under the base URL are accepted. (Claude)
    - Expo's `fetch` is the one that handles the redirect option, so `EXPO_PUBLIC_USE_RN_FETCH`, which brings back React Native's, is never set. (Claude)
    - The redirect check below is run again after an Expo SDK upgrade. (Claude)
    - A non-2xx body is parsed with the error contract, and errors never carry response text.
    - Rejecting a redirect was checked on an Android phone on 2026-12-27; iOS is not checked.
    - **To check again:** stop the API, run `node apps/mobile/scripts/redirect-check.mjs`, run `adb reverse tcp:3000 tcp:3000` with `EXPO_PUBLIC_API_URL=http://localhost:3000`, and tap "Check again" on both health cards. It passes if they can't reach the server and the script logs `/health/...` requests but none under `/redirected`.

- **Decision:** A repository can name extra statuses whose body is parsed with the success schema. (user)
  - **Why:** `GET /health/ready` answers 503 with the health shape, which says what is down.
  - **Implications:**
    - A body of another shape with such a status is still a response error. (Claude)

- **Decision:** `src/hooks/api-client.tsx` creates the app's one API client and hands it to feature hooks through `useApiClient()`. (Claude)
  - **Why:** Feature hooks need a client to build their repository, and without a services container this is the smallest way to give it to them.

- **Decision:** TanStack Query is the only way React reads and writes data. (user)
  - **Why:** It gives loading and error state, caching and refetching in one tool, instead of `useEffect` data hooks.
  - **Implications:**
    - UI gets data only through feature hooks, and components never import `@tanstack/*`.
    - A write invalidates the query keys it changes.

- **Decision:** `hooks.ts` builds its feature's service from its repository; there is no services container. (Claude)
  - **Why:** With few features a container and a provider only add files.
  - **Implications:**
    - `hooks.ts` may import its own `repository.ts` and `service.ts`; components may not.

- **Decision:** Features depend on each other in one direction, through `index.ts` only (or `model.ts` from pure code). (user)
  - **Why:** Event buses between features hide dependencies instead of removing cycles.
  - **Implications:**
    - A dependency is allowed only when `featureDependencies` in `eslint.config.mjs` lists it. (Claude)
    - If two features need each other, stop and ask: the shared part belongs in `domain/`, or they are one feature.

- **Decision:** Only `_layout.tsx` files use expo-router's `Stack`. (user)
  - **Why:** Layouts declare navigation, and elsewhere `Stack` is our layout primitive.
  - **Implications:**
    - A route sets its screen's options in its layout. (Claude)
    - Lint enforces it. (Claude)

- **Decision:** Route files in `src/app` declare one component, the default-exported screen or layout. (user)
  - **Why:** Routes stay composition only, and their pieces can be tested without the router.
  - **Implications:**
    - `react/no-multi-comp` enforces the one-component part.

## Guards

- **Decision:** `src/api/client.ts` is the only code in `src/` that reaches the network. (user)
  - **Why:** Timeouts, redirects and response parsing are then decided in one place.
  - **Implications:**
    - Lint bans `fetch`, `XMLHttpRequest`, `WebSocket` and `expo/fetch` everywhere else in `src/`. (Claude)
    - Images are the exception below.
    - `src/` holds TypeScript files only, because the bans read no other kind. (Claude)
    - Test files (`*.test.*`) are exempt from the syntax bans of `scripts/lint-bans.js` (network, links, literal values, UI libraries, `Stack`, `__DEV__` and `BUILD_VARIANT`). (user)

- **Decision:** `Image` loads `https` addresses only from the hosts listed in `src/config/image-hosts.ts`, which is validated with zod and empty by default. (user)
  - **Why:** The template opens no network access, and an address from data can't reach a host nobody chose.
  - **Implications:**
    - Another address shows an empty block and loads nothing. (Claude)
    - A listed host can redirect the image elsewhere, because React Native's image loader follows redirects, so only hosts the app trusts are listed. (Claude)

- **Decision:** Links open only through `src/components/app/external-link.tsx`, routes are literal app paths, and literal colors and sizes live only in `src/theme/`. (user)
  - **Why:** User text never becomes a link, and the look changes in one place.
  - **Implications:**
    - `ExternalLink` opens only the addresses listed in its own file, chosen by key. (user)
    - A route is literal where it is chosen: routes, features, `components/app/` and every other folder but `components/ui/`, whose primitives only forward the `href` they receive, as they are also the ones that import the UI libraries. (user)
    - Inside `components/ui/`, lint still rejects a literal `href` that isn't an app path, and a `router` call with a non-literal one. (Claude)
    - `scripts/lint-bans.js` holds these bans; they catch accidents, not deliberate evasion.
    - Literal colors are checked in `.ts` and `.tsx` files, literal sizes and fonts in `src/` only in `.tsx`, where plain numbers in logic don't trip them, and in `variants/` in `.ts` too. (Claude)

## Configuration

- **Decision:** The API base URL comes from `EXPO_PUBLIC_API_URL` in `apps/mobile/.env`, validated with zod at startup in `src/config/env.ts`. (user)
  - **Why:** A wrong URL should fail at startup, not on the first request.
  - **Implications:**
    - The root layout renders `ConfigError` instead of the app when the value is missing or invalid.
    - The `demo` and `e2e` variants replace `env.ts` and need no value (Build variants, below).
    - Every new variable is validated there and added to `apps/mobile/.env.example`.
    - Nothing secret goes behind `EXPO_PUBLIC_`, which is inlined into the bundle.

## Logging

- **Decision:** A release build logs no user data: no names, amounts, content or request parameters. (user)
  - **Why:** Device logs can be read and shared outside the app.
  - **Implications:**
    - Fuller detail is allowed only in code of the `dev` build variant, as `src/` has no `__DEV__`, and it never includes tokens or secrets. (Claude)
    - The app logs nothing today, and lint doesn't check it. (Claude)

## Build variants

How they work is in `docs/build-variants.md`.

- **Decision:** Dev and test behavior is a build variant, never a flag in `src/`. (user)
  - **Why:** Variant code is then never in a release bundle, and `src/` has no branches for it.
  - **Implications:**
    - `BUILD_VARIANT` makes Metro swap files by their resolved path; replacements live in `apps/mobile/variants/`.
    - Swaps target only `src/config/`, `src/features/*/repository.ts` and `src/components/app/`. (user)
    - Variants import from `src/` only types, plus values from `components/ui/`, `@/theme`, feature models and repository fakes. (user)
    - Lint rejects `__DEV__` and `BUILD_VARIANT` in `src/`, with no exception but test files. (user)
    - `plugins/with-build-variant.js` makes Gradle bundle again when the variant changes. (user)
    - The same plugin gives an `e2e` build the id suffix `.e2e` and the scheme ending in `-e2e`, so it installs next to the development build and only one app answers each link. (user)

- **Decision:** Every variant allows local `http`, through one shared replacement of `src/config/transport-policy.ts`; a build without a variant requires `https`. (user)
  - **Why:** Local development needs `http`, and a release must never accept it.
  - **Implications:**
    - The resolver adds it to every variant. (Claude)
    - `npm start` and the native build scripts select `dev`. (user)
    - A store build runs with `BUILD_VARIANT` unset, in the shell and in every `.env*` file of `apps/mobile`: a release built with a variant accepts `http` in the app's own check. (Claude)

## Inside a feature

- `model.ts`: domain types and pure functions. No React, no expo-*, no I/O.
- `repository.ts`: the only file that imports `src/api/`. Exports an interface and a factory. Returns models. No business rules.
- `repository.fake.ts`: in-memory implementation of the interface, for tests and the `demo` and `e2e` variants.
- `service.ts`: business rules, one method per use case, named as a user would say it. Receives repositories, the clock and id generation as parameters. Imports the repository interface with `import type` only.
- `hooks.ts`: TanStack Query. A query hook calls one service method; a mutation hook calls one and invalidates every key it affects. Keys come from `src/hooks/queryKeys.ts`. No business logic.
- `components/`: render and handle events. Data from the feature's hooks only.
- `index.ts`: the public API. Outside the feature, import only from `index.ts` (or `model.ts` from pure code). Never import the feature's own `index.ts` from inside it.

## Shared code

- `src/api/`: the API client and its error classes.
- `src/domain/`: shared kernel, pure and small. Every folder may import it.
- `src/components/ui/`: the design system's primitives (`ui/ui-components.md`). It reads no data.
- `src/components/app/`: app infrastructure built on them: `Screen`, `ConfigError`, `ExternalLink`, and `BuildLabel` and `Showcase`, which build variants replace. It imports only `ui/`, the theme, config and `domain/`, and reads no data.
- `src/hooks/`: app-wide providers and `queryKeys.ts`.
- `src/utils/`: platform adapters and their pure helpers.
- `src/theme/`, `src/i18n/`, `src/config/`: tokens, copy, validated settings.
- Screen-level flow tests live in `__tests__/` at the app root, because expo-router treats test files in `src/app/` as routes. Component tests live next to the component. Test helpers shared between them are in `__tests__/helpers/`.
