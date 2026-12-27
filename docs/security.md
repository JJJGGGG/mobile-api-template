# Security: handling secrets

The rules themselves, and the accepted risks, are in `.claude/rules/security.md`.

## Where secrets live

- **Local development:** a `.env` file copied from `.env.example`. It holds development values only, never a production credential. `.gitignore` keeps it out of commits.
- **The repo:** no secrets, ever. `.env.example` holds placeholders only. Nothing secret goes behind the `EXPO_PUBLIC_` prefix, because it is inlined into the app bundle.

<!-- adapt: where deployed environments keep their secrets -->

## What the guardrails cover

1. **`.gitignore`:** env files (`.env*` and `*.env`, except `.env.example`), signing keys and certificates (`*.pem`, `*.key`, `*.p8`, `*.p12`, `*.jks`, `*.keystore`, `*.mobileprovision`), credentials files and local databases.
2. **gitleaks pre-commit hook (added in step 3):** scans the staged changes before every commit and rejects the commit if it finds a secret.
3. **gitleaks in CI (added in step 9):** scans the full git history, so it also catches commits that skipped the hook.
4. **Claude Code guardrails:** the env-file hook and the `Read` and `Edit` deny rules in `.claude/settings.json`, which keep Claude's tools away from env files, keys and credentials. A script that opens a file itself gets past them.

## What skips them

- `git commit --no-verify` and `HUSKY=0` skip the pre-commit hook. Don't use them to get past a finding.
- Git doesn't run the pre-commit hook for a clean merge, and generally not for a rebase or cherry-pick.
- `git add -f` adds a file that `.gitignore` excludes.

CI scans the full history (step 9), so it catches such a commit, but only after it is pushed: treat that secret as leaked and rotate it. GitHub's push protection would stop it earlier, but a private repository needs a paid plan for it.

gitleaks finds known token formats and high-entropy values. A short or low-entropy password can get through, so the first protection is still not putting secrets in the repo.

## Installing gitleaks

The hook uses the gitleaks binary, not an npm package. It is tested with **8.30.1**.

- Download the release for your platform from <https://github.com/gitleaks/gitleaks/releases> and put `gitleaks` on your `PATH`, or
- `go install github.com/zricethezav/gitleaks/v8@v8.30.1`.

Check it with `gitleaks version`. `go install` puts the binary in `$(go env GOPATH)/bin`, which must be on your `PATH`, and a binary built that way may not report its version number.
