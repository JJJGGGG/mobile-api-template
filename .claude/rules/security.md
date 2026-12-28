---
name: security
description: Secrets handling, the Claude Code guardrails and their accepted risks.
---

# Security

The `security-reviewer` agent checks these rules. How to work with secrets is in `docs/security.md`.

## Decisions

- **Decision:** Secrets are never in the repo.
  - **Why:** A secret that reaches a commit counts as leaked.
  - **Implications:**
    - `.gitignore` keeps env files (except `.env.example`), signing keys, credentials files and local databases out of commits.
    - New environment variables go into `.env.example` with non-secret example values or placeholders.
    <!-- part:mobile -->
    - Nothing secret goes behind the `EXPO_PUBLIC_` prefix, which is inlined into the app bundle.
    <!-- end:part -->

- **Decision:** `.env` files hold development values only. (user)
  - **Why:** A local file is the easiest place for a secret to be read or copied.

- **Decision:** Keys for paid services are development keys with a spending cap. (user)
  - **Why:** A leaked development key then has a limited cost.

- **Decision:** Real credentials live only in the cloud's secret store. (user)
  - **Why:** They never need to be on a development machine or in the repo.

- **Decision:** The deny rules in `.claude/settings.json` cover `Read` and `Edit` only, with no `Bash(...)` patterns. (user)
  - **Why:** Claude Code already applies `Read` rules to commands such as `cat .env`, and Bash patterns blocked harmless commands.
  - **Implications:**
    - `**/.env*` and `**/*.env` cover env files such as `.env.local` and `prod.env`, and `!**/.env.example`, listed after them, carves the example out.
    - The env hook `.claude/hooks/block-env-files.mjs` blocks file tools on the same files; it also blocks any Grep `glob` that is not a simple source-file glob, so a new file type is added to its `SOURCE_EXTENSIONS`.
    - The hook runs with `onFailure: "block"`, so a crash or timeout blocks the call; this needs Claude Code 2.1.295 or later.
    - Never read env files through the shell, even where nothing blocks the command.
    - Restart Claude Code after changing `.claude/settings.json` or `.claude/agents/`, so the change is sure to be loaded.

<!-- part:mobile -->
- **Decision:** A link from outside the app can only open Home; every other link is blocked unless it is added to an allowlist. (user)
  - **Why:** A web page or another app has no reason to open the app's screens.
  - **Implications:**
    - `apps/mobile/src/app/+native-intent.ts` sends every outside link through `redirectIncomingLink` (`apps/mobile/src/utils/links/incoming-link.ts`), which holds the list; the app's own navigation doesn't go through it.
    - A feature that needs a link from outside, such as a widget or a shortcut, adds it to the list with the screen it opens.
    - The list holds fixed links only; a link with parameters, such as a sign-in callback, needs a change to the matching and its tests. (Claude)
    - The `redirects` and `rewrites` options of the `expo-router` plugin run before the list, so they stay unset. (Claude)
    - An `adb` link to another route was blocked on an Android phone on 2026-12-27; iOS is not checked.
    - It covers release builds: a development build also has the launcher of `expo-dev-client`, which handles `exp+` links itself and was not checked. (Claude)
    - A blocked link opens Home when it launches the app and does nothing while the app is running. (Claude)
    - The links name the app's scheme, so an app changes them with the `scheme` in `app-identity.json`.

- **Decision:** The app allows no Android backup and no device-to-device transfer. (user)
  - **Why:** The app's data then stays on the phone it was created on.
  - **Implications:**
    - `apps/mobile/app.json` sets `android.allowBackup` to false, and the local config plugin `apps/mobile/plugins/with-no-device-transfer.js` adds the transfer rules of Android 12 and later. (Claude)
    - Both were checked in the generated manifest and rules file, not by transferring between two phones.
    - A native folder generated before this needs `npx expo prebuild --clean`.
    - An app whose users should keep their data on a new phone changes this decision.
<!-- end:part -->

## Accepted risks

