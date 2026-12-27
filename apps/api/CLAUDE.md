# apps/api

The NestJS API: Express, Drizzle and Postgres, bundled by esbuild into one ES module. It depends on no cloud provider. The decisions are in `.claude/rules/api-architecture.md`; the project-wide ones in `.claude/rules/project-decisions.md`.

## Commands

From the repo root, add `-w @myapp/api`, or run them from this folder:

- `npm run lint`, `npm run typecheck`, `npm test`: Vitest runs the unit tests, the e2e tests in `test/`, and the **bundle smoke test**, which builds the bundle and runs `main.mjs` from a folder with no `node_modules`.
- `npm run build`: bundles `dist/main.mjs`.
- `npm run dev`: rebuilds and restarts the server on every change. It reads `apps/api/.env`, copied from `.env.example`. The API starts without a database.

## Health checks

| Route | Answers | Use it for |
|---|---|---|
| `GET /health/live` | 200 with `{ status, version }`, never touches the database | The liveness probe (restarts) |
| `GET /health/ready` | 200 or 503 with `{ status, version, checks }`, runs `SELECT 1` | The readiness probe (sending traffic) |

- Don't use `/health/ready` for liveness: a database outage would restart every API container. A platform with a single probe that restarts containers uses `/health/live`.
- Anything that polls `/health/ready` keeps a database that pauses when idle awake, and running up cost.
- `/health/ready` can take about 6 seconds to fail (a 3 second connection timeout, then a 3 second query timeout), so give the probe a longer timeout.

## Architecture

```
src/main.ts              entry point
src/app.ts, app.module.ts  createApp and AppModule
src/config/              zod env validation, APP_CONFIG, version
src/db/                  client.ts (the only file that creates the pool), schema.ts, DbModule
src/modules/<domain>/    model, repository (+ fake), service, controller, module, tokens, index
test/                    e2e tests, the bundle smoke test, tests of the lint rules
scripts/                 esbuild bundle, build and dev scripts
```

- Layers: controller → service → repository → model. The controller is HTTP only, the service holds business rules and gets its dependencies (repository, clock, ids) through `@Inject` constructor parameters, only the repository file touches Drizzle or the db client, and the model is pure.
- Every constructor parameter of a Nest class needs `@Inject(TOKEN)`; lint rejects the omission. Without it Nest passes `undefined` and fails on first use.
- Modules reach each other only through `index.ts`, and a dependency between modules must be listed in `eslint.config.mjs`.
- Request and response shapes come from `@myapp/contracts`; add the schema there first.
- Tests use the fake repository, never ORM mocks. A new module copies `src/modules/health`.

## Environment

The app refuses to start if a variable is missing or wrong (`src/config/env.ts`), and names the variables, never their values. A new variable goes into `env.ts` and `.env.example`.
