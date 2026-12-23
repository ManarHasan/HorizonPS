# Architecture

The application is a modular monolith: one NestJS API process, one React SPA, one PostgreSQL database, Redis workers, MinIO object storage, and a private AI endpoint.

## Tenancy

Tenant-owned tables carry `companyId` directly. API guards and repository queries must always scope non-platform users by `companyId`. Platform admins may access tenant metadata and operational health, but do not edit tenant HR records in V1.

## Web Surfaces

- Employee portal: self-service attendance, leave, profile, and notifications.
- Company admin panel: owner/HR/manager workflows.
- Platform admin: tenant operations and system health.
- Public candidate pages: jobs and applications without candidate login.

## AI Safety

AI runs on a private/local endpoint. CV content is not sent to external providers in V1. AI outputs are advisory, stored separately from human decisions, and cannot automatically reject candidates.
