# Database Workflow

Prisma is the source for database schema changes.

## Validate Schema

```powershell
npm run prisma:validate
npm run prisma:generate
```

## Migrate From Empty Local Database

```powershell
docker compose -f infra/docker-compose.yml up -d postgres redis minio
npm run prisma:migrate -- --name init
npm run prisma:seed
npm run db:verify-seed
```

The seed verifier checks for:

- Platform admin user.
- Owner user.
- Manager user.
- Employee user.
- Horizon Pilot Company.
- Demo published job.
- Demo candidate.

## Stale Prisma Advisory Lock Recovery

If `prisma migrate dev` times out while acquiring advisory lock `72707369`, inspect sessions:

```powershell
docker exec infra-postgres-1 psql -U hrms -d hrms_lite -c "SELECT pid, state, query FROM pg_stat_activity WHERE datname='hrms_lite';"
```

Terminate stale sessions only when no migration is actively running:

```powershell
docker exec infra-postgres-1 psql -U hrms -d hrms_lite -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname='hrms_lite' AND pid <> pg_backend_pid();"
```

Then rerun migration.

## Production/Staging Notes

- Use `prisma migrate deploy` for staging/production once migrations are committed.
- Use `prisma migrate dev` only during development.
- Back up the database before applying migrations to staging or production.
