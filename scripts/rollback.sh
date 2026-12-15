#!/usr/bin/env bash
# Point <root>/current at an existing release. This is a symlink flip: it builds nothing, installs
# nothing and runs no gates, so it can serve as an incident rollback.
#
#   scripts/rollback.sh [--root DIR] --previous
#   scripts/rollback.sh [--root DIR] <release-name>
set -euo pipefail

program=rollback
# shellcheck source=scripts/lib/releases.sh
source "$(dirname -- "${BASH_SOURCE[0]}")/lib/releases.sh"

repo=$(release_repo_root)
root_arg=${RELEASE_ROOT:-}
target=
previous=0

usage() {
  cat <<'EOF'
Usage: scripts/rollback.sh [--root DIR] (--previous | <release-name>)

  --root DIR       deployment root holding releases/ and current (default: $RELEASE_ROOT, then the
                   checkout containing this script)
  --previous       roll back to the newest release that current does not already point at
  <release-name>   roll back to releases/<release-name>, for example 0.78.3-1a2b3c4d5e6f
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --root)
      [[ $# -ge 2 ]] || die "--root needs a value"
      root_arg=$2
      shift 2
      ;;
    --previous)
      previous=1
      shift
      ;;
    -h | --help)
      usage
      exit 0
      ;;
    --*)
      usage >&2
      die "unknown option: $1"
      ;;
    *)
      [[ -z "$target" ]] || die "expected one release name, got '$target' and '$1'"
      target=$1
      shift
      ;;
  esac
done

if [[ "$previous" = 1 ]] && [[ -n "$target" ]]; then
  die "choose either --previous or a release name, not both"
fi
if [[ "$previous" = 0 ]] && [[ -z "$target" ]]; then
  usage >&2
  die "--previous or a release name is required"
fi

root=${root_arg:-$repo}
case "$root" in
  /*) ;;
  *) root="$PWD/$root" ;;
esac
[[ -d "$root/releases" ]] || die "no releases directory under $root"
root=$(cd -- "$root" && pwd)
releases="$root/releases"

# Take the same lock as release.sh before reading `current` or choosing a target. A release prunes
# under this lock, so without it a rollback could select a directory that the prune then deletes,
# leaving `current` dangling.
lock_dir="$root/.release.lock"
if ! mkdir "$lock_dir" 2>/dev/null; then
  die "another release is in progress at $root (lock: $lock_dir)"
fi
cleanup() {
  rmdir "$lock_dir" 2>/dev/null || true
}
trap cleanup EXIT

current_rel=$(readlink -- "$root/current" 2>/dev/null || true)

if [[ "$previous" = 1 ]]; then
  [[ -n "$current_rel" ]] || die "current does not point at a release; name a release instead"
  target_rel=
  while IFS= read -r dir; do
    rel="releases/${dir##*/}"
    [[ "$rel" = "$current_rel" ]] && continue
    target_rel=$rel
    break
  done < <(release_ordered_dirs "$releases")
  [[ -n "$target_rel" ]] || die "no previous release is available under $releases"
  name=${target_rel#releases/}
else
  name=${target#releases/}
  name=${name%/}
  case "$name" in
    '' | . | .. | */*) die "release name must be a directory name under $releases" ;;
  esac
  target_rel="releases/$name"
  [[ -d "$root/$target_rel" ]] || die "release '$name' does not exist under $releases"
fi

[[ -f "$root/$target_rel/index.html" ]] ||
  die "release '$name' is incomplete (no index.html); refusing to serve it"

release_flip_current "$root" "$target_rel"
printf 'rolled back to %s\n' "$name"
release_print_summary "$root"
printf 'root: %s\n' "$root"
