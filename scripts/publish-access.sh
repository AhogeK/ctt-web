#!/usr/bin/env bash
# Transport one staged release to the access host, flip the production symlink, verify it, and
# roll back automatically when verification fails.
#
#   scripts/publish-access.sh --version <x.y.z> --commit <40-hex> \
#     --ssh-key <key> --known-hosts <known_hosts> \
#     [--release-root /srv/ctt-web] [--release NAME] [--access-host ctt-deploy@206.237.13.41] \
#     [--access-root /var/www/ctt.ahogek.com] [--base-url https://ctt.ahogek.com]
#
# The release name comes from the staging root's `current` symlink. The command fails before the
# transport when the staged artifact does not match the expected version/commit, and removes a
# partially transported directory when the stream breaks. A failure after the flip atomically
# restores the previous production symlink and verifies its /release.json before exiting non-zero.
set -euo pipefail

program=publish-access
script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=scripts/lib/releases.sh
source "$script_dir/lib/releases.sh"

release_root=${RELEASE_ROOT:-/srv/ctt-web}
release_name=${RELEASE_NAME:-}
expected_version=${EXPECTED_VERSION:-}
expected_commit=${EXPECTED_COMMIT:-}
access_host=${ACCESS_HOST:-ctt-deploy@206.237.13.41}
access_root=${ACCESS_ROOT:-/var/www/ctt.ahogek.com}
base_url=${BASE_URL:-https://ctt.ahogek.com}
ssh_key=${SSH_KEY:-}
known_hosts=${KNOWN_HOSTS:-}

usage() {
  cat <<'EOF'
Usage: scripts/publish-access.sh [options]

Options:
  --release-root DIR     local staging root (env RELEASE_ROOT, default /srv/ctt-web)
  --release NAME         release directory name; must match staging current (env RELEASE_NAME)
  --version X.Y.Z        expected release version (env EXPECTED_VERSION)
  --commit SHA           expected 40-hex commit (env EXPECTED_COMMIT)
  --access-host TARGET   access host SSH target (env ACCESS_HOST, default ctt-deploy@206.237.13.41)
  --access-root DIR      access host serving root (env ACCESS_ROOT, default /var/www/ctt.ahogek.com)
  --base-url URL         production base URL (env BASE_URL, default https://ctt.ahogek.com)
  --ssh-key FILE         private key for the access host (env SSH_KEY)
  --known-hosts FILE     known_hosts file for the access host (env KNOWN_HOSTS)
  --help                 show this message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --release-root) release_root=${2:?--release-root needs a value}; shift 2 ;;
    --release) release_name=${2:?--release needs a value}; shift 2 ;;
    --version) expected_version=${2:?--version needs a value}; shift 2 ;;
    --commit) expected_commit=${2:?--commit needs a value}; shift 2 ;;
    --access-host) access_host=${2:?--access-host needs a value}; shift 2 ;;
    --access-root) access_root=${2:?--access-root needs a value}; shift 2 ;;
    --base-url) base_url=${2:?--base-url needs a value}; shift 2 ;;
    --ssh-key) ssh_key=${2:?--ssh-key needs a value}; shift 2 ;;
    --known-hosts) known_hosts=${2:?--known-hosts needs a value}; shift 2 ;;
    --help | -h) usage; exit 0 ;;
    *) die "unknown option: $1" ;;
  esac
done

# Resolve the staging symlink first: release.sh already flipped it to this candidate, so any
# validation failure from here on puts it back on the newest other release.
[[ -d "$release_root" ]] || die "staging root does not exist: $release_root"
release_root=$(cd -- "$release_root" && pwd)
releases="$release_root/releases"
[[ -d "$releases" ]] || die "staging releases directory does not exist: $releases"

