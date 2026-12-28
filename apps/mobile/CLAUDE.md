# apps/mobile

The Expo (React Native) app: Expo SDK 58, expo-router, react-native-paper, TanStack Query and React Compiler. The decisions are in `.claude/rules/mobile-architecture.md`, `expo.md`, `react-compiler.md` and `ui/`; the project-wide ones in `.claude/rules/project-decisions.md`.

## Commands

From the repo root, add `-w @app/mobile`, or run them from this folder:

- `npm run lint`, `npm run typecheck`, `npm test`.
- `npm run coverage`: the tests with coverage.
- `npm run mutation`: mutation testing of each feature's `model.ts` and `service.ts` (`README.md`).
- `npm run check:release`: exports the bundle without a variant and fails if variant code is in it.
- `npm run android`: builds and installs the development build (`expo run:android`), then starts Metro. It needs the Android SDK and a device or emulator, and the first build takes several minutes. `npm run android:arm64` builds for one architecture only, which is faster for a phone.
- `npm run ios`: the same on iOS, which needs Xcode. Nothing has been checked on iOS.
- `npm start`: starts Metro only, for a development build that is already installed.

`npm start`, `android`, `android:arm64` and `ios` select the `dev` build variant (`docs/build-variants.md`). `npm run start:demo` starts Metro with `demo`: sample data, no API and no `.env`.

End-to-end tests run on a release build of the `e2e` variant, whose fakes are chosen on Home: `npm run android:e2e` installs it next to the development build, and `npm run e2e` runs the Maestro flows in `.maestro/` with the Maestro CLI, which is installed separately. `npm run start:e2e` serves the same variant to the development build.

The app runs as a development build, **not in Expo Go**. `android/` and `ios/` are generated and gitignored. An existing one is not regenerated, so after a change to `app-identity.json`, `app.json`, `app.config.js` or a config plugin, run `npx expo prebuild --clean`, which deletes and rebuilds them.

## App identity

The name, slug, URL scheme and app id are in `app-identity.json`, in the repo root, and code and config read them from there. `app.config.js` lays them over `app.json`, the app reads its name and scheme through `src/config/app-identity.ts`, and `scripts/identity.js` derives the e2e build's id and scheme.

To rename the app, edit that file, then run `npx expo prebuild --clean`. The app id can't change after the app is published to a store.

## API URL

Copy `.env.example` to `apps/mobile/.env` and set `EXPO_PUBLIC_API_URL`. `src/config/env.ts` validates it, and the app shows a configuration error if it is missing or invalid. Restart Metro with `npm start`, which clears its cache, after a change, because the value is inlined into the bundle.

<!-- part:api -->
| Where the app runs | `EXPO_PUBLIC_API_URL` |
|---|---|
| Phone over USB or wireless adb | `http://localhost:3000`, with `adb reverse tcp:3000 tcp:3000` |
| Android emulator | `http://10.0.2.2:3000` |
<!-- end:part -->

`http:` is accepted only in build variants; a build without one needs `https:`. Never put a secret behind `EXPO_PUBLIC_`: it ends up in the app bundle.

## Architecture

```
src/app/            expo-router routes: composition only, one component per file
src/features/       model, repository (+ fake), service, hooks, components, index
src/api/            the typed API client
src/components/ui/  the design system's primitives
src/components/app/ app infrastructure built on them
src/hooks/          app-wide providers and query keys
src/theme/ src/i18n/ src/config/ src/domain/ src/utils/
plugins/            local Expo config plugins
__tests__/          screen-level flow tests
variants/           build variant replacements (docs/build-variants.md)
scripts/            the variant resolver, checks and lint helpers
.maestro/           end-to-end flows
```

## UI

The design system is in `docs/design-system.md`, with the sample for bottom sheets; the rules are in `.claude/rules/ui/`.

- Build screens from `@/components/ui`. Text goes through `AppText` and copy through `useT()`.
- Take colors and elevation from `useTokens()`, and everything else from `@/theme`:

  ```tsx
  const { color } = useTokens();
  return <View style={[styles.box, { backgroundColor: color.surface.default }]} />;
  // in StyleSheet.create: box: { padding: space[4], borderRadius: radius.md }
  ```

- Open a route with `href` on a `Button` or `Pressable`, or with `router`, always with a literal app path.
- In release builds, a link from outside the app opens only Home, unless `src/utils/links/incoming-link.ts` lists it.

## Changing the visual identity

Edit token values in `src/theme/` (`colors.ts`, `tokens.ts`, `icons.ts`), then run `npm test`, which fails if a pair in `contrast.test.ts` falls below WCAG AA or if Paper keeps a default color.

What token values don't cover:

- **Splash color:** `backgroundColor` of `expo-splash-screen` in `app.json` is set by hand, and ships as a sample blue to adapt. It needs `npx expo prebuild --clean`.
- The app icon and splash image are the files in `assets/images/`.
- A custom font needs its files, loading with `expo-font` before the first render, and its name in `fontFamily`. Android may need one family per weight.
- A new layout means editing components.
- Dark mode: add `dark` to `ColorScheme` and a color set in `colors.ts`, pick it in `useTokens()` with `useColorScheme()`, build `paper-theme.ts` and `navigation-theme.ts` from their dark bases, and set `userInterfaceStyle` in `app.json` to `automatic`.
