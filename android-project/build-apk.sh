#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
bash ./gradlew :app:assembleRelease :app:bundleRelease
