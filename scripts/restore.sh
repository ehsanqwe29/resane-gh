#!/usr/bin/env bash
# Docker Compose restore. DESTRUCTIVE: replaces the database and uploads.  Usage: scripts/restore.sh <dir>
set -euo pipefail
in="${1:?backup directory required}"
(cd "$in" && sha256sum -c SHA256SUMS)
read -r -p "This overwrites current data. Type RESTORE to continue: " answer
[ "$answer" = "RESTORE" ] || exit 1
docker compose stop app
docker compose exec -T db dropdb -U festival --force festival
docker compose exec -T db createdb -U festival festival
docker compose exec -T db pg_restore -U festival -d festival --exit-on-error < "$in/db.dump"
docker compose run --rm -T --no-deps app sh -c 'rm -rf /data/storage && tar -C /data -xzf -' < "$in/storage.tar.gz"
docker compose start app
echo "restore complete"
