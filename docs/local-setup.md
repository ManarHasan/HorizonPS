# Local Setup

Use these steps from a clean clone.

## Requirements

- Node.js 20 or newer.
- npm.
- Docker Desktop.
- Git.

On Windows PowerShell, use `npm.cmd` if `npm` is blocked by execution policy.

## Setup

```powershell
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env
npm.cmd install
```

Start local infrastructure:

```powershell
docker compose -f infra/docker-compose.yml up -d postgres redis minio
```

Generate Prisma Client, migrate, seed, and verify:

```powershell
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run prisma:seed
npm run db:verify-seed
```

Start the dev servers:

```powershell
npm run dev
```

Open:

- Web: `http://localhost:5173`
- API health: `http://localhost:3000/api/v1/health`
- MinIO console: `http://localhost:9001`

## Demo Credentials

All seeded demo users use `Password123!`.

- `platform@horizonps.local`
- `owner@horizonps.local`
- `manager@horizonps.local`
- `employee@horizonps.local`

## Common Checks

```powershell
npm run prisma:validate
npm run typecheck
npm run test
npm run build
```

Or run the full foundation check:

```powershell
npm run check
```
