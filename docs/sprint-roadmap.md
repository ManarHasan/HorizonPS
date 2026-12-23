# Live Pilot Sprint Roadmap

This roadmap targets a credible live pilot release for HRMS Lite + ATS AI. The default assumption is eight 2-week sprints, roughly 16 weeks total. Each sprint should finish with a demo, updated acceptance notes, and any unfinished items carried forward explicitly.

Testing expectations for every sprint are tracked in `docs/sprint-test-plan.md`.

## Sprint 1: Product Foundation And Hardening

Goal: turn the scaffold into a stable production-oriented foundation with repeatable local and staging setup.

- [ ] Freeze V1 scope from the PRD/backlog into a delivery checklist.
- [ ] Review scaffolded repository structure and confirm naming conventions.
- [ ] Finalize environment variable strategy for local, staging, and production.
- [ ] Validate Prisma schema against the V1 domain model.
- [ ] Confirm migration workflow from an empty database.
- [ ] Confirm seed workflow creates demo platform, owner, manager, employee, job, and candidate data.
- [ ] Standardize API response and error shapes.
- [ ] Standardize pagination, search, sort, and filter conventions.
- [ ] Add CI pipeline for install, typecheck, build, tests, and Prisma validation.
- [ ] Add staging Docker Compose deployment path.
- [ ] Add staging health checks for web, API, Postgres, Redis, MinIO, and AI endpoint.
- [ ] Document local setup from a clean clone.
- [ ] Document staging deployment steps.
- [ ] Run a clean-machine setup rehearsal.

Definition of done:

- [ ] A developer can clone, configure, migrate, seed, and run the app using documented commands.
- [ ] Staging deployment starts successfully from Docker Compose.
- [ ] Web and API health checks pass.
- [ ] CI blocks broken typechecks, builds, tests, or Prisma schema errors.

## Sprint 2: Auth, Tenancy, Roles

Goal: make internal access secure and correctly scoped for platform admins, company admins, managers, and employees.

- [ ] Complete login flow.
- [ ] Complete refresh token flow.
- [ ] Complete logout flow.
- [ ] Implement password reset flow.
- [ ] Implement user invitation and initial password setup.
- [ ] Enforce protected frontend routes.
- [ ] Enforce backend JWT auth globally.
- [ ] Implement role guards for platform admin, owner, HR admin, manager, and employee.
- [ ] Enforce tenant isolation on every tenant-owned API endpoint.
- [ ] Add manager-scoped access for assigned employees and candidates.
- [ ] Add audit logs for login-sensitive and permission-sensitive actions.
- [ ] Add auth integration tests.
- [ ] Add role and tenant isolation tests.

Definition of done:

- [ ] Users can securely authenticate and end sessions.
- [ ] Users can only access pages and API data allowed by their role and company.
- [ ] Platform admin can manage tenant metadata without editing tenant HR records.

## Sprint 3: Company Setup And Employee Core

Goal: let companies configure their workspace and manage employee records.

- [ ] Build company profile settings UI and API.
- [ ] Build work schedule settings: working days, weekends, start/end time, grace period.
- [ ] Build language and timezone settings.
- [ ] Build departments CRUD.
- [ ] Build branches CRUD.
- [ ] Support manager assignment.
- [ ] Build employee directory with search and filters.
- [ ] Build create employee flow.
- [ ] Build edit employee profile flow.
- [ ] Build deactivate employee flow.
- [ ] Build employee self-service profile view.
- [ ] Add validation for employee emails and required fields.
- [ ] Add audit logs for sensitive employee changes.
- [ ] Add employee API and frontend tests.

Definition of done:

- [ ] Company admins can configure the company and organization structure.
- [ ] HR can create, update, search, and deactivate employees.
- [ ] Employees can view their own profile.

## Sprint 4: Attendance

Goal: deliver the daily attendance workflow for employees and HR.

- [ ] Complete employee check-in flow.
- [ ] Complete employee checkout flow.
- [ ] Prevent duplicate check-ins for the same day.
- [ ] Implement attendance status engine: present, late, absent, on leave, missing checkout, weekend.
- [ ] Apply company schedule and grace period rules.
- [ ] Build HR attendance dashboard.
- [ ] Add department and date filters.
- [ ] Add manager-scoped attendance view.
- [ ] Build manual attendance correction flow.
- [ ] Require correction reason.
- [ ] Store before/after correction audit logs.
- [ ] Build employee attendance history.
- [ ] Add missing checkout handling.
- [ ] Add attendance unit and integration tests.

Definition of done:

- [ ] Employees can check in and out reliably.
- [ ] HR can view daily attendance status and correct mistakes with audit history.
- [ ] Attendance calculations match company settings.

## Sprint 5: Leave And Reports

