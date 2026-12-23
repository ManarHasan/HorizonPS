# Sprint Test Plan

This document defines the testing expectations for each sprint in the live pilot roadmap. Every sprint should finish with passing automated checks, a short manual QA pass, and updated notes for known gaps or deferred coverage.

## Global Test Standards

- [ ] Run `npm run check` before marking sprint work complete.
- [ ] Run affected API tests for every backend change.
- [ ] Run affected frontend checks for every web change.
- [ ] Add automated tests for business rules, permissions, tenant boundaries, and data transformations.
- [ ] Add manual QA notes for flows that are not yet covered by automation.
- [ ] Verify seeded demo users still work unless the sprint intentionally changes seed behavior.
- [ ] Keep staging smoke tests current after each sprint.

## Sprint 1: Product Foundation And Hardening

Automated tests and checks:

- [ ] `npm ci` succeeds from a clean checkout.
- [ ] `npm run prisma:validate` passes.
- [ ] `npm run prisma:generate` passes.
- [ ] `npm run typecheck` passes for shared, API, and web.
- [ ] `npm run test` passes.
- [ ] `npm run build` passes.
- [ ] `docker compose -f infra/docker-compose.yml config` passes.
- [ ] `npm run db:verify-seed` passes after migration and seed.

Manual QA:

- [x] Copy local env examples into `.env` files.
- [x] Start Postgres, Redis, and MinIO with Docker Compose.
- [x] Run migration from an empty database.
- [x] Run seed and confirm demo data exists.
- [x] Start API and web dev servers.
- [x] Open API health endpoint and confirm `200`.
- [x] Open web login page and confirm it loads.
- [x] Log in as owner.
- [x] Log in as platform admin.

Regression focus:

- [ ] Existing seeded demo credentials remain valid.
- [ ] Prisma Client generation is included in local and CI checks.
- [ ] Compose API env uses service hostnames instead of `localhost`.

Sprint exit criteria:

- [ ] A new developer can set up the project using docs only.
- [ ] CI blocks broken schema, typecheck, tests, or build.

## Sprint 2: Auth, Tenancy, Roles

Automated tests:

- [x] Login succeeds with valid active user credentials.
- [x] Login fails with invalid password.
- [ ] Login fails for disabled users.
- [ ] Refresh token returns a new valid access token.
- [x] Logout clears session state.
- [ ] Password reset token can be created, consumed once, and expired.
- [ ] Invite token can be created, consumed once, and expired.
- [ ] Unauthenticated API requests are rejected.
- [ ] Protected frontend routes redirect unauthenticated users.
- [ ] Role guards allow permitted roles and reject forbidden roles.
- [ ] Tenant A users cannot read or mutate Tenant B records.
- [ ] Manager-scoped endpoints only return assigned employees/candidates.
- [ ] Platform admin can access platform metadata endpoints.
- [ ] Platform admin cannot edit tenant HR records in V1.

Current automated coverage includes token utilities, auth service login/refresh rotation, and access-control helper tests. Add full HTTP integration coverage before live pilot hardening.

Manual QA:

- [ ] Log in and out as platform admin, owner, HR admin, manager, and employee.
- [ ] Attempt direct URL access to unauthorized pages.
- [ ] Attempt API access with a token from another tenant.
- [ ] Complete invite and initial password setup flow.
- [ ] Complete password reset flow.
- [ ] Confirm audit logs are created for security-sensitive actions.

Regression focus:

- [ ] Seed users still allow local smoke testing.
- [ ] Public job pages remain accessible without login.
- [ ] Auth errors show clear UI feedback.

Sprint exit criteria:

- [ ] Authentication and role/tenant access rules are reliable enough for real tenant data.

## Sprint 3: Company Setup And Employee Core

Automated tests:

- [ ] Owner/HR can read and update company profile.
- [ ] Non-admin users cannot update company profile.
- [ ] Work schedule settings validate required fields.
- [ ] Departments can be created, edited, listed, and deleted according to rules.
- [ ] Branches can be created, edited, listed, and deleted according to rules.
- [ ] Employee creation validates required fields and email uniqueness per company.
- [ ] Employee update preserves tenant isolation.
- [ ] Employee deactivation does not hard-delete records.
- [ ] Employees can read their own profile.
- [ ] Employees cannot edit sensitive job/salary fields.
- [ ] Sensitive employee changes create audit logs.

