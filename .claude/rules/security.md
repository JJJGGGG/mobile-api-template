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
    - Nothing secret goes behind the `EXPO_PUBLIC_` prefix, which is inlined into the app bundle.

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

- **Decision:** `npm audit` findings in `drizzle-kit` are accepted: moderate, all from GHSA-67mh-4wv8-2f99 in the old `esbuild` it pulls in through `@esbuild-kit`. (user)
  - **Why:** It is a development-only tool that is never in the production image, and the only fix npm offers is a breaking downgrade.
  - **Implications:**
    - The advisory is about `esbuild`'s development server, which `drizzle-kit` doesn't start. (Claude)
    - A new finding, or one in another package, is not covered.

## Open items

- **Open:** It is not verified on a device that the app rejects a redirect.
  - The API client passes `redirect: 'error'`, and a unit test proves it does. Expo SDK 58's `fetch` has Android code for that option, read but never run (Claude); iOS has not been looked at.
  - **Check on an Android phone over USB:**
    1. Stop the API, then run `node apps/mobile/scripts/redirect-check.mjs`.
    2. Run `adb reverse tcp:3000 tcp:3000`, with `EXPO_PUBLIC_API_URL=http://localhost:3000`, and open the app.
    3. It passes if both health cards show that the server can't be reached, and the script logs `/health/...` requests but none under `/redirected`.
  - Close this item when the check passes. A version `redirect-followed` on screen means it failed: stop and fix the client.
