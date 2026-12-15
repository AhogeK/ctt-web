#!/usr/bin/env bash
# Build one commit from a clean checkout and make it the release served by <root>/current.
#
#   scripts/release.sh [--repo DIR] [--root DIR] [--keep N] <commit-ish>
#
# The script refuses dirty trees and a HEAD that is not the requested commit, runs the gates that
# matter for a shipped artifact, builds into a temporary directory, then publishes the finished
# directory and flips `current` with one rename. A half-finished build never has a servable path.
set -euo pipefail

program=release
# shellcheck source=scripts/lib/releases.sh
source "$(dirname -- "${BASH_SOURCE[0]}")/lib/releases.sh"

repo=$(release_repo_root)
root_arg=${RELEASE_ROOT:-}
keep=3
ref=

usage() {
  cat <<'EOF'
Usage: scripts/release.sh [--repo DIR] [--root DIR] [--keep N] <commit-ish>

  --repo DIR   clean checkout to build (default: the checkout containing this script)
  --root DIR   deployment root holding releases/ and current (default: $RELEASE_ROOT, then --repo)
  --keep N     keep the N newest releases, never deleting the one current points at (default: 3)

The working tree must be clean and HEAD must resolve to <commit-ish>. Gates run: pnpm install
--frozen-lockfile, pnpm build, and the initial-JavaScript budget from pnpm check:bundle.
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --repo)
      [[ $# -ge 2 ]] || die "--repo needs a value"
      repo=$2
      shift 2
      ;;
    --root)
      [[ $# -ge 2 ]] || die "--root needs a value"
      root_arg=$2
      shift 2
      ;;
    --keep)
      [[ $# -ge 2 ]] || die "--keep needs a value"
      keep=$2
      shift 2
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
      [[ -z "$ref" ]] || die "expected exactly one commit-ish, got '$ref' and '$1'"
      ref=$1
      shift
      ;;
  esac
done

[[ -n "$ref" ]] || {
  usage >&2
  die "a commit-ish is required"
}
case "$keep" in
  '' | *[!0-9]*) die "--keep must be a positive integer, got '$keep'" ;;
esac
[[ "$keep" -ge 1 ]] || die "--keep must be at least 1"

command -v git >/dev/null 2>&1 || die "git is required"
command -v node >/dev/null 2>&1 || die "node is required"
command -v pnpm >/dev/null 2>&1 || die "pnpm is required"

[[ -d "$repo" ]] || die "checkout does not exist: $repo"
# Make the checkout absolute before any cd: `$repo/dist` must still resolve after the script's own
# `cd "$repo"`, and the default deployment root must not become `<checkout>/<checkout>`.
repo=$(cd -- "$repo" && pwd)
git -C "$repo" rev-parse --git-dir >/dev/null 2>&1 || die "$repo is not a git checkout"

if [[ -n "$(git -C "$repo" status --porcelain)" ]]; then
  git -C "$repo" status --short >&2
  die "working tree at $repo is dirty; a release must be built from a clean checkout"
fi

requested=$(git -C "$repo" rev-parse --verify --quiet "$ref^{commit}") ||
  die "requested ref '$ref' is not a commit in $repo"
head=$(git -C "$repo" rev-parse HEAD)
[[ "$head" = "$requested" ]] ||
  die "HEAD ($head) is not the requested ref '$ref' ($requested)"

# Resolve the deployment root from the invocation directory before any cd, so a relative --root is
# not reinterpreted as relative to the checkout.
root=${root_arg:-$repo}
case "$root" in
  /*) ;;
  *) root="$PWD/$root" ;;
esac
mkdir -p -- "$root/releases"
root=$(cd -- "$root" && pwd)
releases="$root/releases"

# One release at a time. Overlapping runs would share the checkout's dist/ and could publish one
# build's index.html with another build's assets. mkdir is an atomic test-and-create.
lock_dir="$root/.release.lock"
if ! mkdir "$lock_dir" 2>/dev/null; then
  die "another release is in progress at $root (lock: $lock_dir)"
fi
staging=
cleanup() {
  if [[ -n "${staging:-}" ]]; then
    rm -rf -- "$staging"
  fi
  if [[ -n "${lock_dir:-}" ]]; then
    rmdir "$lock_dir" 2>/dev/null || true
  fi
}
trap cleanup EXIT

printf '==> gates for %s\n' "$head"
run_gate() {
  local label=$1
  shift
  printf '==> %s\n' "$label"
  if ! "$@"; then
    die "gate failed: $label"
  fi
}
cd -- "$repo"
run_gate "pnpm install --frozen-lockfile" pnpm install --frozen-lockfile
run_gate "pnpm build" pnpm build
# `build` runs type-check + build-only. The budget is a separate entry point here, so run it
# explicitly: a release must never publish a bundle over budget, whether or not build chains it.
run_gate "pnpm check:bundle" pnpm check:bundle
[[ -f "$repo/dist/index.html" ]] || die "pnpm build produced no dist/index.html"

version=$(node -e 'console.log(JSON.parse(require("node:fs").readFileSync("package.json", "utf8")).version)')
[[ -n "$version" ]] || die "cannot read version from $repo/package.json"
full_sha=$(git -C "$repo" rev-parse HEAD)
short_sha=$(git -C "$repo" rev-parse --short=12 HEAD)
name="$version-$short_sha"

release_dir="$releases/$name"
[[ ! -e "$release_dir" ]] ||
  die "release $name already exists at $release_dir; release directories are immutable"

# Stage inside releases/ so the final move is a rename on the same filesystem, and wait to move
# until every file (including release.json) is written.
staging=$(mktemp -d -- "$releases/.staging.XXXXXX")

cp -R -- "$repo/dist/." "$staging/"
[[ -f "$staging/index.html" ]] || die "copied artifact has no index.html"
chmod -R a+rX "$staging"

# shellcheck disable=SC2016 # the single-quoted argument is JavaScript, not shell
node -e '
const fs = require("node:fs")
const crypto = require("node:crypto")
const [version, shortSha, sha, ref, indexPath, outPath] = process.argv.slice(1)
const html = fs.readFileSync(indexPath, "utf8")
const entry = /<script type="module"[^>]*src="([^"]+)"/.exec(html)?.[1]
if (!entry) {
  console.error("no module entry in " + indexPath)
  process.exit(1)
}
const record = {
  version,
  commit: sha,
  shortCommit: shortSha,
  ref,
  release: `${version}-${shortSha}`,
  createdAt: new Date().toISOString(),
  entry,
  indexSha256: crypto.createHash("sha256").update(html).digest("hex"),
}
fs.writeFileSync(outPath, JSON.stringify(record, null, 2) + "\n")
process.stdout.write(entry)
' "$version" "$short_sha" "$full_sha" "$ref" "$staging/index.html" "$staging/release.json" >/dev/null ||
  die "cannot write release metadata"

release_rename_atomic "$staging" "$release_dir" "release $name"
staging=

release_flip_current "$root" "releases/$name"

release_prune "$root" "$keep"

printf '\nreleased %s\n' "$name"
release_print_summary "$root"
printf 'root: %s\n' "$root"