current_rel=$(readlink -- "$release_root/current" 2>/dev/null || true)
[[ -n "$current_rel" ]] || die "$release_root/current is not a symlink"
name=${current_rel#releases/}
[[ "$current_rel" = "releases/$name" ]] ||
  die "staging current must point inside releases/, got '$current_rel'"
[[ "$name" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]] ||
  die "release name must be a plain directory name, got '$name'"

# The newest other release is where staging current pointed before release.sh flipped it.
previous_staging=
while IFS= read -r dir; do
  [[ -n "$dir" ]] || continue
  candidate=${dir##*/}
  if [[ "$candidate" != "$name" ]]; then
    previous_staging="releases/$candidate"
    break
  fi
done < <(release_ordered_dirs "$releases")

restoring_staging=0
restore_staging() {
  [[ "$restoring_staging" -eq 0 ]] || return 0
  restoring_staging=1
  if [[ -n "$previous_staging" && -d "$release_root/$previous_staging" ]] &&
    [[ "$(readlink -- "$release_root/current" 2>/dev/null || true)" != "$previous_staging" ]]; then
    if release_flip_current "$release_root" "$previous_staging"; then
      printf '%s: restored staging current to %s\n' "$program" "$previous_staging" >&2
    fi
  fi
  restoring_staging=0
}

flip_attempted=0
on_exit() {
  local status=$?
  if [[ "$status" -ne 0 && "$flip_attempted" -eq 0 ]]; then
    restore_staging
  fi
  exit "$status"
}
trap on_exit EXIT

[[ -n "$expected_version" ]] || die "--version is required"
[[ "$expected_version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] ||
  die "expected version must look like X.Y.Z, got '$expected_version'"
[[ "$expected_commit" =~ ^[0-9a-f]{40}$ ]] ||
  die "expected commit must be a 40-character lowercase hex sha, got '$expected_commit'"
[[ -n "$ssh_key" ]] || die "--ssh-key is required"
[[ -r "$ssh_key" ]] || die "ssh key is not readable: $ssh_key"
[[ -n "$known_hosts" ]] || die "--known-hosts is required"
[[ -r "$known_hosts" ]] || die "known_hosts file is not readable: $known_hosts"
command -v node >/dev/null 2>&1 || die "node is required"
command -v curl >/dev/null 2>&1 || die "curl is required"
command -v ssh >/dev/null 2>&1 || die "ssh is required"
command -v tar >/dev/null 2>&1 || die "tar is required"

if [[ -n "$release_name" && "$release_name" != "$name" ]]; then
  die "staging current names '$name', not requested release '$release_name'"
fi

local_dir="$releases/$name"
[[ -f "$local_dir/index.html" ]] || die "staged release is incomplete (no index.html): $local_dir"
[[ -f "$local_dir/release.json" ]] || die "staged release has no release.json: $local_dir"

meta=$(node -e '
const fs = require("node:fs")
const record = JSON.parse(fs.readFileSync(process.argv[1], "utf8"))
process.stdout.write([record.version, record.commit, record.release, record.entry, record.indexSha256].join("\t"))
' "$local_dir/release.json") || die "cannot read $local_dir/release.json"
IFS=$'\t' read -r version commit release_id entry index_sha <<<"$meta"

[[ "$version" = "$expected_version" ]] ||
  die "staged version '$version' does not match expected '$expected_version'"
[[ "$commit" = "$expected_commit" ]] ||
  die "staged commit '$commit' does not match expected '$expected_commit'"
[[ "$release_id" = "$name" ]] ||
  die "release.json names '$release_id' but the directory is '$name'"
[[ -n "$entry" ]] || die "release.json has no entry"
[[ "$index_sha" =~ ^[0-9a-f]{64}$ ]] || die "release.json has an invalid indexSha256"

sha256_file() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum -- "$1" | awk '{print $1}'
  else
    shasum -a 256 "$1" | awk '{print $1}'
  fi
}

local_index_sha=$(sha256_file "$local_dir/index.html")
[[ "$local_index_sha" = "$index_sha" ]] ||
  die "staged index.html sha256 ($local_index_sha) does not match release.json ($index_sha)"

local_count=$(find "$local_dir" -type f | wc -l | tr -d '[:space:]')

remote_root=$access_root
remote_releases="$remote_root/releases"
remote_release="$remote_releases/$name"

sh_quote() {
  printf "'%s'" "$(printf '%s' "$1" | sed "s/'/'\\\\''/g")"
}

ssh_run() {
  ssh -i "$ssh_key" \
    -o IdentitiesOnly=yes \
    -o UserKnownHostsFile="$known_hosts" \
    -o StrictHostKeyChecking=yes \
    -o BatchMode=yes \
    -o ConnectTimeout=15 \
    "$access_host" "$1"
}

flip_remote() {
  local target=$1 root_q target_q
  root_q=$(sh_quote "$remote_root")
  target_q=$(sh_quote "releases/$target")
  ssh_run "set -eu
root=$root_q
target=$target_q
test -f \"\$root/\$target/index.html\"
tmp=\"\$root/.current.\$\$\"
rm -f \"\$tmp\"
ln -s \"\$target\" \"\$tmp\"
mv -T \"\$tmp\" \"\$root/current\""
}

fail_pre_flip() {
  printf '%s: %s\n' "$program" "$*" >&2
  restore_staging
  exit 1
}

cleanup_remote_pre_flip() {
  ssh_run "rm -rf -- $(sh_quote "$remote_release")" >/dev/null 2>&1 || true
}

fail_transport() {
  printf '%s: %s\n' "$program" "$*" >&2
  cleanup_remote_pre_flip
  restore_staging
  exit 1
}

# Failures found by the external verification after the flip must leave the previous production
# release serving again and verified; the newly transported directory stays inert on disk.
verify_external_release() {
  local expect_release=$1 label=$2
  local tmp code meta_remote r_version r_commit r_release r_entry r_index
  tmp=$(mktemp -d "${TMPDIR:-/tmp}/ctt-web-verify.XXXXXX")

  code=$(curl -sS --max-time 20 -o "$tmp/release.json" -w '%{http_code}' "$base_url/release.json" 2>/dev/null) ||
    { printf '%s: %s: cannot fetch %s/release.json\n' "$program" "$label" "$base_url" >&2; rm -rf -- "$tmp"; return 1; }
  [[ "$code" = 200 ]] ||
    { printf '%s: %s: /release.json returned HTTP %s\n' "$program" "$label" "$code" >&2; rm -rf -- "$tmp"; return 1; }

  meta_remote=$(node -e '
const fs = require("node:fs")
const record = JSON.parse(fs.readFileSync(process.argv[1], "utf8"))
process.stdout.write([record.version, record.commit, record.release, record.entry, record.indexSha256].join("\t"))
' "$tmp/release.json" 2>/dev/null) ||
    { printf '%s: %s: /release.json is not valid JSON\n' "$program" "$label" >&2; rm -rf -- "$tmp"; return 1; }
  IFS=$'\t' read -r r_version r_commit r_release r_entry r_index <<<"$meta_remote"

  if [[ "$r_release" != "$expect_release" ]]; then
    printf '%s: %s: /release.json names %s, expected %s\n' "$program" "$label" "$r_release" "$expect_release" >&2
    rm -rf -- "$tmp"
    return 1
  fi
  if [[ "$r_version" != "$expected_version" || "$r_commit" != "$expected_commit" ]]; then
    printf '%s: %s: /release.json version/commit %s %s do not match expected %s %s\n' \
      "$program" "$label" "$r_version" "$r_commit" "$expected_version" "$expected_commit" >&2
    rm -rf -- "$tmp"
    return 1
  fi
  if [[ "$r_index" != "$index_sha" ]]; then
    printf '%s: %s: /release.json indexSha256 does not match the staged artifact\n' "$program" "$label" >&2
    rm -rf -- "$tmp"
    return 1
  fi
  if [[ -z "$r_entry" || "$r_entry" != /* ]]; then
    printf '%s: %s: /release.json has an invalid entry %s\n' "$program" "$label" "$r_entry" >&2
    rm -rf -- "$tmp"
    return 1
  fi

  code=$(curl -sS --max-time 20 -o /dev/null -w '%{http_code}' "$base_url$r_entry" 2>/dev/null) ||
    { printf '%s: %s: cannot fetch entry %s\n' "$program" "$label" "$r_entry" >&2; rm -rf -- "$tmp"; return 1; }
  [[ "$code" = 200 ]] ||
    { printf '%s: %s: entry %s returned HTTP %s\n' "$program" "$label" "$r_entry" "$code" >&2; rm -rf -- "$tmp"; return 1; }

  code=$(curl -sS --max-time 20 -D "$tmp/headers" -o "$tmp/index.html" -w '%{http_code}' "$base_url/" 2>/dev/null) ||
    { printf '%s: %s: cannot fetch /\n' "$program" "$label" >&2; rm -rf -- "$tmp"; return 1; }
  [[ "$code" = 200 ]] ||
    { printf '%s: %s: / returned HTTP %s\n' "$program" "$label" "$code" >&2; rm -rf -- "$tmp"; return 1; }

  tr 'A-Z' 'a-z' < "$tmp/headers" > "$tmp/headers.lower"
  local header
  for header in \
    content-security-policy \
    x-frame-options \
    x-content-type-options \
    referrer-policy \
    strict-transport-security \
    permissions-policy; do
    if ! grep -Eq "^${header}:[[:space:]]*[^[:space:]]" "$tmp/headers.lower"; then
      printf '%s: %s: response for / is missing security header %s\n' "$program" "$label" "$header" >&2
      rm -rf -- "$tmp"
      return 1
    fi
  done

  if ! grep -Fq "$r_entry" "$tmp/index.html"; then
    printf '%s: %s: / does not reference the release entry %s\n' "$program" "$label" "$r_entry" >&2
    rm -rf -- "$tmp"
    return 1
  fi
  local root_sha
  root_sha=$(sha256_file "$tmp/index.html")
  if [[ "$root_sha" != "$index_sha" ]]; then
    printf '%s: %s: / body sha256 (%s) does not match release.json (%s)\n' \
      "$program" "$label" "$root_sha" "$index_sha" >&2
    rm -rf -- "$tmp"
    return 1
  fi

  rm -rf -- "$tmp"
  return 0
}

verify_previous_release() {
  local prev_release=$1 tmp code r_release
  tmp=$(mktemp -d "${TMPDIR:-/tmp}/ctt-web-prev-verify.XXXXXX")
  code=$(curl -sS --max-time 20 -o "$tmp/release.json" -w '%{http_code}' "$base_url/release.json" 2>/dev/null) ||
    { printf '%s: cannot fetch previous /release.json\n' "$program" >&2; rm -rf -- "$tmp"; return 1; }
  [[ "$code" = 200 ]] ||
    { printf '%s: previous /release.json returned HTTP %s\n' "$program" "$code" >&2; rm -rf -- "$tmp"; return 1; }
  r_release=$(node -e '
const fs = require("node:fs")
try {
  process.stdout.write(String(JSON.parse(fs.readFileSync(process.argv[1], "utf8")).release ?? ""))
} catch {
  process.exit(1)
}
' "$tmp/release.json" 2>/dev/null) ||
    { printf '%s: previous /release.json is not valid JSON\n' "$program" >&2; rm -rf -- "$tmp"; return 1; }
  rm -rf -- "$tmp"
  if [[ "$r_release" != "$prev_release" ]]; then
    printf '%s: previous /release.json names %s, expected %s\n' "$program" "$r_release" "$prev_release" >&2
    return 1
  fi
  return 0
}

# Pre-flight: the access releases root must exist and the target directory must be absent.
precheck=$(ssh_run "set -eu
test -d $(sh_quote "$remote_releases")
if [ -e $(sh_quote "$remote_release") ]; then echo exists; else echo absent; fi") ||
  fail_pre_flip "cannot reach $access_host or its releases root is missing"
[[ "$precheck" = absent ]] ||
  fail_pre_flip "remote release $name already exists at $access_host:$remote_release"

previous_access=$(ssh_run "readlink $(sh_quote "$remote_root/current") 2>/dev/null || true") ||
  fail_pre_flip "cannot read $access_host:$remote_root/current"

# Transport the immutable directory; a broken stream leaves a partial directory behind, so remove
# it and restore staging before failing.
if ! { tar -C "$releases" -cf - "$name" | ssh_run "tar -C $(sh_quote "$remote_releases") -xf -"; }; then
  fail_transport "transport of $name to $access_host failed"
fi

if ! remote_count_raw=$(ssh_run "find $(sh_quote "$remote_release") -type f | wc -l"); then
  fail_transport "cannot count files in $access_host:$remote_release"
fi
remote_count=$(printf '%s' "$remote_count_raw" | tr -d '[:space:]')
[[ "$remote_count" = "$local_count" ]] ||
  fail_transport "file count mismatch: staging $local_count, access host $remote_count"

if ! remote_hash_out=$(ssh_run "sha256sum $(sh_quote "$remote_release/index.html")"); then
  fail_transport "cannot hash $access_host:$remote_release/index.html"
fi
remote_hash=$(printf '%s' "$remote_hash_out" | awk '{print $1}')
[[ "$remote_hash" = "$index_sha" ]] ||
  fail_transport "index.html sha256 mismatch: access host $remote_hash, release.json $index_sha"

flip_attempted=1
if ! flip_remote "$name"; then
  # A dropped SSH connection makes the flip result ambiguous. Re-read `current` before any cleanup
  # so a directory that is already being served can never be deleted.
  if remote_after=$(ssh_run "readlink $(sh_quote "$remote_root/current") 2>/dev/null || true"); then
    if [[ "$remote_after" = "releases/$name" ]]; then
      printf '%s: flip reported non-zero but %s:%s/current now points at releases/%s; continuing verification\n' \
        "$program" "$access_host" "$remote_root" "$name" >&2
    else
      fail_transport "could not flip $access_host:$remote_root/current"
    fi
  else
    printf '%s: could not flip %s and cannot re-read %s:%s/current; leaving the remote release in place\n' \
      "$program" "$access_host" "$remote_root" >&2
    restore_staging
    exit 1
  fi
fi

if ! verify_external_release "$name" "release $name"; then
  printf '%s: production verification failed after flip; rolling back to %s\n' \
    "$program" "${previous_access:-<no previous release>}" >&2
  if [[ -z "$previous_access" || "$previous_access" != releases/* ]]; then
    printf '%s: no usable previous production release recorded; cannot roll back\n' "$program" >&2
    exit 1
  fi
  prev_name=${previous_access#releases/}
  if [[ ! "$prev_name" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]]; then
    printf '%s: previous production release name is unsafe: %s\n' "$program" "$previous_access" >&2
    exit 1
  fi
  if ! flip_remote "$prev_name"; then
    printf '%s: rollback flip to %s failed\n' "$program" "$previous_access" >&2
    exit 1
  fi
  if ! verify_previous_release "$prev_name"; then
    printf '%s: rollback to %s failed verification\n' "$program" "$prev_name" >&2
    exit 1
  fi
  printf '%s: rolled back production current to %s\n' "$program" "$previous_access" >&2
  exit 1
fi

printf 'published %s to %s\n' "$name" "$access_host"
printf 'version: %s\n' "$version"
printf 'commit: %s\n' "$commit"
printf 'entry: %s\n' "$entry"
printf 'current: releases/%s\n' "$name"
