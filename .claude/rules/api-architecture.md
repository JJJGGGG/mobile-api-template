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

- **Decision:** `apps/api/Dockerfile`, built from the repo root, ships only the bundle on a plain Node image pinned by digest, as a numeric non-root user. (user)
  - **Why:** It runs on any container platform, and a pinned image makes builds repeatable.
  - **Implications:**
    - Base-image security updates arrive only when someone merges a digest bump, which Dependabot proposes weekly.
    - The root `.dockerignore` lists what enters the build context and keeps secrets out of it. (Claude)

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

- **Decision:** Migrations run from a development machine or CI, never from the production image; a machine migrates only local or development databases, and CI migrates deployed ones. (user)
  - **Why:** The production image holds only the bundle, and production credentials don't belong on a development machine.

- **Decision:** Locally, Docker Compose migrates with the `migrate` stage of `apps/api/Dockerfile`, which starts from a dependencies-only stage. (user)
  - **Why:** It needs no bundle, and the production image stays the same.
  - **Implications:**
    - The stage holds the API sources and dev dependencies, so it is never deployed.

- **Decision:** `npm run dev:up` starts only Postgres, and `npm run stack:up` also builds and starts the API. (user)
  - **Why:** Day-to-day work runs the API with `npm run dev`, which reloads on changes; the full stack is for a production-like check.
  - **Implications:**
    - `dev:down`, `dev:reset` and `dev:logs` cover both.
    - `dev:reset` drops the volume and then runs `dev:up`, so it doesn't restart the API container. (Claude)

- **Decision:** Locally, migrations run only on demand, never as part of starting the stack. (user)
  - **Why:** Migrating is a step the developer chooses.
  - **Implications:**
    - `npm run dev:migrate` (Docker) and `db:migrate` (on the machine) are the two commands that apply them.
    - `dev:reset` leaves a database with no migrations applied. (user)
    - The API can start before its migrations are applied, and `/health/ready` only checks the connection.

## Logging and errors

- **Decision:** The request id and request log come from `pino-http`, mounted first in `configureApp`. (user)
  - **Why:** It runs before Nest's body parser, so a malformed body still gets an id and a log line.
  - **Implications:**
    - The id is always generated by the server; a client's `x-request-id` is ignored. (Claude)
    - `@nestjs/observe` was rejected: its licence only allows sending data to its hosted service.

- **Decision:** Logs carry only allowlisted fields: never headers, bodies, query strings, tokens, database values or error messages. (user)
  - **Why:** Any request or row data in a log is a leak.
  - **Implications:**
    - An error is logged as its class and stack frames, including one raised while the app is being built. (user)
    - `nestjs-pino` passes error messages through, so a pino hook replaces them.
    - The top-level fields of a line are allowlisted too; a new one is added to `LOG_FIELDS`. (Claude)

- **Decision:** A successful `GET /health/live` is not logged. (user)
  - **Why:** Probes call it every few seconds.

- **Decision:** A global exception filter answers every error with `{ statusCode, message, requestId }`, with a fixed message for the status. (user)
  - **Why:** An error's own message can carry internals or data.
  - **Implications:**
    - `GET /health/ready` sets its 503 without throwing, so it keeps the health shape.

- **Decision:** A `/health/ready` 503 is logged as a single warning with the request id and the failing checks. (user)
  - **Why:** It is an expected answer, and a stack trace from inside the request logger tells nothing.

## Security

- **Decision:** Every route is rate limited by default, and `GET /health/live` is exempt. (user)
  - **Why:** A new route is protected without anyone remembering to.
  - **Implications:**
    - The limits come from `THROTTLE_LIMIT` and `THROTTLE_TTL_SECONDS`, 60 requests a minute for each route and client address by default. (Claude)
    - The count is per instance and in memory, so it is best effort.

- **Decision:** `trust proxy` is a hop count from config, 0 by default, never `true`. (user)
  - **Why:** A client can write anything in `X-Forwarded-For`.
  - **Implications:**
    - Behind a load balancer with 0, all clients share one rate limit.

- **Decision:** CORS is closed unless `CORS_ORIGINS` lists exact origins. (user)
  - **Why:** No browser origin should reach the API by default.

- **Decision:** Permission checks live in Nest guards, never in controllers or services. (user)
  - **Why:** Every route's access is then decided in one place and can be reviewed there.
  - **Implications:**
    - The `security-reviewer` agent checks that every new route is covered.

## Health and configuration

- **Decision:** `GET /health/live` never touches the database, and `GET /health/ready` checks it, answering 200 or 503. (user)
  - **Why:** A platform restarts containers on liveness, and a database outage must not restart them.

- **Decision:** The environment is validated with zod at startup, and the app refuses to start if a variable is missing or wrong. (user)
  - **Why:** A misconfigured deployment should fail loudly.
  - **Implications:**
    - Errors name variables and reasons, never values.
