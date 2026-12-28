# apps/api

The NestJS API: Express, Drizzle and Postgres, bundled by esbuild into one ES module. It depends on no cloud provider. The decisions are in `.claude/rules/api-architecture.md`; the project-wide ones in `.claude/rules/project-decisions.md`.

## Commands

From the repo root, add `-w @myapp/api`, or run them from this folder:

- `npm run lint`, `npm run typecheck`, `npm test`: Vitest runs the unit tests, the e2e tests in `test/`, and the **bundle smoke test**, which builds the bundle and runs `main.mjs` from a folder with no `node_modules`.
- `npm run coverage`: the tests with coverage.
- `npm run mutation`: mutation testing of `src/modules/*/*.model.ts` and `*.service.ts` (`README.md`).
- `npm run build`: bundles `dist/main.mjs`.
- `npm run db:generate`: writes a migration into `drizzle/` from `src/db/schema.ts`. It connects to nothing, but the `DB_*` variables must be set, because the config validates them.
- `npm run db:migrate`: applies the migrations to the database the `DB_*` variables name, from the environment or `apps/api/.env`. Both scripts name `drizzle-kit`'s path in the root `node_modules`, to run it with `--env-file-if-exists`.
- `npm run dev`: rebuilds and restarts the server on every change. It reads `apps/api/.env`, copied from `.env.example`. The API starts without a database.

## Local database

`docker-compose.yml`, in the repo root, is for local work only. It reads the root `.env`; `npm run dev` and `db:migrate` read `apps/api/.env`, and the two must match (`README.md`).

- `npm run dev:up` starts Postgres; `npm run dev:reset` deletes the data first.
- `npm run stack:up` also builds and runs the API image. `npm run dev:down` stops everything.
- Migrations run only on demand, with `npm run dev:migrate`: on a new or reset database, and after `npm run db:generate`.
- Postgres is pinned by digest too: Dependabot proposes the bumps. To bump it by hand, run `docker buildx imagetools inspect postgres:17` and copy the `Digest` into `docker-compose.yml`. A new major needs the user's OK, and can't read the old volume.

## Docker

From the repo root:

- `docker build -f apps/api/Dockerfile -t myapp-api .`
- `docker run --rm -p 127.0.0.1:3000:3000 --env-file apps/api/.env -e NODE_ENV=production myapp-api`. Inside the container `localhost` is the container itself, so `DB_HOST` must name a host it can reach; the API starts either way.

The final image holds only the bundle, runs as user 10001 and sets `NODE_ENV=production`. A new workspace's `package.json` must be added to the Dockerfile, or `npm ci` fails.

The base image is pinned by digest, so its security updates arrive only when the digest is bumped. Dependabot proposes the bumps weekly. To bump it by hand, run `docker buildx imagetools inspect node:24-slim` and copy the `Digest` into both `FROM` lines that name the image.

## Migrations

- They run from a development machine or CI, never from the production image, and the API never runs them at startup. That image holds only the bundle; the `migrate` stage of the Dockerfile is for the local database.
- From your machine, migrate only local or development databases. CI migrates deployed ones, with the password from its secret store: a deployed database's credentials don't belong on a development machine (`.claude/rules/security.md`).

## Health checks

| Route | Answers | Use it for |
|---|---|---|
| `GET /health/live` | 200 with `{ status, version }`, never touches the database | The liveness probe (restarts) |
| `GET /health/ready` | 200 or 503 with `{ status, version, checks }`, runs `SELECT 1` | The readiness probe (sending traffic) |

- Don't use `/health/ready` for liveness: a database outage would restart every API container. A platform with a single probe that restarts containers uses `/health/live`.
- Anything that polls `/health/ready` keeps a database that pauses when idle awake, and running up cost.
- `/health/ready` is rate limited, `/health/live` is not.
- `/health/ready` can take about 6 seconds to fail (a 3 second connection timeout, then a 3 second query timeout), so give the probe a longer timeout.

## Architecture

```
src/main.ts              entry point
src/app.ts, app.module.ts  createApp, configureApp and AppModule
src/config/              zod env validation, APP_CONFIG, version
src/common/              request logging and ids, errors and the exception filter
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

## Logging, request ids and errors

- Every request gets a new id, sent back in `X-Request-Id`, in every log line written during the request and in error bodies. An id sent by the client is ignored.
- Never log bodies, headers, query strings or error messages. The serializers and `LOG_FIELDS` in `src/common/logging.ts` are allowlists: an unlisted field is dropped, so extend them deliberately.
- An error is logged with its class and stack frames only. A message you write yourself is kept, so never build one from request or database data, and never pass data as a format argument (`%o`, `%j`, `%s`).
- A `/health/ready` 503 is one warning with the request id and the failing checks, with no stack trace.
- A successful `GET /health/live` is not logged; its failures and every other request are.
- Don't put a secret or personal data in a route path: paths are logged.
- Errors leave as the `ErrorResponse` contract. Throw Nest `HttpException`s; don't build error bodies by hand.
- HTTP setup goes in `configureApp`, which `createApp` and the e2e tests share.

## Security

- Helmet on every response. CORS is closed unless `CORS_ORIGINS` lists origins.
- Every route is rate limited (`THROTTLE_LIMIT` per `THROTTLE_TTL_SECONDS`, per route and client address) unless it has `@SkipThrottle()`. The count is per instance, and it misses unknown paths (404), rejected bodies (400, 413) and CORS preflights, so put a limit in front if you need a real one.
- **`TRUST_PROXY_HOPS`:** set it to the number of proxies in front of the API. Left at 0 behind a load balancer, all clients share one limit, and readiness probes through it can get a 429. Set too high, a client can choose its own address.

## Environment

The app refuses to start if a variable is missing or wrong (`src/config/env.ts`), and names the variables, never their values. A new variable goes into `env.ts` and `.env.example`.
