# Deployment, operations and backup

## What was verified about Kloude (docs.kloude.ir)

| Capability | Documented | Used here |
|---|---|---|
| Managed Kubernetes (kubeconfig, manifest apply) | yes | all workloads |
| Private registry `<name>.registry.kloude.ir` (default quota 5 GiB) | yes | app image |
| CSI persistent disks via PVC, scheduled disk backups | yes | database, uploads |
| `Service type: LoadBalancer` (KloudLB), public IPs, firewall | yes | HTTPS entry |
| Managed PostgreSQL | **not listed** | PostgreSQL runs in the cluster |
| Preinstalled ingress controller | **not stated** | Caddy + LoadBalancer instead |

These manifests passed `kubeconform`, but **have not been applied to a Kloude cluster**, and the image has not
been built with Docker (none was available where the code was written).

## Deploy on Kloude

Prerequisites: a VPC and a cluster (portal → Clusters), a registry with a push token, a domain, Docker and kubectl.

```bash
export KUBECONFIG=./kubeconfig            # downloaded from the cluster page
kubectl get storageclass                  # a default class is required; otherwise set storageClassName

# 1. Image
printf '%s' "$TOKEN_SECRET" | docker login NAME.registry.kloude.ir --username "$TOKEN_USER" --password-stdin
docker build -t NAME.registry.kloude.ir/festival:1.0.0 .
docker push NAME.registry.kloude.ir/festival:1.0.0

# 2. Namespace and secrets
kubectl apply -f deploy/kloude/00-namespace.yaml
kubectl -n festival create secret docker-registry kloude-registry \
  --docker-server=NAME.registry.kloude.ir --docker-username="$TOKEN_USER" --docker-password="$TOKEN_SECRET"
cp .env.example production.env            # fill in; never commit
#   DATABASE_URL=postgresql://festival:<POSTGRES_PASSWORD>@postgres:5432/festival
#   keep POSTGRES_PASSWORD URL-safe (e.g. openssl rand -hex 24); remove DOMAIN; no quotes around values
kubectl -n festival create secret generic festival-env --from-env-file=production.env

# 3. Edit the image name in 20-app.yaml and the domain in 30-proxy.yaml, then
kubectl apply -f deploy/kloude/
kubectl -n festival rollout status deploy/app
kubectl -n festival get svc proxy         # point the domain's A record at EXTERNAL-IP
```

Allow inbound TCP 80 and 443 in the firewall profile. Caddy obtains the certificate once DNS resolves.

### Check after the first deploy
1. `https://DOMAIN/api/health` returns `{"ok":true,...}`.
2. Sign in with `ADMIN_MOBILE` / `ADMIN_PASSWORD`, change the password, then remove `ADMIN_PASSWORD` from the secret.
3. **Admin → audit log: the IP column must show real visitor addresses.** If it shows one internal address for
   everyone, IP-based rate limits are shared by all visitors; fix source-IP preservation before launch.
4. Request an OTP on a real phone (SMS delivery can only be proven this way).
5. Upload a large file over a normal connection.
6. Take a backup and restore it into a scratch database.

### Updating
Push a new tag, change it in `20-app.yaml`, `kubectl apply`. Migrations run on container start under an advisory
lock. The app uses `Recreate`, so expect a short outage. Roll back with `kubectl -n festival rollout undo deploy/app`
(migrations are not reversed; back up first).

## Docker Compose (single VPS)

```bash
cp .env.example .env   # fill in, including POSTGRES_PASSWORD and DOMAIN
docker compose up -d --build
```

## Behind another reverse proxy
- Forward `Host` (or `X-Forwarded-Host`) and append `X-Forwarded-For`; set `APP_URL` and `TRUST_PROXY_HOPS`.
- Allow request bodies of at least **6 MB** (upload chunks are 5 MB). nginx: `client_max_body_size 6m;`
- Never expose port 3000 directly: clients could forge `X-Forwarded-For`.

## Database migrations
Change `src/db/schema.ts`, run `npx drizzle-kit generate --name <change>`, commit `drizzle/`.
`node scripts/migrate.mjs` applies them. Do not use `drizzle-kit push` in production.

## Logs
The app writes to stdout/stderr (errors and bootstrap messages as JSON lines); Next's own lines are plain text.
`kubectl -n festival logs deploy/app -f` or `docker compose logs -f app`. Kloude docs do not describe log retention,
so ship logs elsewhere if you need history. Business events are in the append-only `audit_logs` table.

## Backup and restore

Back up **both** the database and `/data/storage`; take them close together.

### Docker Compose
`scripts/backup.sh` and `scripts/restore.sh <dir>`. Schedule with cron and copy the output off the server.

### Kloude
- Database: `40-backup.yaml` dumps nightly to its own disk (14 copies).
- Disks: enable a scheduled backup policy for the uploads and database disks (portal → Disks → Backups).
- Off-cluster copy:
```bash
kubectl -n festival exec postgres-0 -- pg_dump -U festival -Fc festival > db.dump
kubectl -n festival exec deploy/app -- tar -C /data -czf - storage > storage.tar.gz
```
- Restore (destructive):
```bash
kubectl -n festival scale deploy/app --replicas=0
kubectl -n festival exec postgres-0 -- dropdb -U festival --force festival
kubectl -n festival exec postgres-0 -- createdb -U festival festival
kubectl -n festival exec -i postgres-0 -- pg_restore -U festival -d festival --exit-on-error < db.dump
kubectl -n festival scale deploy/app --replicas=1
kubectl -n festival rollout status deploy/app
kubectl -n festival exec -i deploy/app -- tar -C /data -xzf - < storage.tar.gz
```
