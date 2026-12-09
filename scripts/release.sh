#!/usr/bin/env bash
# release.sh: build a signed Centa APK and publish it as a GitHub release.
#
#   scripts/release.sh 4.6              build, tag v4.6, push, publish the release
#   scripts/release.sh 4.6 --build-only build and sign only (nothing pushed)
#
# Obtainium watches the GitHub releases of this repo and installs the APK attached
# to the newest one. Two things keep updates installing over the old app without
# losing data: every APK is signed with the same keystore (keystore.properties, never
# committed), and versionCode always goes up (derived here from the version number).
#
# Release notes: if release-notes/v<version>.md exists it is used as written;
# otherwise the notes are the commit subjects since the previous tag.
set -euo pipefail

VERSION="${1:-}"
MODE="${2:-}"
if [[ ! "$VERSION" =~ ^([0-9]+)\.([0-9]+)(\.([0-9]+))?$ ]]; then
  echo "usage: scripts/release.sh <major.minor[.patch]> [--build-only]" >&2
  exit 1
fi
MAJOR="${BASH_REMATCH[1]}"; MINOR="${BASH_REMATCH[2]}"; PATCH="${BASH_REMATCH[4]:-0}"
CODE=$(( MAJOR * 10000 + MINOR * 100 + PATCH ))   # 4.5 -> 40500, 4.5.1 -> 40501
TAG="v$VERSION"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

[[ -f keystore.properties ]] || { echo "keystore.properties is missing: releases must be signed with the Centa key" >&2; exit 1; }
if [[ "$MODE" != "--build-only" ]]; then
  [[ -z "$(git status --porcelain)" ]] || { echo "commit or stash your changes first" >&2; exit 1; }
  git rev-parse -q --verify "refs/tags/$TAG" >/dev/null && { echo "$TAG already exists" >&2; exit 1; }
fi

OLD_CODE=$(sed -n 's/^ *versionCode \([0-9]*\).*/\1/p' android/app/build.gradle)
if (( CODE <= OLD_CODE )) && [[ "$MODE" != "--build-only" ]]; then
  echo "versionCode $CODE is not above the current $OLD_CODE: pick a higher version" >&2; exit 1
fi

echo "==> Version $VERSION (versionCode $CODE)"
sed -i "s/^\( *versionCode \)[0-9]*/\1$CODE/; s/^\( *versionName \)\"[^\"]*\"/\1\"$VERSION\"/" android/app/build.gradle
sed -i "s/ · v[0-9][0-9.]*</ · v$VERSION</g" www/index.html
sed -i "s/^\(  \"version\": \)\"[^\"]*\"/\1\"$MAJOR.$MINOR.$PATCH\"/" package.json

echo "==> Building"
export JAVA_HOME="${JAVA_HOME:-C:/Program Files/Android/Android Studio/jbr}"
npx cap sync android
(cd android && ./gradlew -q assembleRelease)

mkdir -p dist
APK="dist/Centa-$TAG.apk"
cp android/app/build/outputs/apk/release/app-release.apk "$APK"
echo "==> Built $APK"

if [[ "$MODE" == "--build-only" ]]; then
  echo "Build only: version files were changed but nothing was committed or pushed."
  exit 0
fi

git add -u android/app/build.gradle
git add www/index.html package.json
git commit -q -m "Release $TAG"
git tag -a "$TAG" -m "Centa $VERSION"
git push origin HEAD:main "$TAG"

NOTES="release-notes/$TAG.md"
if [[ ! -f "$NOTES" ]]; then
  PREV=$(git describe --tags --abbrev=0 "$TAG^" 2>/dev/null || true)
  NOTES="$(mktemp)"
  { echo "## Changes"; echo; git log --no-merges --format='- %s' ${PREV:+$PREV..}"$TAG^"; } > "$NOTES"
fi
gh release create "$TAG" "$APK" --title "Centa $VERSION" --notes-file "$NOTES"
echo "==> Published $TAG. Obtainium will offer the update."
