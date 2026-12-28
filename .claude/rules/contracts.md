---
paths:
  - "packages/contracts/**"
  - "apps/*/src/**"
---
# Contracts

- **Decision:** Every endpoint's response, and its request if it takes params, query or body, is defined in `packages/contracts` first, then used by both sides of the endpoint.
  - **Why:** One definition of each shape keeps both sides in step, and a schema change fails the type check of every workspace that uses it.
  - **Implications:**
    - Both sides import the schemas and their inferred types from the contracts package; they don't redefine request or response shapes.
    - An endpoint that takes no input, such as `GET /health/live`, has no request schema.

- **Decision:** `packages/contracts` is pure TypeScript whose source is exported directly, with no build step, and `zod` is its only runtime dependency.
  - **Why:** Both sides of an endpoint consume it, and they run in different places, so it can't depend on either's runtime.
  - **Implications:**
    - Lint allows only `zod` and relative imports, plus `vitest` in tests.
    <!-- part:api -->
    - Imports have no file extensions, so plain Node can't run the source: the API needs a bundler or a TypeScript loader.
    <!-- end:part -->

- **Decision:** Response schemas ignore unknown fields and are never strict objects. (user)
  - **Why:** Installed app versions stay around for months, and must not break when the API adds a field.
  - **Implications:**
    - A response can gain fields, but never lose or change one without a new version.
    <!-- part:api -->
    - API-side request schemas may be strict, because the server controls what it accepts.
    <!-- end:part -->

- **Decision:** Adding a value to an enum in a response is a breaking change. (user)
  - **Why:** An installed app rejects a value it doesn't know.

- **Decision:** Every 4xx and 5xx response has the error shape `{ statusCode, message, requestId }`, except the 503 of `GET /health/ready`. (user)
  - **Why:** The app handles errors in one way, and a user can quote the request id to support.
  - **Implications:**
    - `GET /health/ready` answers 200 or 503 with `{ status, version, checks }` in both cases.
    - `GET /health/live` answers 200 with `{ status, version }`.
    <!-- part:api -->
    - The API creates a request id for every request.
    <!-- end:part -->
