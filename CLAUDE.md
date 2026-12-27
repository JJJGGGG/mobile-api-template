<!-- Template: adapt the parts marked "adapt" when creating an app. -->

# MyApp <!-- adapt -->

A mobile app and its API. <!-- adapt: one or two sentences on what the app does, for whom, and its privacy stance -->

Stack: npm workspaces monorepo. Expo (React Native) app, NestJS API with Drizzle and Postgres, and zod contracts. Node 24 (`.nvmrc`). <!-- adapt: add the cloud provider, IaC and any AI models -->

## Commands <!-- adapt -->

Run from the root:

- `npm install`: install every workspace.
- `npm run lint`: lint every workspace that has a `lint` script.
- `npm run typecheck`: type-check every workspace that has a `typecheck` script.
- `npm test`: run the tests of every workspace that has a `test` script.

A new workspace has `lint`, `typecheck` and `test` scripts.

## Repository map <!-- adapt -->

- `apps/mobile/`: the Expo app, with expo-router (added in step 7).
- `apps/api/`: the NestJS API (added in step 5).
- `packages/contracts/`: zod schemas shared by the app and the API (a stub until step 4).
- `docs/`: longer documentation (contributing, security).
- `.claude/rules/`: project decisions, code style and security rules (added in step 2).
- `.claude/agents/`: the reviewer agents (added in step 2).
- `.claude/hooks/`: the lint and env-file hooks (added in step 2).

## Architecture <!-- adapt -->

- Mobile is feature-first: each domain has its own folder under `apps/mobile/src/features/`.
- The API has NestJS feature modules, layered controller → service → repository → model.
- The app and the API share their data shapes through `packages/contracts/`.

## Git and GitHub

- Never push to main or release directly; never run `git push --force`; never change GitHub repository settings, propose them instead.
- Branch flow and naming: `docs/contributing.md`.

## Before finishing any change

Not skippable, for every commit:

- `npm run lint`, `npm run typecheck` and `npm test` pass, with no new warnings in files you touched.
- Every code commit: run the `clean-code-reviewer` agent and fix what it reports.
- Every commit that touches any of the following: run the `security-reviewer` agent and fix what it reports. <!-- adapt: add the app's own sensitive areas -->
  - auth and permissions (NestJS guards)
  - code that logs request data
  - environment variables and `.env.example`
  - the handling of user content
  - deep links and links from outside the app
  - dependencies (`package.json`, `package-lock.json`)
  - infrastructure, Docker files and `.github/`
  - `CLAUDE.md` and Claude Code configuration: `.claude/`
  - `.gitignore`, `.husky/` and the gitleaks config (`.gitleaks.toml`, `.gitleaksignore`)

The reviewer agents are added in step 2.

## Docs and decisions

- `docs/` holds longer documentation (design rationale, plans).
- Project decisions live in `.claude/rules/` (added in step 2).
- In summaries, commits and docs, don't present your own choices as the user's decisions; mark them as yours.

## Working rules

- Plan first: read what you need, then show me a short plan (files to create or change, commands to run) and wait for my OK before writing anything.
- Work in small steps, one concern per commit, on a branch created from main (a hotfix from release) and named as in `docs/contributing.md`.
- Never push to main or release, never run `git push --force`, never change GitHub repository settings (propose them instead).
- Never read, print or edit `.env` files or anything with real secrets. Use `.env.example` with placeholder values.
- Ask me before adding any dependency that the task or approved plan doesn't name, and before changing a public interface.
- If the same check fails 2 times in a row with the same error, stop and report what you tried. Don't loop.
- Never deploy or run any command that creates or deletes cloud resources without my explicit OK in this session; show the planned diff first.
- Before finishing: follow "Before finishing any change" above.
- End with a summary: what you did, deviations from the plan and why, decisions you took (mark them as yours, not mine), and anything left for me to do by hand.
