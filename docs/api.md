# API Conventions

Base path: `/api/v1`.

## Response Shape

Success:

```json
{
  "data": {},
  "meta": {}
}
```

Error:

```json
{
  "message": "Validation failed",
  "code": "VALIDATION_ERROR",
  "fieldErrors": {
    "email": ["Email is required"]
  },
  "requestId": "req_..."
}
```

## Pagination

List endpoints use `page`, `limit`, `search`, `sortBy`, and `sortOrder`.

Paginated success:

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 0,
    "totalPages": 0
  }
}
```

## Auth

Internal users authenticate with `POST /api/v1/auth/login`, refresh with `POST /api/v1/auth/refresh`, log out with `POST /api/v1/auth/logout`, and load the current user with `GET /api/v1/auth/me`.

Auth uses HttpOnly cookies named `accessToken` and `refreshToken`. Browser clients should not store raw access tokens in `localStorage`.

Additional Sprint 2 auth endpoints:

- `POST /api/v1/auth/password-reset/request`
- `POST /api/v1/auth/password-reset/complete`
- `POST /api/v1/auth/invites`
- `POST /api/v1/auth/invites/accept`

## Attendance

Sprint 4 attendance endpoints:

- `GET /api/v1/attendance/dashboard?date=&departmentId=&branchId=&status=&search=`
- `GET /api/v1/attendance/me?from=&to=`
- `GET /api/v1/attendance/employees/:employeeId?from=&to=`
- `POST /api/v1/attendance/check-in`
- `POST /api/v1/attendance/check-out`
- `PATCH /api/v1/attendance/corrections`
- `GET /api/v1/attendance/timesheet?month=YYYY-MM&employeeId=`
- `PATCH /api/v1/attendance/timesheet/days/:date`

Manual monthly timesheets are controlled by `Company.manualTimesheetEnabled`. When enabled, employees can save their own manual work entries and owner/HR users can save employee entries. Managers can view direct-report timesheets but cannot edit them. Each entry includes `workStart`, `workEnd`, optional `breakStart`, optional `breakEnd`, and optional `comment`. The API rejects overlapping work periods, invalid breaks, and zero/negative net logged time.

## Leave

Sprint 5 leave endpoints:

- `GET /api/v1/leave/types`
- `POST /api/v1/leave/types`
- `PATCH /api/v1/leave/types/:id`
- `GET /api/v1/leave/balances`
- `POST /api/v1/leave/balance-adjustments`
- `GET /api/v1/leave/requests`
- `POST /api/v1/leave/requests`
- `PATCH /api/v1/leave/requests/:id/approve`
- `PATCH /api/v1/leave/requests/:id/reject`

Leave requests calculate business days by excluding company weekend days. Balance-affecting leave types deduct employee balance on first approval. Rejections require a reason. Owner/HR can manage all company leave, managers can approve or reject direct reports, and employees can submit and view their own requests.

## Reports

Sprint 5 report endpoints:

- `GET /api/v1/reports/monthly-attendance?month=YYYY-MM`
- `GET /api/v1/reports/monthly-attendance/export?month=YYYY-MM`
- `GET /api/v1/reports/leave?year=YYYY`
- `GET /api/v1/reports/leave/export?year=YYYY`

Report endpoints are owner/HR only. Export endpoints stream `.xlsx` workbooks.

## ATS

Sprint 6 ATS endpoints:

- `GET /api/v1/jobs`
- `GET /api/v1/jobs/:id`
- `POST /api/v1/jobs`
- `PATCH /api/v1/jobs/:id`
- `PATCH /api/v1/jobs/:id/publish`
- `PATCH /api/v1/jobs/:id/close`
- `POST /api/v1/jobs/:id/duplicate`
- `GET /api/v1/jobs/public`
- `GET /api/v1/jobs/public/:slug`
- `GET /api/v1/candidates?search=&stage=&jobId=`
- `GET /api/v1/candidates/:id`
- `POST /api/v1/candidates/public/:jobSlug/apply`
- `PATCH /api/v1/candidates/:id/move`
- `POST /api/v1/candidates/:id/notes`
- `PATCH /api/v1/candidates/:id/reject`
- `PATCH /api/v1/candidates/:id/hire`

Public application accepts `multipart/form-data` with optional `cv` upload and screening answers encoded as JSON in `answers`. Duplicate applications are blocked by unique email per job. Closed and draft jobs are not available through public application endpoints.

## AI Hiring Assistant

Sprint 7 AI endpoints:

- `GET /api/v1/ai/health`
- `POST /api/v1/ai/candidates/:id/review`
- `PATCH /api/v1/ai/reviews/:id`

AI review jobs run through BullMQ and call the private/local Ollama-compatible endpoint configured with `AI_BASE_URL` and `AI_MODEL`. The API uses Ollama `/api/generate` with `stream: false` and schema-constrained JSON output. CV text is extracted from local/private file metadata when possible and stored on the candidate. AI output is advisory only, stored in `AiCandidateReview`, and never auto-rejects or hires candidates. Protected-trait topics are filtered from prompts and stored output.

Sprint 8 live pilot endpoints:

- `GET /api/v1/notifications`
- `PATCH /api/v1/notifications/read`
- `POST /api/v1/notifications/whatsapp-link`
- `GET /api/v1/files/:id/download`

Candidate CVs and other private files are downloaded through the API with tenant and role checks. Public candidate application submission is rate limited.

Dashboard and history responses may include virtual rows for absent, weekend, or approved leave days. Virtual rows are not persisted until an employee checks in or HR applies a correction.

## Current Sprint 1 Gaps

- Some current endpoints return raw `{ data }` without a `meta` object because they are not list endpoints.
- Validation errors are normalized by the global exception filter, but field-level validation mapping should be improved during Sprint 2 auth hardening.
- Development invite/reset responses may include a `devLink`. Production delivery is intentionally abstracted for a later email provider.
