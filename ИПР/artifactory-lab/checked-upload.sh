#!/usr/bin/env bash
set -euo pipefail

: "${ARTIFACTORY_PASSWORD:?Задайте ARTIFACTORY_PASSWORD}"
base="${ARTIFACTORY_URL:-http://localhost:8081/artifactory}"
file='myapp-1.0.1.tar.gz'
archive="build/$file"
sum="${1:-$(sha256sum "$archive" | cut -d ' ' -f 1)}"

curl -sS -u "admin:$ARTIFACTORY_PASSWORD" -T "$archive" \
  -H "X-Checksum-Sha256: $sum" \
  -w '\nHTTP %{http_code}\n' "$base/myapp-local/myapp/1.0.1-checked/$file"
