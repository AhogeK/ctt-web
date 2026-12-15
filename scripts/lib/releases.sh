#!/usr/bin/env bash
# Shared helpers for scripts/release.sh and scripts/rollback.sh. Sourced, never executed directly.
#
# Layout owned by these scripts:
#
#   <root>/releases/<version>-<short-sha>/   immutable build artifacts
#   <root>/current -> releases/<version>-<short-sha>
#
# A release directory is created once and never rewritten. `current` is the only mutable state, so
# a rollback is a symlink flip and never a rebuild.

: "${program:=release}"

die() {
  printf '%s: %s\n' "$program" "$*" >&2
  exit 1
}

# Absolute path of the checkout that owns scripts/. Resolved from the calling script's location, so
# the scripts keep working from a worktree or a symlinked checkout.
release_repo_root() {
  local script_dir
  script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[1]}")" && pwd)
  (cd -- "$script_dir/.." && pwd)
}

# Directory names under <root>/releases, newest first.
#
# `ls -td` sorts by mtime. A release directory is published by one rename of a fully built staging
# directory, so its mtime is the moment it became servable; nothing touches it afterwards. The
# glob matches only real directories, which excludes hidden `.staging.*` leftovers.
release_ordered_dirs() {
  local releases=$1 dir
  while IFS= read -r dir; do
    [[ -n "$dir" ]] || continue
    printf '%s\n' "${dir%/}"
  done < <(ls -1dt -- "$releases"/*/ 2>/dev/null || true)
}

# Rename $src onto $dest with rename(2), replacing an existing symlink and refusing an existing
# non-empty directory. Plain `mv` follows a symlink-to-directory destination, which would nest a
# second staging directory inside the first release; that is why every publish uses -T.
release_rename_atomic() {
  local src=$1 dest=$2 what=$3 mv_output
  if ! mv_output=$(mv -T -- "$src" "$dest" 2>&1); then
    # BSD mv has no -T. rename(2) through node has the same replace semantics; node is already a
    # build prerequisite.
    if ! node -e 'require("node:fs").renameSync(process.argv[1], process.argv[2])' "$src" "$dest"; then
      rm -f -- "$src" 2>/dev/null || true
      die "could not publish $what atomically (mv: $mv_output)"
    fi
  fi
}

# Replace <root>/current atomically with a symlink to $target (a path relative to <root>).
release_flip_current() {
  local root=$1 target=$2 current tmp
  current="$root/current"
  if [[ -e "$current" ]] && [[ ! -L "$current" ]]; then
    die "$current exists and is not a symlink; refusing to replace it"
  fi

  tmp="$root/.current.$$"
  rm -f -- "$tmp"
  ln -s -- "$target" "$tmp"

  # `ln -sfn` would unlink the old link and then create the new one, leaving a window where
  # `current` does not resolve at all. One rename(2) keeps every reader on the old or new release.
  # GNU coreutils provides -T on the Linux host.
  release_rename_atomic "$tmp" "$current" "the current symlink"
}

# Keep the newest $keep_total releases. The release `current` points at is never removed, even if a
# stale mtime would place it outside the window: deleting the served directory would turn a routine
# cleanup into an outage.
release_prune() {
  local root=$1 keep_total=$2 served dir count=0
  served=$(readlink -- "$root/current" 2>/dev/null || true)
  while IFS= read -r dir; do
    count=$((count + 1))
    [[ "$count" -le "$keep_total" ]] && continue
    if [[ -n "$served" ]] && [[ "$dir" = "$root/$served" ]]; then
      continue
    fi
    rm -rf -- "$dir"
  done < <(release_ordered_dirs "$root/releases")
}

# Print what `current` serves: version, short sha, the symlink value, and the entry fingerprint.
release_print_summary() {
  local root=$1 rel dir name version sha entry
  if ! rel=$(readlink -- "$root/current"); then
    die "$root/current is not a symlink"
  fi
  [[ -n "$rel" ]] || die "$root/current is an empty symlink"
  dir="$root/$rel"
  [[ -d "$dir" ]] || die "current points at a missing release: $rel"
  [[ -f "$dir/index.html" ]] || die "release $rel is incomplete (no index.html)"
  name=${dir##*/}
  version=${name%-*}
  sha=${name##*-}
  entry=$(sed -n 's/.*<script type="module"[^>]*src="\([^"]*\)".*/\1/p' "$dir/index.html" | head -n 1)

  printf 'version: %s\n' "$version"
  printf 'sha: %s\n' "$sha"
  printf 'readlink current: %s\n' "$rel"
  if [[ -n "$entry" ]]; then
    printf 'entry: %s\n' "$entry"
  fi
}
