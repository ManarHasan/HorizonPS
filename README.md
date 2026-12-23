# HRMS Lite + ATS AI

Full-stack multi-tenant web app for SME HR operations, applicant tracking, and local/private AI-assisted candidate review.

## Stack

- React + TypeScript + Vite + MUI for the web app.
- NestJS + TypeScript for the modular monolith API.
- PostgreSQL + Prisma for relational data.
- Redis + BullMQ for background jobs.
- MinIO for private CVs, employee documents, and generated exports.
- Ollama-compatible local AI endpoint for V1 candidate analysis.

## Project Structure

```text
apps/api          NestJS API and workers
apps/web          React web app for employee, company admin, platform admin, and public candidate pages
packages/shared  Shared roles, enums, DTO-shaped types, and helpers
infra             Docker Compose, nginx, deployment assets
scripts           Operational scripts
docs              Architecture, API, deployment, and QA notes
```

## Local Development

1. Copy environment files:
   ```powershell
   Copy-Item apps/api/.env.example apps/api/.env
   Copy-Item apps/web/.env.example apps/web/.env
   ```
2. Start infrastructure:
   ```powershell
   docker compose -f infra/docker-compose.yml up -d postgres redis minio
   ```
3. Install dependencies:
   ```powershell
   npm.cmd install
   ```
4. Generate Prisma client and migrate:
   ```powershell
   npm run prisma:generate
   npm run prisma:migrate
   npm run prisma:seed
   npm run db:verify-seed
   ```
5. Start apps:
   ```powershell
   npm run dev
   ```

Default ports: web `5173`, API `3000`, Postgres `5432`, Redis `6379`, MinIO `9000/9001`, Ollama `11434`.

## Foundation Checks

```powershell
npm run check
```

See also:

- `docs/local-setup.md`
- `docs/environment.md`
- `docs/database-workflow.md`
- `docs/sprint-1-foundation-checklist.md`
