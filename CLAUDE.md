<!-- part:template -->
<!-- Template: adapt the parts marked "adapt" when creating an app. -->

<!-- end:part -->
# MyApp <!-- adapt -->

<!-- adapt: one or two sentences on what the app does, for whom, and its privacy stance -->

Stack: npm workspaces monorepo with zod contracts, on Node 24 (`.nvmrc`). <!-- adapt: add the cloud provider, IaC and any AI models -->

<!-- part:mobile -->
- The app: Expo (React Native).
<!-- end:part -->
<!-- part:api -->
- The API: NestJS with Drizzle and Postgres.
<!-- end:part -->

## Commands <!-- adapt -->

Run from the root:

- `npm install`: install every workspace and set up the git hooks.
- `npm run lint`: lint the root's own files, such as `.claude/hooks/`, then every workspace that has a `lint` script.
- `npm run typecheck`: type-check every workspace that has a `typecheck` script.
- `npm test`: run the Claude Code hook tests, then the tests of every workspace that has a `test` script.
- `npm run test:hooks`: run only the hook tests.
- `npm run coverage`: test every workspace with coverage, with no threshold.
- `npm run mutation`: mutation testing of the models and services, on demand (`README.md`).
<!-- part:mobile -->
- `npm run check:release`: fail if build variant code is in the mobile release bundle.
<!-- end:part -->
<!-- part:template -->
- `npm test` in the template also runs the quick tests of setup.
- `npm run setup`: turn the template into an app; run once, in a repo created from it.
- `npm run test:setup`: run setup on copies of the repo and check each result. It takes a few minutes.
<!-- end:part -->

A new workspace has `lint`, `typecheck` and `test` scripts.

## Repository map <!-- adapt -->

<!-- part:mobile -->
- `apps/mobile/`: the Expo app, with expo-router.
<!-- end:part -->
<!-- part:api -->
- `apps/api/`: the NestJS API.
<!-- end:part -->
- `packages/contracts/`: the zod schemas of requests and responses.
- `docs/`: longer documentation (contributing, security and the like).
- `.claude/rules/`: project decisions, code style, testing, security and privacy rules.
- `.claude/agents/`: the reviewer agents.
- `.claude/hooks/`: the lint and env-file hooks, with their tests.

## Architecture <!-- adapt -->

<!-- part:mobile -->
- Mobile is feature-first: each domain has its own folder under `apps/mobile/src/features/`.
<!-- end:part -->
<!-- part:api -->
- The API has NestJS feature modules, layered controller → service → repository → model.
<!-- end:part -->
<!-- part:api+mobile -->
- The app and the API share their data shapes through `packages/contracts/`.
<!-- end:part -->

## Git and GitHub

- Never push to main or release directly; never run `git push --force`; never change GitHub repository settings, propose them instead.
- Branch flow and naming: `docs/contributing.md`.

## Before finishing any change

Not skippable, for every commit:

- `npm run lint`, `npm run typecheck` and `npm test` pass, with no new warnings in files you touched.
- Every code commit: run the `clean-code-reviewer` agent and fix what it reports.
- Every commit that touches any of the following: run the `security-reviewer` agent and fix what it reports.
  - `apps/**`, `packages/**`, `infra/**` and `scripts/**`
  - `.github/**`, `.claude/**`, `.husky/**`, `.vscode/**` and every `CLAUDE.md`
  - `.gitignore`, `.gitleaks.toml`, `.gitleaksignore` and every `.env.example`
  - every `package.json` and lockfile, `.nvmrc`, `.npmrc` and `.mcp.json`
  - `app-identity.json`
<!-- part:mobile -->
  - `app.json` and `app.config.*`
<!-- end:part -->
<!-- part:api -->
  - `Dockerfile*`, `.dockerignore` and `docker-compose*`
<!-- end:part -->
  - root configs: `*.config.*` (such as `eslint.config.*`) and `tsconfig*.json`

  Except test files (`*.test.*`, `*.spec.*`, `__tests__/`) under `apps/`, `packages/` and `infra/`; everything in `.claude/` is always reviewed.

<!-- adapt: add the app's own sensitive areas, here and in the agent -->

## Docs and decisions

- `docs/` holds longer documentation (design rationale, plans).
- Project decisions live in `.claude/rules/` and follow the format in `.claude/rules/recording-decisions.md`. Rules load automatically, always or by path.
- In summaries, commits and docs, don't present your own choices as the user's decisions; mark them as yours.

## Working rules

- Plan first: read what you need, then show me a short plan (files to create or change, commands to run) and wait for my OK before writing anything.
- Work in small steps, one concern per commit, on a branch created from main (a hotfix from release) and named as in `docs/contributing.md`.
- Never push to main or release, never run `git push --force`, never change GitHub repository settings (propose them instead).
- Never read, print or edit `.env` files or anything with real secrets. Use `.env.example` with placeholder values.
- Prefer a maintained library over our own code whenever one covers the use case; write our own only when none does, and say why.
- Ask me before adding any dependency that the task or approved plan doesn't name, and before changing a public interface.
- If the same check fails 2 times in a row with the same error, stop and report what you tried. Don't loop.
- An agent never finishes with failing tests unless its summary says which ones fail and why.
- Never deploy or run any command that creates or deletes cloud resources without my explicit OK in this session; show the planned diff first.
<!-- part:mobile -->
- Build UI only from our primitives in `@/components/ui`. Never use a UI primitive that we didn't define (from react-native-paper, React Native or any other library) unless the user permits it. Never add a new primitive unless the user permits it. What is already permitted besides them is in `.claude/rules/ui/ui-components.md`.
<!-- end:part -->
- The app's identity is written only in `app-identity.json`; everything else reads it from there. Docs may write the display name.
- Before finishing: follow "Before finishing any change" above.
- End with a summary: what you did, deviations from the plan and why, decisions you took (mark them as yours, not mine), and anything left for me to do by hand.
