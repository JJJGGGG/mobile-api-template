# MyApp

<!-- part:template -->
This is the README of a template repository. It scaffolds a new app: an Expo mobile app and a NestJS API in one npm-workspaces monorepo. `npm run setup` turns it into the app's own README (see "Creating an app from the template").
<!-- end:part -->

## Prerequisites

- [Node.js](https://nodejs.org/), the version in `.nvmrc`, and npm.
- [gitleaks](https://github.com/gitleaks/gitleaks), for the pre-commit hook; see [docs/security.md](docs/security.md).
<!-- part:api -->
- [Docker](https://docs.docker.com/get-docker/), with Docker Compose, for local Postgres and the API.
<!-- end:part -->
- [Claude Code](https://claude.com/claude-code) 2.1.295 or later, if you work with it: older versions don't block a call when the env hook fails to run.
<!-- part:mobile -->
- [Android Studio](https://developer.android.com/studio), for the Android SDK and emulator.
- Xcode, only for iOS.
<!-- end:part -->

## Commands

`npm run lint`, `npm run typecheck` and `npm test`, from the root, run that script in every workspace that has it; `lint` also checks the root's own files. `npm test` first runs the Claude Code hook tests. The workspaces are:

<!-- part:api -->
- `apps/api`: the API.
<!-- end:part -->
<!-- part:mobile -->
- `apps/mobile`: the app.
<!-- end:part -->
- `packages/contracts`: the zod schemas of requests and responses.

<!-- part:template -->
In the template, `npm test` also runs the quick tests of `npm run setup`.
<!-- end:part -->

## Tests

The testing rule is in [.claude/rules/testing.md](.claude/rules/testing.md). Coverage and mutation testing run on demand, to find untested code and redundant tests. Neither has a threshold, and no hook runs them.

### Coverage

`npm run coverage`, from the root, runs the tests of every workspace with coverage, and lists the files that no test imports too. Each workspace writes its report into its own `coverage/` folder, which is gitignored.

### Mutation testing

[StrykerJS](https://stryker-mutator.io/) changes the code of the models and services, and runs the tests against each change (a mutant). A mutant that **survives** is behavior that no test checks: add a test that fails on it, unless the change can't be observed.

- `npm run mutation` runs every workspace with a `mutation` script, and `-w <workspace>` one of them. It takes a few minutes at most while there are few models and services, so run it by hand, never in CI on every pull request.
- The report is in `apps/<app>/reports/mutation/mutation.html`.
- To look for redundant tests, add `-- --disableBail` to a workspace's command. Without it Stryker stops at the first test that kills a mutant, so the others look useless. A test that kills only mutants that other tests kill is a candidate, not a verdict: it may check something outside models and services.
- Stryker copies the app into `.stryker-tmp/`, leaving out env, key and credential files (`ignorePatterns` in each `stryker.config.json`; a new kind of secret file is added there too).

## CI

On pull requests to `main` and `release`, and on pushes to `main`, GitHub Actions runs lint, typecheck, the tests and gitleaks over the full history. Coverage, mutation testing and CodeQL don't run in CI. Details are in [docs/contributing.md](docs/contributing.md#ci).

<!-- part:mobile -->
It also runs the Expo package version check and the release bundle check. The Maestro flows don't run in CI.
<!-- end:part -->

<!-- part:api -->
The API image is built only when the Docker files change.
<!-- end:part -->

<!-- part:template -->
The template's own repository is public, so it can have CodeQL: turn on "default setup" in its settings (Code security). There is no workflow file for it, because it would fail in a private app repository on the free plan.
<!-- end:part -->

<!-- part:api -->
## Local database

`docker-compose.yml` is for local work only, never a deployment.

1. Copy `.env.example` to `.env`, in the repo root.
2. `npm run dev:up` starts Postgres on `127.0.0.1:5432`.
3. `npm run dev:migrate` applies the migrations. Starting the database or the stack never does.

| Command | What it does |
|---|---|
| `npm run dev:up` | Starts Postgres. |
| `npm run dev:migrate` | Applies the migrations, starting Postgres first if needed. Run it after adding one. |
| `npm run stack:up` | Builds and starts Postgres and the API image on `127.0.0.1:3000`, for a production-like check. It takes the port of `npm run dev`. |
| `npm run dev:down` | Stops and removes the containers. The data stays. |
| `npm run dev:reset` | **Deletes the database**, then does `dev:up`. The new database has no migrations applied. |
| `npm run dev:logs` | Follows the logs of the running containers. |

`.env` is for Docker Compose, and `apps/api/.env` for the API and `db:migrate` on your machine. Their `DB_NAME`, `DB_USER` and `DB_PASSWORD` must match, and `DB_PORT` in `apps/api/.env` must equal `POSTGRES_PORT` in `.env`.

Postgres takes the user, password and database name only when its volume is new, so after changing one, run `npm run dev:reset`. The volume belongs to the compose project, which takes the name of the repository's folder.
<!-- end:part -->

<!-- part:api -->
## API

1. Copy `apps/api/.env.example` to `apps/api/.env`.
2. `npm run dev -w @app/api` serves it on port 3000, rebuilding on every change.
3. `npm run build -w @app/api` bundles it into `apps/api/dist/main.mjs`.
4. `docker build -f apps/api/Dockerfile -t api .` builds its image.

It starts without a database, and `GET /health/ready` answers 503 until it can reach one (see "Local database"). Health probes and the architecture are in [apps/api/CLAUDE.md](apps/api/CLAUDE.md).
<!-- end:part -->

<!-- part:mobile -->
## Mobile

1. Copy `apps/mobile/.env.example` to `apps/mobile/.env`.
2. `npm run android -w @app/mobile` builds and installs the development build and starts Metro. It needs the Android SDK and a device or emulator.
<!-- end:part -->
<!-- part:api+mobile -->
3. With an API on port 3000 of your machine, a phone connected over adb reaches it after `adb reverse tcp:3000 tcp:3000`.
<!-- end:part -->
<!-- part:mobile -->

The health feature (`apps/mobile/src/features/health`) is the example to replace with the first real feature. Without a backend at `EXPO_PUBLIC_API_URL`, its cards show their error state.

The app doesn't run in Expo Go. iOS needs Xcode and has not been checked. Build variants and end-to-end tests are in [docs/build-variants.md](docs/build-variants.md). Commands, architecture and the design system are in [apps/mobile/CLAUDE.md](apps/mobile/CLAUDE.md) and [docs/design-system.md](docs/design-system.md).
<!-- end:part -->

## Git hooks

`npm install` sets them up with husky.

- `pre-commit` scans the staged changes with gitleaks, and blocks the commit if gitleaks isn't installed.
- `pre-push` runs `npm run lint`, `npm run typecheck` and `npm test` on the working tree.

`--no-verify` and `HUSKY=0` skip them, and Git generally doesn't run `pre-commit` for merges and rebases. Details are in [docs/security.md](docs/security.md#what-skips-them).

## App identity

`app-identity.json`, in the repo root, is the only place the app's identity is written; everything else reads it from there.

| Field | What it is |
|---|---|
| `displayName` | The name people see. |
| `slug` | The short name of the project. |

<!-- part:mobile -->
The file also holds `scheme`, the URL scheme of the app's own links, and `appId`, the Android package and iOS bundle id.
<!-- end:part -->

<!-- part:template -->
The template ships sample values, so everything builds and tests before any renaming.
<!-- end:part -->

To rename the app, edit the file.

<!-- part:mobile -->
Then run `npx expo prebuild --clean` in `apps/mobile`, which regenerates the native folders. The `appId` can't change after the app is published to a store: it would be a different app there. The e2e build's id and scheme are derived from the file, by adding `.e2e` and `-e2e`.
<!-- end:part -->

<!-- part:template -->
## Creating an app from the template

1. Create a private repository from this template.
2. Run `npm install`, then `npm run setup`. It asks which parts to keep (mobile app, API), the name, the slug and, if you keep mobile, the reverse domain, URL scheme and app id, then removes what you don't keep and itself. It commits nothing: review the changes with `git diff`, then commit them. It only runs on a clean tree.
3. Go through the checklist below.
4. Create the Jira project and the cards.

Each question has a flag, so it can run without prompts: `npm run setup -- --parts mobile,api --name "Sample App" --domain org.sample --slug sample-app --scheme sample --app-id org.sample.app --yes`. `--domain`, `--scheme` and `--app-id` are only for an app that keeps mobile. With `--yes`, a question without a flag takes its default, and setup stops if removing a part would delete ignored files, such as a `.env`, unless `--delete-ignored` is passed too.

A change to the template is checked with `npm run test:setup`, which runs setup on copies of the repo. It takes a few minutes, so it is not part of `npm test`; `.github/workflows/template.yml` runs it. A block that belongs to one part is marked with `part:` comments, and whole files are listed in `scripts/setup/parts.mjs`.
<!-- end:part -->

## Roadmap

Planned work is in [ROADMAP.md](ROADMAP.md).

## License

The template is licensed under [MIT No Attribution](LICENSE) (MIT-0).

## Adapt per app

Every file to adapt ships as a placeholder version, never empty: change its content to fit the app.

- [ ] Name and identifiers, in `app-identity.json` (see "App identity").
- [ ] The `@app/` package scope: keep it, or rename it by hand everywhere `git grep @app/` finds it.
<!-- part:mobile -->
- [ ] Settle the `appId` before the first release to a store.
<!-- end:part -->
- [ ] README: say what the app does. No `LICENSE` file while the repository is private; say "All rights reserved".
- [ ] `.env.example` values. For paid services, use development keys with a spending cap.
<!-- part:mobile -->
- [ ] Links that may open the app from outside, in `apps/mobile/src/utils/links/incoming-link.ts`: only Home.
- [ ] Android backup and device transfer are off (`android.allowBackup` and the `with-no-device-transfer` plugin in `apps/mobile/app.json`); an app whose users keep their data on a new phone changes both, their test, the Android backup check of the `security-reviewer` agent and the decision in `.claude/rules/security.md`.
- [ ] Image hosts in `apps/mobile/src/config/image-hosts.ts`: empty, so no image is loaded from the network.
<!-- end:part -->
- [ ] `CLAUDE.md` and `.claude/rules/project-decisions.md`.
- [ ] Product checks of the `security-reviewer` agent.
<!-- part:mobile -->
- [ ] Product UI rules and the copy in `privacy-ui.md`.
- [ ] Design identity tokens and the direction in `docs/design-system.md`.
- [ ] Splash color in `apps/mobile/app.json`, the app icon and the splash image.
- [ ] i18n languages.
- [ ] Demo data and Maestro flows.
<!-- end:part -->
- [ ] Cloud: provider, infrastructure as code, account, regions, budget, throttling and `docs/deploy.md`.
- [ ] GitHub settings: turn on Dependabot alerts and security updates. A ruleset, secret scanning, push protection and CodeQL need a paid plan on a private repository, so they become a card.
- [ ] Ruleset, secret scanning and CodeQL, for when the repository is on a paid plan.
- [ ] App identity.
- [ ] Evals, if the app has an AI agent.
<!-- part:mobile -->
- [ ] Pin model downloads, if the app downloads models.
<!-- end:part -->
