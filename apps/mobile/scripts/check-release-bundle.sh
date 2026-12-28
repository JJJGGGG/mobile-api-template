#!/usr/bin/env bash
# Release check (docs/build-variants.md): exports the Android bundle without a variant and fails if
# any build variant's marker string (__BUILD_VARIANT_<NAME>__) is in it. With a directory argument,
# only checks an existing export there.
set -euo pipefail

dir="${1:-}"
if [[ -z "$dir" ]]; then
  if [[ -n "${BUILD_VARIANT:-}" ]]; then
    echo "check:release builds the app without a variant; unset BUILD_VARIANT (it is \"$BUILD_VARIANT\")." >&2
    exit 1
  fi
  cd "$(dirname "$0")/.."
  dir="$(mktemp -d)"
  trap 'rm -rf "$dir"' EXIT
  # No Hermes bytecode, so the marker strings stay greppable; --clear so nothing cached is reused.
  npx --no -- expo export --platform android --output-dir "$dir" --no-bytecode --clear >/dev/null
fi

if ! find "$dir" -type f \( -name '*.js' -o -name '*.hbc' \) | grep . >/dev/null; then
  echo "Release check failed: no bundle found in $dir." >&2
  exit 1
fi

status=0
grep -rl '__BUILD_VARIANT_[A-Z0-9_-]*__' "$dir" || status=$?
case "$status" in
  1) echo "Release check passed: no build variant marker in the bundle." ;;
  0)
    echo "Release check failed: build variant code is in the bundle (files above). Is BUILD_VARIANT set in .env?" >&2
    exit 1
    ;;
  *)
    echo "Release check failed: grep could not read $dir." >&2
    exit 1
    ;;
esac
