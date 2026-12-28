# Build variants

## Rule

No dev flags in `src/`. Dev and test behavior is a build variant.

## Why

- **Variant code never ships:** a release is built without a variant, so no replacement file is in its bundle.
- **`src/` never knows:** the app imports the real module, and the bundler swaps it.
- **No dev branches:** there is no `if (flag)` in `src/`; the other behavior lives in the replacement file.
- **It works in release mode:** a variant can be built with `__DEV__` false, where a `__DEV__` flag would be off.

## Variants

| Variant | What it is | Start it, from `apps/mobile` |
|---|---|---|
| none | The app. API over `https` only. | No script: a release build. |
| `dev` | A "DEV" label and the showcase of the design system. | `npm start`, `npm run android`, `npm run ios` |
| `demo` | Sample data, no API, no `.env`. | `npm run start:demo` |
| `e2e` | Fakes whose state is chosen on Home, for Maestro. | `npm run android:e2e`, `npm run start:e2e` |

Every variant may reach the API over plain `http`.

`dev` and `demo` are JavaScript only, so the development build already on the phone runs them: no native rebuild. Stop the running Metro before starting another variant.

## How it works

- `BUILD_VARIANT` selects the variant. Unset, `apps/mobile/metro.config.js` leaves Metro's resolver as Expo set it.
- `apps/mobile/scripts/variant-swaps.js` maps, per variant, a real file to its replacement. `SHARED_SWAPS` is added to every variant: the transport policy that allows `http`.
- `apps/mobile/scripts/variant-resolver.js` resolves each request as usual and then swaps by the **resolved path**, so `@/` and relative imports are both caught.
- The bundler stops on:
  - an unknown variant;
  - a swap of a file outside `src/config/`, `src/features/*/repository.ts` or `src/components/app/`;
  - a replacement outside `variants/<name>/` or `variants/shared/`, or a missing file;
  - a file in `variants/` that imports, as a value, a module the variant replaces.
- `apps/mobile/plugins/with-build-variant.js` sets up the Android build:
  - Gradle bundles again when `BUILD_VARIANT` or a `.env` file that a release loads changes. Without this, a release build can reuse the bundle of the previous variant.
  - An `e2e` build gets the application id suffix `.e2e`, and its release gets the URL schemes ending in `-e2e`, from a second manifest, and a name ending in "(E2E)", both written at prebuild.

## Replacement files

- They export everything the real module does, each typed from it: `import type * as Real from '@/…'`, then `typeof Real.x`. Components that take no props are written as plain functions.
- From `src/` they import only types, plus values from `components/ui/`, `@/theme`, feature models and repository fakes (`VARIANT_VALUE_IMPORTS` in `scripts/lint-bans.js`).
- Every file in `variants/` but its tests exports a marker: `export const BUILD_VARIANT_MARKER = '__BUILD_VARIANT_<FOLDER>__'`, which `check:release` looks for.
- Their text is untranslated English (`.claude/rules/ui/ui-copy.md`).

## Seams

When there is no module to replace, a small one goes in `src/` first, doing what the app does without a variant:

- `src/components/app/build-label.tsx`: what Home shows under its title. Normally nothing.
- `src/components/app/showcase.tsx`: the screen of the `/showcase` route. Normally it goes Home.

## Adding a variant

1. Add its replacements in `apps/mobile/variants/<name>/`, one of them for `build-label.tsx`, so the screen names the build.
2. List them in `SWAPS`.
3. Add a `start:<name>` script with `--clear`.

`scripts/variant-swaps.test.ts` then checks the entry.

## Release builds

- Build a release with `BUILD_VARIANT` unset, both in the shell and in every `.env*` file of `apps/mobile`. A release built with a variant accepts `http` in the app's own check and ships the variant's code.
- In `apps/mobile`, `npx expo run:android --variant release` builds it. Don't add `--variant release` to `npm run android`, or `--configuration Release` to `npm run ios`: those scripts select `dev`.
- `npm run check:release` exports the Android bundle without a variant and fails if a marker is in it. It reads `apps/mobile/.env`, so it also catches a variant set there. It checks its own export, not an APK already built, and nothing on iOS.
- After pulling a change to a config plugin, run `npx expo prebuild --clean` in `apps/mobile`. An older `android/` folder lacks the Android setup above: no new bundle on a variant change, and an `e2e` build that installs over the development build and then fails to open.

## End-to-end tests

The flows are in `apps/mobile/.maestro/` and run against a release build of `e2e`, which needs no Metro, API or `.env`.

1. Install the [Maestro CLI](https://docs.maestro.dev/getting-started/installing-maestro), which needs Java 17 or later: `curl -fsSL "https://get.maestro.mobile.dev" | bash`.
2. Connect one phone or emulator.
3. In `apps/mobile`: `npm run android:e2e`, then `npm run e2e`.

The `e2e` build installs next to the development build: its id is the app's `appId` with `.e2e` added, and its scheme the app's `scheme` with `-e2e` added (`app-identity.json`), so no link is answered by both. No link from outside is allowed for that scheme (`src/utils/links/incoming-link.ts`), so it only opens Home. After a JavaScript change, build again.

On Home, the chips choose what the fakes answer: ready, ready 503 (the database is down) or live error (the server can't be reached). Tap "Check again" to see it.
