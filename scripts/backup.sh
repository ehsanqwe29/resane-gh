#!/usr/bin/env bash
# Docker Compose backup: database dump + uploaded files.  Usage: scripts/backup.sh [dir]
set -euo pipefail
out="${1:-backups/$(date +%F_%H%M)}"
mkdir -p "$out"
docker compose exec -T db pg_dump -U festival -Fc festival > "$out/db.dump"
docker compose exec -T app tar -C /data -czf - storage > "$out/storage.tar.gz"
(cd "$out" && sha256sum db.dump storage.tar.gz > SHA256SUMS)
echo "backup written to $out"
