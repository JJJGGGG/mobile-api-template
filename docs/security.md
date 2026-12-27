# Security: handling secrets

The rules themselves, and the accepted risks, are in `.claude/rules/security.md`.

## Where secrets live

- **Local development:** a `.env` file copied from `.env.example`. It holds development values only, never a production credential. `.gitignore` keeps it out of commits.
- **The repo:** no secrets, ever. `.env.example` holds placeholders only. Nothing secret goes behind the `EXPO_PUBLIC_` prefix, because it is inlined into the app bundle.

<!-- adapt: where deployed environments keep their secrets -->

## What the guardrails cover

1. **`.gitignore`:** env files (`.env*` and `*.env`, except `.env.example`), signing keys and certificates (`*.pem`, `*.key`, `*.p8`, `*.p12`, `*.jks`, `*.keystore`, `*.mobileprovision`), credentials files and local databases.
2. **gitleaks pre-commit hook (`.husky/pre-commit`):** scans the staged changes before every commit and rejects the commit if it finds a secret. If gitleaks isn't installed, or resolves to a copy inside `node_modules`, the hook blocks the commit.
3. **gitleaks config (`.gitleaks.toml`):** the default gitleaks rules, plus a rule for passwords in `postgres://` and `postgresql://` URLs. The project adds no allowlist, but the default one still applies: it skips some files (such as lockfiles, images and `.gitleaks.toml`) and some values (such as `${DB_PASSWORD}`). A literal placeholder such as `change-me` in such a URL is reported.
4. **gitleaks in CI (added in step 9):** scans the full git history, so it also catches commits that skipped the hook.
5. **Claude Code guardrails:** the env-file hook and the `Read` and `Edit` deny rules in `.claude/settings.json`, which keep Claude's tools away from env files, keys and credentials. A script that opens a file itself gets past them.

## Git hooks

husky sets them up when you run `npm install`.

| Hook | What it runs |
|---|---|
| `pre-commit` | gitleaks on the staged changes, with `.gitleaks.toml` |
| `pre-push` | `npm run lint`, `npm run typecheck` and `npm test` |

`pre-push` checks the working tree, not the commits being pushed, so uncommitted changes can make it pass or fail wrongly.

## What skips them

- `git commit --no-verify` skips `pre-commit`, and `git push --no-verify` skips `pre-push`. `HUSKY=0` skips both. Don't use them to get past a finding.
- Git doesn't run the pre-commit hook for a clean merge, and generally not for a rebase or cherry-pick.
- A clone where `npm install` hasn't run, or ran with `--ignore-scripts`, has no hooks.
- `git add -f` adds a file that `.gitignore` excludes. The hook still scans its content.

CI will scan the full history (added in step 9). It runs after the push, so treat a secret it finds as leaked. Until then, nothing else catches a commit that skipped the hook; to scan the history yourself, run `gitleaks git --redact --config .gitleaks.toml`. GitHub's push protection would stop a secret before it reaches the remote, but a private repository needs a paid plan for it.

gitleaks finds known token formats and high-entropy values assigned to secret-looking names. A random string without that context, or a short or low-entropy password, can get through, so the first protection is still not putting secrets in the repo.

## Installing gitleaks

The hook uses the gitleaks binary, not an npm package. It is tested with **8.30.1**. The hook doesn't check the version.

- Download the release for your platform from <https://github.com/gitleaks/gitleaks/releases> and put `gitleaks` on your `PATH`, or
- `go install github.com/zricethezav/gitleaks/v8@v8.30.1`.

Check it with `gitleaks version`. `go install` puts the binary in `$(go env GOPATH)/bin`, which must be on your `PATH`, and a binary built that way may not report its version number.

## False positives

The hook only prints how many leaks it found. To see each finding and its fingerprint, run `gitleaks git --staged --redact -v --config .gitleaks.toml`.

If gitleaks flags something that isn't a secret (a test fixture, a hash), add the finding's fingerprint to a `.gitleaksignore` file in the root (create it if needed) and say why in the commit message. Don't add an allowlist to `.gitleaks.toml` for a single finding. Both files need a security review.

## If a secret leaks

A secret that reached a commit counts as leaked, even if the commit was never pushed.

1. **Rotate first.** Revoke or rotate the credential where it was issued. Rewriting history doesn't un-leak it.
2. **Check for misuse.** Look at the provider's logs for activity since the leak.
3. **Clean the history.**
   - Not pushed yet: amend or reset the commit locally.
   - Already pushed: remove it with `git filter-repo` on a fresh clone. This needs a force push, so only the repo owner does it. Ask GitHub Support to remove cached copies, and have every collaborator clone again.
4. **Prevent a repeat.** If gitleaks missed it, add a rule to `.gitleaks.toml` and check it without committing, for example with `echo '<fake value>' | gitleaks stdin --config .gitleaks.toml`.