- **Decision:** The guardrails keep the gaps listed below; they are not closed for now.
  - **Why:** Closing them costs more (a sandbox for every shell command, home-wide rules, tooling of its own) than the risk is worth while local env files hold only development values.
  - **Implications:**
    - A shell command can still read env and key files when it opens them itself, such as a Python or Node script, or a `grep -r` over a folder.
    - The env hook sees only a tool's arguments, so a Grep or Glob over a whole directory depends on the tool skipping hidden and gitignored files.
    - Glob patterns are blocked by the hook only when a path segment starts or ends with `.env`, so a pattern like `.e*` may list env file names, but not their contents.
    - The signing-key and credentials-file deny rules (`**/*.pem` and the rest) cover only the repo; `~/.ssh` and the cloud CLI folders have their own rules.
    - A Claude Code older than 2.1.295 does not support `onFailure`, so there a hook that fails to run lets the call through, and only the deny rules remain.
    - The reviewer agents' read-only command list is an instruction only, because the agent `tools:` frontmatter can't restrict Bash commands.
    - Skipping `eslint.config.*` and `.claude/hooks/` in the lint hook only delays their execution: the next lint runs an edited ESLint config, and an edited hook runs on its next matching tool call, so review changes to these files before continuing.
    - The lint hook doesn't detect hard links to files outside the project.
    - No test fails if `--no` is removed from the lint hook's `npx` call, because the tests force npm offline.

<!-- part:api -->
- **Decision:** `npm audit` findings in `drizzle-kit` are accepted: moderate, all from GHSA-67mh-4wv8-2f99 in the old `esbuild` it pulls in through `@esbuild-kit`. (user)
  - **Why:** It is a development-only tool that is never in the production image, and the only fix npm offers is a breaking downgrade.
  - **Implications:**
    - The advisory is about `esbuild`'s development server, which `drizzle-kit` doesn't start. (Claude)
    - A new finding, or one in another package, is not covered.
<!-- end:part -->

- **Decision:** The `npm audit` findings in the `qs` 6.15.1 that Stryker pulls in through `typed-rest-client` are accepted: moderate denial-of-service and limit-bypass advisories. (user)
  - **Why:** It is a development-only tool that is never in the production image or the app.
  - **Implications:**
    - Stryker imports `typed-rest-client` for its dashboard reporter and `stryker init`, and the configs enable neither. (Claude)
    - An npm `overrides` entry did not replace it over the existing lockfile. (Claude)
    - A new finding, or one in another package, is not covered.

<!-- part:mobile -->
- **Decision:** The `npm audit` findings in `parse5`, and in the `jsdom`, `@types/jsdom` and `jest-environment-jsdom` that depend on it, are accepted: high, all from GHSA-wp8c-jm64-5g84, a denial of service. (user)
  - **Why:** They are test tooling, installed only for development, and never reach the app bundle or the production API image.
  - **Implications:**
    - They come in through `jest-expo`, and `vitest` shares the same `jsdom`. (Claude)
    - On 2026-12-28, `npm ls --omit=dev` listed none of them, and neither the app's Android bundle nor the API's bundle held them. (Claude)
    - A new finding, or one in another package, is not covered.
<!-- end:part -->

- **Decision:** The `npm audit` findings in `minimatch` and `glob`, and in the packages that depend on them, are accepted: moderate. (user)
  - **Why:** They come from build and test tools only, and a fix needs overrides nobody has tested.
  - **Implications:**
    - The advisories are GHSA-g3hv-75wg-m249 and GHSA-c859-jr93-m5j4 (`minimatch`), and GHSA-3g3m-2fjr-6pw4 and GHSA-qxr8-q827-836c (`glob`). (Claude)
    <!-- part:api+mobile -->
    - On 2026-12-28 there were 23 such findings. (Claude)
    <!-- end:part -->
    <!-- part:api -->
    - On 2026-12-28 the API's bundle held neither package. (Claude)
    <!-- end:part -->
    <!-- part:mobile -->
    - Expo and Jest bring in most of them, and `npm ls --omit=dev` lists those: `expo` is a runtime dependency, and Jest is an optional peer of `@testing-library/react-native`, itself an optional peer of `expo-router`. (Claude)
    - The app's code imports none of them; the Android bundle was not searched. (Claude)
    - An update to Expo or Jest is a reason to recheck too, including one made with `npx expo install --fix`. (user)
    <!-- end:part -->
    - They are rechecked when an update to a package that brings them in, such as Stryker, is merged. (user)
    - Merging or closing a Dependabot pull request is the user's decision. (user)
    - A new finding, or one in another package, is not covered.

<!-- part:mobile -->
## Open items

- The block of outside links is not checked on iOS.
- It is not checked on iOS that the app rejects a redirect; on Android it was (`mobile-architecture.md`).
- iOS backup is not covered: iCloud and computer backups may include the app's data.
- Not checked: recent Android 16 releases may add a `cross-platform-transfer` section to the extraction rules, for moving to iOS, which the plugin doesn't set.
<!-- end:part -->
