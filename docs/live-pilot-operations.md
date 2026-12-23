# Live Pilot Operations

## Backup Validation

Run a local/staging Postgres backup:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/backup-local.ps1
```

The script verifies the Compose Postgres service is running and writes a non-empty Postgres custom-format dump under `backups/`.

## Restore Rehearsal

1. Create a fresh staging database or disposable local database.
2. Copy the latest `backups/postgres-*.dump` file to the host.
3. Restore it into the disposable database:
   ```powershell
   Get-Content backups/postgres-YYYYMMDD-HHMMSS.dump -Encoding Byte -Raw | docker compose -f infra/docker-compose.yml exec -T postgres pg_restore -U hrms -d hrms_lite --clean --if-exists
   ```
4. Run:
   ```powershell
   npm run db:verify-seed
   npm run check
   ```
5. Log in as owner and confirm employees, jobs, candidates, leave, attendance, reports, and notifications are visible.

## Monitoring Checks

- API health: `GET /api/v1/health` returns `200`.
- Web health: login page loads.
- Docker services: `docker compose -f infra/docker-compose.yml ps`.
- Redis/BullMQ: AI review jobs leave the queue and complete or fallback visibly.
- Ollama/private AI: `/api/tags` returns the configured `AI_MODEL`.
- Storage: upload a candidate CV and download it through `/api/v1/files/:id/download`.

## Logging Guidance

- Keep API and web container logs for at least 14 days during pilot.
- Review `ACCESS_FORBIDDEN`, login failures, AI fallback errors, and candidate application errors weekly.
- Do not log raw passwords, token values, full CV text, or sensitive protected-trait AI content.

## Pilot Onboarding Checklist

- Create pilot company and owner.
- Configure language, timezone, work schedule, departments, branches, and manual timesheet setting.
- Invite HR, managers, and employees.
- Create or import employees.
- Publish one test job and submit one test candidate.
- Verify leave, attendance, reports, ATS, AI review, notifications, and private CV download.
- Record known limitations with the pilot sponsor before go-live.

## Known V1 Limitations

- No payroll, tax, social security, GPS, face attendance, or mobile app.
- WhatsApp support uses helper links, not the official WhatsApp Business API.
- AI is local/private and advisory only; it never auto-rejects or auto-hires.
- Manual timesheets do not include approval workflow yet.
- Candidate portal has no login in V1.
- Backups are script-assisted, not fully managed disaster recovery.

## Release Checklist

- `npm run check` passes.
- Full smoke test in `docs/qa-smoke-test.md` passes.
- HTTPS and production env secrets are configured.
- Backup script runs and restore rehearsal is completed.
- Private files are verified with allowed and forbidden users.
- Known limitations are accepted by pilot stakeholders.
