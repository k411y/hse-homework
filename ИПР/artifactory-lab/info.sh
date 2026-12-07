#!/usr/bin/env bash
set -euo pipefail

: "${ARTIFACTORY_PASSWORD:?Задайте ARTIFACTORY_PASSWORD}"
base="${ARTIFACTORY_URL:-http://localhost:8081/artifactory}"
item='myapp-local/myapp/1.0.0/myapp-1.0.0.tar.gz'

curl -fsS -u "admin:$ARTIFACTORY_PASSWORD" "$base/api/storage/$item" \
  | grep '"sha256"' | cut -d '"' -f 4 | sort -u
