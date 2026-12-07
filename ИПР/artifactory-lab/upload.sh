#!/usr/bin/env bash
set -euo pipefail

: "${ARTIFACTORY_PASSWORD:?Задайте ARTIFACTORY_PASSWORD}"
version="${1:?Укажите версию архива}"
base="${ARTIFACTORY_URL:-http://localhost:8081/artifactory}"
file="myapp-$version.tar.gz"

curl -fsS -u "admin:$ARTIFACTORY_PASSWORD" -T "build/$file" \
  "$base/myapp-local/myapp/$version/$file"
