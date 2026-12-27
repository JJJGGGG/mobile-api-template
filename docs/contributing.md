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

## Branch rules

On GitHub's free plan a private repository has no ruleset, so GitHub enforces none of this. The branch rules live in the agents' working rules (`CLAUDE.md`), and people follow them by hand:

- Every change goes through a pull request.
- No direct push to `main` or `release`.
- No force push.

On a paid plan, add a ruleset for `main` and `release`.