Goal: complete leave operations and practical monthly HR exports.

- [ ] Build leave type setup.
- [ ] Support balance-affecting and non-balance-affecting leave types.
- [ ] Build employee leave request form.
- [ ] Calculate leave days.
- [ ] Apply weekend handling rule.
- [ ] Build manager/HR approval flow.
- [ ] Require rejection reason.
- [ ] Deduct balance on approved leave when applicable.
- [ ] Build leave balance view.
- [ ] Build manual leave balance adjustment with audit log.
- [ ] Integrate approved leave into attendance status.
- [ ] Build monthly attendance report.
- [ ] Build leave usage report.
- [ ] Add Excel export for reports.
- [ ] Add report permission checks.
- [ ] Add leave and report tests.

Definition of done:

- [ ] Employees can request leave and track status.
- [ ] Managers/HR can approve or reject leave.
- [ ] HR can export monthly attendance and leave reports.

## Sprint 6: ATS Core

Goal: allow companies to publish jobs and manage candidates through the hiring pipeline.

- [ ] Build job create/edit flow.
- [ ] Build publish, close, and duplicate job actions.
- [ ] Generate public job links.
- [ ] Build public job list and detail pages.
- [ ] Build mobile-friendly application form.
- [ ] Add CV upload through private storage.
- [ ] Support PDF and DOCX CV uploads.
- [ ] Build screening questions per job.
- [ ] Enforce duplicate policy: block same email per job.
- [ ] Build candidate list with search and filters.
- [ ] Build candidate profile.
- [ ] Build candidate pipeline stage movement.
- [ ] Build candidate notes.
- [ ] Build structured rejection reasons.
- [ ] Build hire-to-employee conversion.
- [ ] Add ATS API and frontend tests.

Definition of done:

- [ ] HR can publish jobs and receive public applications.
- [ ] HR and managers can manage candidates through pipeline stages.
- [ ] Hired candidates can be converted into employee records.

## Sprint 7: AI Hiring Assistant

Goal: provide safe local/private AI assistance for candidate review.

- [ ] Implement CV text extraction for PDF.
- [ ] Implement CV text extraction for DOCX.
- [ ] Store extraction status and failure reason.
- [ ] Run AI jobs through BullMQ.
- [ ] Connect API to local/private Ollama-compatible AI endpoint.
- [ ] Build prompt for CV summary.
- [ ] Build prompt for skill extraction.
- [ ] Build prompt for candidate-job match score.
- [ ] Build prompt for match explanation.
- [ ] Build prompt for interview questions.
- [ ] Build neutral red flag generation.
- [ ] Add protected-trait filtering rules.
- [ ] Ensure AI cannot auto-reject candidates.
- [ ] Build regenerate AI review action.
- [ ] Build edit/hide AI summary and tags.
- [ ] Add AI job retry and failure visibility.
- [ ] Add AI safety and pipeline tests.

Definition of done:

- [ ] HR can see AI summaries, skills, scores, explanations, and interview questions.
- [ ] AI outputs are advisory only and stored separately from human decisions.
- [ ] Protected traits are excluded from scoring and explanations.

## Sprint 8: Live Pilot Readiness

Goal: prepare the system for 3-5 real pilot companies.

- [ ] Build in-app notifications.
- [ ] Add notification triggers for leave, attendance, candidates, and missing checkout.
- [ ] Build WhatsApp helper links.
- [ ] Add Arabic and English message templates.
- [ ] Complete Arabic localization pass.
- [ ] Complete RTL layout pass.
- [ ] Harden private file access.
- [ ] Add rate limiting for public candidate endpoints.
- [ ] Add backup script validation.
- [ ] Add restore rehearsal documentation.
- [ ] Add production logging guidance.
- [ ] Add basic monitoring checks.
- [ ] Complete full smoke test path.
- [ ] Create pilot company onboarding checklist.
- [ ] Create release checklist.
- [ ] Document known V1 limitations.
- [ ] Tag V1 pilot release.

Definition of done:

- [ ] A pilot company can be onboarded end to end.
- [ ] Private HR and candidate files are protected.
- [ ] Backups, logs, smoke tests, and known limitations are documented.
- [ ] The product is ready for live pilot use.

## Launch Gate

The live pilot should not launch until these are true:

- [ ] Auth, roles, and tenant isolation are verified.
- [ ] Employee records, attendance, leave, and reports are usable by HR.
- [ ] ATS public applications and candidate pipeline are usable.
- [ ] AI review is functional, advisory, and protected-trait safe.
- [ ] Private CV and document access is enforced.
- [ ] Backups are configured and restore steps are documented.
- [ ] Smoke test passes on staging.
- [ ] At least one pilot onboarding rehearsal is completed.
