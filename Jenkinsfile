// Tag-triggered production deploy for ctt-web.
//
// GitHub's publish workflow sends the tag name and exact commit sha to this job; nothing here
// triggers itself or builds an unreviewed branch. The workspace only supplies the checked-out
// scripts and the helper Dockerfile. All build and publish work runs in a one-shot container that
// has the staging root and the dedicated deploy SSH directory mounted, runs as 1000:1000, and has
// no Docker socket.
//
// Both docker build and docker run use --network host: the Jenkins host NIC has MTU 1400 while
// Docker's default bridge is 1500, so containers on the bridge stall on large TLS/apt/git packets.
pipeline {
    agent any

    options {
        disableConcurrentBuilds()
    }

    parameters {
        string(name: 'TAG', defaultValue: '', description: 'Release tag vX.Y.Z pushed to the repository')
        string(name: 'COMMIT', defaultValue: '', description: '40-hex commit sha the tag points at')
    }

    environment {
        REPO_DIR = "/tmp/ctt-web-jenkins-${env.BUILD_NUMBER}"
        HELPER_IMAGE = "ctt-web-deploy:${env.BUILD_NUMBER}"
        HELPER_NAME = "ctt-web-release-${env.BUILD_NUMBER}"
    }

    stages {
        stage('Validate parameters') {
            steps {
                script {
                    if (!(params.TAG ==~ /^v[0-9]+\.[0-9]+\.[0-9]+$/)) {
                        error("TAG must match v<major>.<minor>.<patch>, got '${params.TAG}'")
                    }
                    if (!(params.COMMIT ==~ /^[0-9a-f]{40}$/)) {
                        error("COMMIT must be a 40-character lowercase hex sha, got '${params.COMMIT}'")
                    }
                }
            }
        }

        stage('Checkout tooling') {
            steps {
                dir("${REPO_DIR}") {
                    deleteDir()
                    checkout([$class: 'GitSCM',
                        branches: [[name: "refs/tags/${params.TAG}"]],
                        extensions: [[$class: 'CloneOption', depth: 0, noTags: false]],
                        userRemoteConfigs: [[url: 'https://github.com/AhogeK/ctt-web.git']]])
                    sh '''#!/bin/sh
set -eu
test "$(git rev-parse HEAD)" = "$COMMIT"
'''
                }
            }
        }

        stage('Build helper image') {
            steps {
                dir("${REPO_DIR}") {
                    sh '''#!/bin/sh
set -eu
docker build --network host --tag "$HELPER_IMAGE" --file deploy/jenkins/Dockerfile deploy/jenkins
'''
                }
            }
        }

        stage('Release and publish') {
            steps {
                dir("${REPO_DIR}") {
                    sh '''#!/bin/sh
set -eu
helper_script=$(cat <<'HELPER_SCRIPT'
set -euo pipefail
exec </dev/null
: "${TAG:?missing TAG}"
: "${COMMIT:?missing COMMIT}"

work="$(mktemp -d "${TMPDIR:-/tmp}/ctt-web-release.XXXXXX")"
cleanup() { rm -rf -- "$work"; }
trap cleanup EXIT

git clone --quiet --filter=blob:none --no-checkout https://github.com/AhogeK/ctt-web.git "$work/repo"
cd "$work/repo"
git fetch --quiet origin \
    "+refs/heads/master:refs/remotes/origin/master" \
    "+refs/tags/$TAG:refs/tags/$TAG"
tag_type="$(git cat-file -t "refs/tags/$TAG")"
test "$tag_type" = "tag" || {
    echo "tag $TAG is not annotated (object type $tag_type)" >&2
    exit 1
}
git checkout --quiet --detach "refs/tags/$TAG"
actual="$(git rev-parse HEAD)"
test "$actual" = "$COMMIT" || {
    echo "tag $TAG resolves to $actual, not $COMMIT" >&2
    exit 1
}
git merge-base --is-ancestor "$COMMIT" refs/remotes/origin/master || {
    echo "commit $COMMIT is not on origin/master" >&2
    exit 1
}
master_tip="$(git rev-parse refs/remotes/origin/master)"
test "$master_tip" = "$COMMIT" || {
    echo "commit $COMMIT is not the origin/master tip $master_tip" >&2
    exit 1
}

version="$(node -p 'require("./package.json").version')"
test "v$version" = "$TAG" || {
    echo "package.json version is $version, expected $TAG without the v prefix" >&2
    exit 1
}

node scripts/check-master-clean.mjs HEAD

release_name="$version-$(git rev-parse --short=12 HEAD)"
release_dir="/srv/ctt-web/releases/$release_name"
if [ -e "$release_dir" ]; then
    production_json=""
    if ! production_json="$(curl -fsS --max-time 20 https://ctt.ahogek.com/release.json)"; then
        echo "staging release $release_name exists and production /release.json could not be read; refusing to delete it" >&2
        exit 1
    fi
    production_release="$(printf '%s' "$production_json" | jq -r '.release // empty')"
    if [ -z "$production_release" ]; then
        echo "staging release $release_name exists and production /release.json has no release id; refusing to delete it" >&2
        exit 1
    fi
    if [ "$production_release" = "$release_name" ]; then
        echo "release $release_name is already live in production; bump the version for a new release" >&2
        exit 1
    fi
    echo "removing unpublished leftover staging release $release_name (production serves $production_release)"
    rm -rf -- "$release_dir"
    current_rel="$(readlink /srv/ctt-web/current 2>/dev/null || true)"
    if [ "$current_rel" = "releases/$release_name" ]; then
        previous_release=""
        for dir in $(ls -1dt /srv/ctt-web/releases/*/ 2>/dev/null || true); do
            base="${dir%/}"
            base="${base##*/}"
            [ "$base" = "$release_name" ] && continue
            if [ -f "/srv/ctt-web/releases/$base/index.html" ]; then
                previous_release="releases/$base"
                break
            fi
        done
        if [ -n "$previous_release" ]; then
            tmp="/srv/ctt-web/.current.$$"
            rm -f -- "$tmp"
            ln -s "$previous_release" "$tmp"
            mv -T "$tmp" /srv/ctt-web/current
            echo "restored staging current to $previous_release"
        else
            rm -f /srv/ctt-web/current
        fi
    fi
fi

RELEASE_ROOT=/srv/ctt-web scripts/release.sh --keep 5 "$TAG"

current="$(readlink /srv/ctt-web/current)"
case "$current" in
    releases/*) ;;
    *) echo "staging current is not a releases/ link: $current" >&2; exit 1 ;;
esac
name="${current#releases/}"

scripts/publish-access.sh \
    --release-root /srv/ctt-web \
    --release "$name" \
    --version "$version" \
    --commit "$COMMIT" \
    --access-host "ctt-deploy@206.237.13.41" \
    --access-root /var/www/ctt.ahogek.com \
    --base-url https://ctt.ahogek.com \
    --ssh-key /run/deploy/id_ed25519 \
    --known-hosts /run/deploy/known_hosts
HELPER_SCRIPT
)
docker run --rm --network host --name "$HELPER_NAME" \
    --user 1000:1000 \
    -e HOME=/tmp \
    -e TAG="$TAG" \
    -e COMMIT="$COMMIT" \
    -v /srv/ctt-web:/srv/ctt-web \
    -v /home/ahogek/.ssh/ctt-web-deploy:/run/deploy:ro \
    "$HELPER_IMAGE" \
    bash -c "$helper_script" </dev/null
'''
                }
            }
        }
    }

    post {
        always {
            sh '''#!/bin/sh
docker rm -f "$HELPER_NAME" >/dev/null 2>&1 || true
docker image rm -f "$HELPER_IMAGE" >/dev/null 2>&1 || true
rm -rf -- "$REPO_DIR" >/dev/null 2>&1 || true
'''
        }
        success {
            echo "Release published and verified in production; create the GitHub Release from the workflow."
        }
        failure {
            echo "Release failed; inspect the output above. A post-flip verification failure restores the previous production release automatically."
        }
    }
}