Current Sprint 3 automated coverage should include company schedule DTO validation and employee create/update DTO validation, in addition to API permission tests as the module matures.

Manual QA:

- [ ] Configure company language, timezone, working days, weekends, and grace period.
- [ ] Create departments and branches.
- [ ] Assign a manager to a department.
- [ ] Create employee records.
- [ ] Search and filter employee directory.
- [ ] Edit an employee profile.
- [ ] Deactivate an employee.
- [ ] Log in as employee and view own profile.

Regression focus:

- [ ] Manager directory view remains scoped.
- [ ] Employee status changes do not break linked user login unexpectedly.
- [ ] Company settings are reflected in later attendance tests.

Sprint exit criteria:

- [ ] HR can onboard the company structure and employee records without database edits.

## Sprint 4: Attendance

Automated tests:

- [ ] Employee can check in once per workday.
- [ ] Duplicate check-in does not create duplicate attendance records.
- [ ] Employee can check out after checking in.
- [ ] Checkout before check-in is rejected.
- [ ] Worked hours are calculated correctly.
- [ ] Late status respects company start time and grace period.
- [ ] Weekend status respects company weekend settings.
- [ ] Approved leave creates or displays `ON_LEAVE` attendance status.
- [ ] Missing checkout is detected.
- [ ] HR can correct attendance with a reason.
- [ ] Attendance correction stores before/after audit data.
- [ ] Manager attendance dashboard is scoped to assigned employees.

Current Sprint 4 automated coverage should include attendance calculation, late minutes, worked hours, virtual weekend/on-leave/absent rows, and dashboard/history scoping helpers.

Manual QA:

- [ ] Check in and check out as employee.
- [ ] View attendance history as employee.
- [ ] View today attendance dashboard as HR.
- [ ] Filter attendance by date and department.
- [ ] Apply a manual correction as HR.
- [ ] Confirm correction reason is visible in audit/history.
- [ ] Validate late and missing-checkout visual states.

Regression focus:

- [ ] Company schedule changes affect new calculations without corrupting historical records.
- [ ] Leave integration does not overwrite manual corrections.
- [ ] Manager cannot view unrelated employees.

Sprint exit criteria:

- [ ] Attendance is dependable for daily use and correction history is auditable.

## Sprint 5: Leave And Reports

Automated tests:

- [ ] HR can create and update leave types.
- [ ] Employee can submit a leave request.
- [ ] Leave day calculation handles multi-day requests.
- [ ] Weekend exclusion/inclusion follows company rule.
- [ ] Manager can approve assigned employee leave.
- [ ] Manager cannot approve unrelated employee leave.
- [ ] HR can approve any company leave request.
- [ ] Rejection requires a reason.
- [ ] Approved balance-affecting leave deducts balance.
- [ ] Non-balance leave does not deduct balance.
- [ ] Manual balance adjustment stores audit log.
- [ ] Monthly attendance report includes corrections.
- [ ] Leave report includes used and remaining leave.
- [ ] Excel export creates expected columns and data.
- [ ] Report access is restricted to permitted roles.

Manual QA:

- [ ] Create leave types.
- [ ] Submit leave as employee.
- [ ] Approve leave as manager.
- [ ] Reject leave as HR with reason.
- [ ] View leave balance before and after approval.
- [ ] Generate monthly attendance report.
- [ ] Generate leave usage report.
- [ ] Export reports and open the Excel files.

Regression focus:

- [ ] Approved leave reflects in attendance.
- [ ] Reports do not expose cross-tenant data.
- [ ] Balance changes remain explainable through history/audit.

Sprint exit criteria:

- [ ] HR can run leave operations and export useful monthly admin reports.

## Sprint 6: ATS Core

Automated tests:

- [ ] HR can create, edit, publish, close, and duplicate jobs.
- [ ] Published jobs expose public links.
- [ ] Closed jobs reject new applications.
- [ ] Public job list only shows published jobs.
- [ ] Candidate application validates required fields.
- [ ] Duplicate application with same email per job is blocked.
- [ ] CV upload accepts supported PDF/DOCX types.
- [ ] Unsupported file types are rejected.
- [ ] Private file metadata is created without exposing public object URLs.
- [ ] Screening question answers are stored with candidate application.
- [ ] Candidate list supports search and filtering.
- [ ] Candidate stage movement stores stage history.
- [ ] Candidate notes store author and timestamp.
- [ ] Rejection requires structured reason when applicable.
- [ ] Hire-to-employee conversion creates employee and marks candidate hired.
- [ ] Managers only access assigned/allowed candidates.

