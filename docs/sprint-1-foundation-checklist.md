# Sprint 1 Foundation Checklist

Sprint 1 turns the scaffold into a reliable base for later product work. It is complete when the repo can be cloned, checked, migrated, seeded, run, and staged using documented commands.

## Repo And Scripts

- [ ] Root scripts include `typecheck`, `check`, `prisma:validate`, and `db:*` commands.
- [ ] Windows setup docs mention `npm.cmd` when PowerShell blocks `npm.ps1`.
- [ ] Shared, API, and web packages all participate in typechecking.
- [ ] API tests run from the root command.
- [ ] Production build runs from the root command.

Acceptance:

- [ ] `npm run check` completes successfully on a configured developer machine.

## CI

- [ ] GitHub Actions workflow exists at `.github/workflows/ci.yml`.
- [ ] CI installs with `npm ci`.
- [ ] CI validates Prisma schema.
- [ ] CI generates Prisma Client.
- [ ] CI typechecks all packages.
- [ ] CI runs API tests.
- [ ] CI builds shared, API, and web apps.

Acceptance:

- [ ] CI fails if TypeScript, tests, Prisma validation, or production build breaks.

## Environment Strategy

- [ ] Local env examples exist for API and web.
- [ ] Compose env example uses Docker service hostnames.
- [ ] Staging env examples use placeholders for secrets.
- [ ] Env documentation explains required, secret, public, local-only, and staging/production variables.

Acceptance:

- [ ] A developer knows which env file to copy for local development.
- [ ] A deployer knows which values must be replaced before staging use.

## Docker Readiness

- [ ] Compose starts Postgres, Redis, MinIO, API, and web.
- [ ] API container does not use `localhost` for Postgres, Redis, MinIO, or AI services.
- [ ] Postgres and Redis have health checks.
- [ ] API and web have health checks.
- [ ] Deployment docs describe the VPS-ready Compose path.

Acceptance:

- [ ] `docker compose -f infra/docker-compose.yml up --build` can run the stack when Docker is available.

## Database Workflow

- [ ] Existing migration is validated against the Prisma schema.
- [ ] Empty database migration is documented.
- [ ] Seed workflow is documented.
- [ ] Seed verification script exists.
- [ ] Stale Prisma advisory lock recovery is documented.

Acceptance:

- [ ] From an empty Postgres volume, migration and seed can create the demo company, users, job, and candidate.
- [ ] `npm run db:verify-seed` passes after seeding.

## API Conventions

- [ ] API response shape is documented.
- [ ] API error shape is documented.
- [ ] Pagination conventions are documented.
- [ ] Current implementation gaps are listed for follow-up before Sprint 2 when they affect auth/tenant work.

Acceptance:

- [ ] New Sprint 2 endpoints have a single documented convention to follow.

## Runtime Verification

- [ ] API health endpoint returns `200`.
- [ ] Web login route returns `200`.
- [ ] Seeded owner login works.
- [ ] Seeded platform admin login works.

Acceptance:

- [ ] The scaffold is demonstrably runnable before Sprint 2 begins.
