---
paths:
  - "apps/api/**"
---
# API architecture

Feature modules under `apps/api/src/modules/<domain>/`, layered controller → service → repository → model, with the shared pieces in `src/config`, `src/db` and `src/common`.

## Layers

- **Decision:** Each domain is a module folder with `<domain>.controller.ts` (HTTP only), `.service.ts` (business rules), `.repository.ts` (the only file that touches the database), `.model.ts` (pure types and functions), `.repository.fake.ts` (in-memory fake for tests), `.tokens.ts`, `.module.ts` and an `index.ts` public API. (user)
  - **Why:** One direction of imports keeps each change inside one module and keeps services testable without a database.
  - **Implications:**
    - A service imports its repository interface with `import type` only.
    - Other modules import a module only through its `index.ts`, and only if `eslint.config.mjs` lists the dependency.
    - `eslint-plugin-boundaries` and `no-restricted-imports` enforce this in `apps/api/eslint.config.mjs`, and `test/layer-rules.test.ts` proves they fire.

- **Decision:** Every constructor parameter of a Nest class has an explicit `@Inject(TOKEN)`, and `emitDecoratorMetadata` stays off. (user)
  - **Why:** esbuild can't emit decorator metadata, and Vitest doesn't either, so tests behave like the bundle.
  - **Implications:**
    - A missing `@Inject` is not a startup error: Nest builds the class with `undefined` and it fails on first use.
    - A lint rule rejects the omission, and `test/inject-rule.test.ts` proves it fires.

## Runtime and build

- **Decision:** `apps/api` is an ES module package on Nest 12, tested with Vitest. (user)
  - **Why:** Nest 12 ships ES modules only.

- **Decision:** esbuild bundles the API into `dist/main.mjs`, with no `node_modules` at runtime. (user)
  - **Why:** `packages/contracts` exports TypeScript source, and one file runs anywhere Node runs.
  - **Implications:**
    - `test/bundle.smoke.test.ts`, part of `npm test`, runs the bundle from a folder with no `node_modules`.
    - The bundle starts with a `createRequire` banner, because CommonJS dependencies call `require()`.
    - `scripts/dev.mjs` replaces `nest start --watch`, which can't run workspace packages that export TypeScript source.

- **Decision:** The API depends on no cloud provider's packages or services. (user)
  - **Why:** An app made from the template chooses its own cloud.

## Database

- **Decision:** The database is Postgres, reached with Drizzle over `pg`. (user)
  - **Why:** It runs the same against a local container and a managed provider.
  - **Implications:**
    - The pool connects on the first query, so the app starts without a database.

- **Decision:** The connection is configured with separate `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` and `DB_SSL` variables, not a URL. (user)
  - **Why:** A URL with a password trips the gitleaks Postgres rule, and weakening the rule is worse.
  - **Implications:**
    - `.env.example` documents how to split a provider's URL.

- **Decision:** `DB_SSL` has no default, and `true` verifies the server's certificate. (Claude)
  - **Why:** An unencrypted or unverified connection should never happen by omission.

- **Decision:** A database connection or query that takes more than 3 seconds fails. (a timeout: user; 3 seconds: Claude)
  - **Why:** An unreachable database must produce a 503, not a hanging request.
  - **Implications:**
    - The limit applies to every query; a slower one needs its own decision.

## Health and configuration

- **Decision:** `GET /health/live` never touches the database, and `GET /health/ready` checks it, answering 200 or 503. (user)
  - **Why:** A platform restarts containers on liveness, and a database outage must not restart them.

- **Decision:** The environment is validated with zod at startup, and the app refuses to start if a variable is missing or wrong. (user)
  - **Why:** A misconfigured deployment should fail loudly.
  - **Implications:**
    - Errors name variables and reasons, never values.
