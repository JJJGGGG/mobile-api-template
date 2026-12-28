# Testing

- **Decision:** For code with logic, write the failing test first, then the code. (user)
  - **Why:** A test that was seen failing is known to check something.
  - **Implications:**
    - Docs and config don't need a test first. (user)

- **Decision:** Tests replace our repositories and services with fakes (`*.fake.ts`, in memory), and use mocks only at native and other edges. (user)
  - **Why:** A fake behaves like the real thing, while a mock only repeats what the test expects.
  - **Implications:**
    <!-- part:api -->
    - There are no ORM mocks.
    <!-- end:part -->
    <!-- part:mobile -->
    - Screen tests may mock native modules, the API client and injected services, but not our own components.
    <!-- end:part -->

- **Decision:** Tests live next to the code they test. (user)
  - **Why:** A change and its tests are then found together.
  - **Implications:**
    <!-- part:mobile -->
    - Screen-level flows that render routes are in `apps/mobile/__tests__/`.
    <!-- end:part -->
    <!-- part:api -->
    - Tests that run the whole API or its bundle are in `apps/api/test/`.
    <!-- end:part -->

- **Decision:** Services are tested without a database or a device. (user)
  - **Why:** Their tests stay fast and run anywhere.
