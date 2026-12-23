# VPS Deployment

V1 targets a single VPS using Docker Compose.

## Services

- `api`: NestJS API and worker process.
- `web`: built React app served by nginx.
- `postgres`: primary database.
- `redis`: queues and caching.
- `minio`: private object storage.
- `ollama`: local/private AI runtime placeholder.
- `nginx`: HTTPS reverse proxy.

## Operational Checklist

- Configure HTTPS before pilot use.
- Set strong JWT, database, MinIO, and platform admin credentials.
- Enable daily Postgres backups and MinIO bucket backup.
- Verify private CV/document URLs require API authorization.
- Verify AI endpoint is reachable from API only.

## Sprint 1 Staging Target

Sprint 1 prepares a Docker VPS-ready staging path, but does not automate domain setup or HTTPS certificates yet.

1. Copy staging env templates and replace placeholders:
   ```powershell
   Copy-Item apps/api/.env.staging.example apps/api/.env.staging
   Copy-Item apps/web/.env.staging.example apps/web/.env.staging
   ```
2. For Compose-based staging, API service URLs must use service names:
   - Postgres: `postgres`
   - Redis: `redis`
   - MinIO: `minio`
   - Ollama/private AI: `ollama`
3. Build and run:
   ```powershell
   docker compose -f infra/docker-compose.yml up --build
   ```
4. Check health:
   ```powershell
   docker compose -f infra/docker-compose.yml ps
   ```

Before a real live pilot, add HTTPS, backups, log retention, and a restore rehearsal.

## Live Pilot Operations

See `docs/live-pilot-operations.md` for backup validation, restore rehearsal, monitoring checks, production logging guidance, onboarding, known V1 limitations, and release checklist.
