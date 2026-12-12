#!/bin/sh
set -eu
cd "$(dirname "$0")"
rev=fabf3af46b18d203a2eed724e699b5bf9b3447e1
if [ ! -e diepcustom ]; then
  git clone https://github.com/abcxff/diepcustom.git diepcustom
  git -C diepcustom checkout --detach "$rev"
fi
if [ "$(git -C diepcustom rev-parse HEAD)" != "$rev" ]; then
  echo "Existing diepcustom checkout differs from $rev. Leaving it untouched." >&2
  exit 1
fi
GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=url.https://github.com/.insteadOf \
GIT_CONFIG_VALUE_0=ssh://git@github.com/ npm ci --prefix diepcustom --include=dev
npm test
