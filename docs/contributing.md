# Contributing

## Branches

- **`main`:** the integration branch. Every change reaches it through a pull request; nobody pushes to it directly.
- **`release`:** stable code only. It doesn't exist yet: it is created at the first release, and moves forward when a version ships.
- **Feature branches:** branch from `main` and name the branch by the kind of change:
  - `feature/…`: new functionality.
  - `fix/…`: bug fixes.
  - `docs/…`: documentation only.
  - `chore/…`: tooling, dependencies, CI, cleanup.

## Flow

1. **Change:** create a branch from `main`, commit, and open a pull request to `main`.
2. **Ship:** open a pull request from `main` to `release`. After it merges, tag the release on `release` (for example `git tag v1.2.0 && git push origin v1.2.0`).
3. **Hotfix:** branch `fix/…` from `release`, open a pull request to `release`, then open a second pull request merging the fix into `main`, so the two branches don't drift apart.

## CI

GitHub Actions runs the job **`checks`** (`.github/workflows/ci.yml`) on pull requests to `main` and `release`, and on pushes to `main`. Merge a pull request only when it is green. `checks` is the name to require in a ruleset.

<!-- part:api -->
The job **`docker`** (`.github/workflows/docker.yml`) builds the API image only when `apps/api/Dockerfile`, `.dockerignore`, `docker-compose.yml` or that workflow change. Never require it: it doesn't run on other pull requests, which would then wait for it forever. A change elsewhere can break the image and show only at its next run, for example a new workspace missing from the Dockerfile.
<!-- end:part -->

To bump gitleaks, change `GITLEAKS_VERSION` in `ci.yml`, and `GITLEAKS_SHA256` to the hash of the `linux_x64` tarball in the release's `gitleaks_<version>_checksums.txt`. Update the version in `docs/security.md` too.

<!-- part:template -->
In the template only, the job **`setup`** (`.github/workflows/template.yml`) runs `npm run test:setup` on pull requests to `main` and on pushes to `main`.
<!-- end:part -->

## Dependency updates

Dependabot (`.github/dependabot.yml`) opens pull requests weekly: npm (minor and patch together, each major on its own) and GitHub Actions. Taking a major version is the repository owner's call.

<!-- part:api -->
It also covers the API's Dockerfile and the images of `docker-compose.yml`.
<!-- end:part -->

It skips these version updates (security updates still arrive, once turned on in the repository's settings):

<!-- part:mobile -->
- **Packages of the Expo SDK** (`expo`, `react`, `react-native` and the rest of its `ignore` list): run `npx expo install --fix` in `apps/mobile`, then rebuild the app and check it on a device. `checks` fails if a package that the installed `expo` lists a version for doesn't match it. A new package of the SDK is added to the list.
<!-- end:part -->
<!-- part:api -->
- **Node majors:** change `.nvmrc` and both `FROM` lines of the Dockerfile together.
<!-- end:part -->

## Branch rules

On GitHub's free plan a private repository has no ruleset, so GitHub enforces none of this. The branch rules live in the agents' working rules (`CLAUDE.md`), and people follow them by hand:

- Every change goes through a pull request.
- No direct push to `main` or `release`.
- No force push.

On a paid plan, add a ruleset for `main` and `release`, and require the `checks` status check in it.