Manual QA:

- [ ] Create and publish a job.
- [ ] Open public job link on desktop and mobile width.
- [ ] Submit candidate application with CV.
- [ ] Attempt duplicate application for same job.
- [ ] Review candidate in admin panel.
- [ ] Move candidate through pipeline stages.
- [ ] Add candidate note.
- [ ] Reject candidate with reason.
- [ ] Hire candidate and confirm employee record exists.

Regression focus:

- [ ] Public candidate pages require no internal login.
- [ ] Candidate CV files remain private.
- [ ] Hiring conversion does not create duplicate employees accidentally.

Sprint exit criteria:

- [ ] A company can publish jobs and manage applications through hiring decisions.

## Sprint 7: AI Hiring Assistant

Automated tests:

- [ ] PDF CV text extraction succeeds for a sample CV.
- [ ] DOCX CV text extraction succeeds for a sample CV.
- [ ] Extraction failure stores failure status without deleting candidate.
- [ ] AI job is queued after successful candidate application/CV upload.
- [ ] AI job retry behavior is configured.
- [ ] AI review stores summary, skills, score, explanation, questions, and red flags separately.
- [ ] Score remains advisory and does not change rejection/hiring status.
- [ ] Protected-trait terms are excluded from scoring prompts and outputs where possible.
- [ ] AI review regeneration creates or updates expected review state.
- [ ] HR edit/hide actions preserve auditability.
- [ ] AI unavailable state is visible and non-fatal.

Manual QA:

- [ ] Upload a CV and confirm extraction status.
- [ ] Trigger AI review.
- [ ] Review summary, skills, score, explanation, questions, and red flags.
- [ ] Regenerate AI review.
- [ ] Edit/hide AI summary or tags.
- [ ] Stop or misconfigure AI endpoint and confirm graceful failure.
- [ ] Confirm no UI suggests automatic rejection.

Regression focus:

- [ ] AI never makes final hiring decisions.
- [ ] AI does not expose CV data outside private/local runtime.
- [ ] Candidate profile remains usable when AI fails.

Sprint exit criteria:

- [ ] HR can use local/private AI assistance safely without replacing human decisions.

## Sprint 8: Live Pilot Readiness

Automated tests:

- [ ] Notification triggers create expected in-app notifications.
- [ ] Notifications can be marked read.
- [ ] WhatsApp helper links are generated with correct phone/template data.
- [ ] Public endpoints are rate limited.
- [ ] Private file endpoints reject unauthenticated access.
- [ ] Private file endpoints reject wrong-tenant access.
- [ ] Backup script can run successfully in a test/staging context.
- [ ] Full smoke test can be executed against staging.
- [ ] Localization keys are present for required English/Arabic UI.

Manual QA:

- [ ] Complete full smoke test from `docs/qa-smoke-test.md`.
- [ ] Onboard a pilot company from scratch.
- [ ] Verify Arabic UI pass.
- [ ] Verify RTL layout pass.
- [ ] Verify WhatsApp helper templates in Arabic and English.
- [ ] Verify private CV/document access from permitted and forbidden users.
- [ ] Run backup rehearsal.
- [ ] Review logs and monitoring checks.
- [ ] Review known limitations with pilot stakeholders.

Regression focus:

- [ ] Existing core HRMS flows still work after localization/security hardening.
- [ ] Public application flow still works under rate limiting.
- [ ] Backups and restore notes are current before pilot launch.

Sprint exit criteria:

- [ ] The product is ready for 3-5 pilot companies with documented limitations and recovery paths.

## Final Live Pilot Regression

Before live pilot release:

- [ ] Run all automated tests.
- [ ] Run `npm run check`.
- [ ] Run full staging smoke test.
- [ ] Verify auth, roles, and tenant isolation.
- [ ] Verify employee, attendance, leave, report, ATS, AI, and notification workflows.
- [ ] Verify private file protection.
- [ ] Verify backup and restore documentation.
- [ ] Record known limitations and release notes.
