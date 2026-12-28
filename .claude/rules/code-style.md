---
paths:
  - "apps/*/src/**"
  # part:mobile
  - "apps/mobile/variants/**"
  # end:part
  - "packages/*/src/**"
  - "infra/**/*.ts"
---
# Code style

## One function, one job
- A function's name describes everything it does without "and". If it needs "and", split it.
- Pure functions compute. Thin functions at the edges do I/O and call them.
- No boolean flag parameters that switch behavior (save(m, true)). Write two functions.
- At most 4 parameters. Group the rest in an object.
- Early returns over nested ifs.

## Testable by design
- Dependencies are parameters: repositories, other services, the clock (now: () => Date), ids (newId: () => string). Never call new Date() or generate ids inside domain logic.
- Every new or changed function with logic gets a test in the same change. How and where to test is in `testing.md`.

## Changing code
- Change the existing function. No parallel V2 versions, flags or copies.
- Delete what your change made obsolete in the same edit.
- If a change would give a function a second job, split it first, then change it.
- Comments explain why, never what changed.

## Types
- **Decision:** Code has no non-null assertion (`!`) and no type assertion (`as`); `as const` is allowed. (user)
  - **Why:** An assertion hides a type error instead of handling it.
  - **Implications:**
    - Data is parsed with zod or narrowed with a type guard, and `satisfies` checks a value against a type.
    - Lint enforces it (`eslint.config.base.mjs`), and also rejects `@ts-ignore`. (Claude)
    - Test files are exempt: `*.test.*`, `*.spec.*` and the `helpers/` folders under `__tests__/` and `test/`. (user)
