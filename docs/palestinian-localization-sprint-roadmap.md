# Palestinian Localization Sprint Roadmap

This roadmap extends the existing HorizonPS live pilot roadmap with a focused Palestinian localization track. It assumes 2-week sprints, Palestinian localization defaults, Arabic and English support, payroll as a computation MVP, and WhatsApp support through the WhatsApp Business API.

The implementation should extend the existing HorizonPS modules where possible: company settings, attendance, leave, reports, notifications, platform admin, the NestJS API, the React web app, and the Prisma data model.

## Global Delivery Rules

- Every sprint must update relevant docs, seed data when needed, API tests, frontend checks, and manual QA notes.
- Every sprint must preserve tenant isolation and role permissions.
- Every new tenant-owned table must carry `companyId` or have an explicit tenant-safe access path.
- Every new API endpoint must enforce the existing JWT, role, and tenant scoping conventions.
- Every user-facing web change must support Arabic and English where the sprint touches visible UI.
- Every payroll and labor-law assumption must remain configurable, reviewable, and auditable.
- Run `npm run check` before sprint completion.
- Record known gaps or legal-review dependencies before marking a sprint complete.

## Sprint 1: Arabic And English Localization

Goal: add the localization foundation so the core HorizonPS pilot experience works in Arabic and English.

### Tasks

- [ ] Add an i18n framework for the React web app.
- [ ] Add English translation dictionary files.
- [ ] Add Arabic translation dictionary files.
- [ ] Add language preference to company settings.
- [ ] Add language preference to user settings if user-level override is needed.
- [ ] Add Arabic RTL theme support for the MUI theme.
- [ ] Set document `dir` and `lang` from the active language.
- [ ] Add a language switcher in an appropriate authenticated UI location.
- [ ] Localize the app shell navigation and top bar.
- [ ] Localize auth pages: login, forgot password, reset password, accept invite, unauthorized.
- [ ] Localize dashboards for employee, admin, and platform users.
- [ ] Localize settings, employees, attendance, timesheets, leave, reports, jobs, candidates, and notifications pages.
- [ ] Localize API validation and error messages where they are user-facing.
- [ ] Add bilingual notification template support.
- [ ] Update seed data if demo companies or users need language defaults.
- [ ] Update docs with localization setup and translation-key conventions.

### Definition Of Done

- [ ] Users can switch between Arabic and English.
- [ ] Arabic renders right-to-left without broken navigation, forms, tables, or dialogs.
- [ ] Core pilot flows are usable in both languages.
- [ ] Missing translation keys are visible during development or covered by tests.
- [ ] Existing English behavior remains unchanged when English is selected.

### Tests

- [ ] Add translation key coverage test for required dictionaries.
- [ ] Add RTL smoke coverage for main pages where practical.
- [ ] Run affected frontend checks.
- [ ] Manually QA core flows in Arabic.
- [ ] Manually QA core flows in English.
- [ ] Run `npm run check`.

## Sprint 2: Palestinian Labor-Law Assumptions And Holidays

Goal: add configurable Palestinian labor-law assumptions and holiday calendars that can drive attendance, leave, and reports without hardcoding final legal truth.

### Tasks

- [ ] Add a configurable labor policy model per company.
- [ ] Store policy effective dates so future rule changes can be added without overwriting history.
- [ ] Add policy fields for weekly working hours, default daily minutes, weekend days, holiday treatment, leave assumptions, overtime placeholders, and Ramadan or seasonal schedule notes.
- [ ] Seed Palestinian default policy values as assumptions.
- [ ] Add a legal-review status field for labor assumptions.
- [ ] Add legal-review notes for labor assumptions.
- [ ] Add a holiday calendar model with company-level overrides.
- [ ] Seed Palestinian public holidays.
- [ ] Support fixed-date holidays and year-specific holiday dates.
- [ ] Support observed, optional, inactive, and company-specific holiday flags.
- [ ] Add holiday admin UI under company settings or a dedicated policy page.
- [ ] Integrate holidays into attendance virtual statuses.
- [ ] Integrate holidays into leave-day calculation.
- [ ] Include holidays in relevant attendance and leave reports.
- [ ] Update seed data with a Palestinian demo company policy and holiday calendar.
- [ ] Document the legal-review requirement and configurable assumption model.

### Definition Of Done

- [ ] HR can view and edit labor assumptions.
- [ ] HR can view and edit holidays and company overrides.
- [ ] Attendance calculations respect holidays and weekends.
- [ ] Leave-day calculations respect holidays and weekends.
- [ ] Assumptions are clearly marked as configurable and review-required.
- [ ] Historical calculations can be explained from the policy version used.

### Tests

- [ ] Add holiday inclusion and exclusion tests.
- [ ] Add leave calculation tests across weekends and holidays.
- [ ] Add attendance status tests for holiday dates.
- [ ] Add tenant-isolation tests for labor policy and holidays.
- [ ] Add permission tests for policy and holiday administration.
- [ ] Manually QA holiday setup and calculation behavior.
- [ ] Run `npm run check`.

## Sprint 3: Palestinian Payroll Computation MVP

Goal: add monthly payroll calculation, review, approval, payslips, and exports while keeping legal formulas configurable and reviewable.

### Tasks

- [ ] Add payroll period model.
- [ ] Add payroll run model with draft, calculated, reviewed, approved, and locked states.
- [ ] Add payroll line item model for earnings, deductions, adjustments, and employer-visible notes.
- [ ] Add payslip model connected to employees and payroll runs.
- [ ] Add payroll rule configuration with effective dates.
- [ ] Add configurable tax and deduction brackets with effective dates.
- [ ] Add manual payroll adjustment support with reason and audit trail.
- [ ] Calculate base salary for the payroll period.
- [ ] Calculate paid leave, unpaid leave, absence deductions, late deductions, and manual adjustments.
- [ ] Add overtime calculation placeholders as configurable rules.
- [ ] Calculate gross pay, total deductions, and net pay.
- [ ] Add payroll run workflow: draft, calculate, review, approve, lock, and export.
- [ ] Prevent locked payroll runs from being edited except through an explicit correction flow.
- [ ] Add bilingual payroll review UI for HR and owners.
- [ ] Add bilingual employee self-service payslip view.
- [ ] Add payroll export for review and finance handoff.
- [ ] Add audit logs for payroll rule, run, line item, approval, lock, and correction changes.
- [ ] Update seed data with demo payroll rules and a sample payroll period if useful.
- [ ] Document payroll assumptions, review status, and known MVP limits.

### Definition Of Done

- [ ] HR can create and calculate a monthly payroll run.
- [ ] HR or owner can review, approve, and lock a payroll run.
- [ ] Employees can view their own bilingual payslips.
- [ ] Payroll formulas are configurable and not hardcoded as final legal truth.
- [ ] Payroll calculations are auditable from source attendance, leave, salary, and adjustment data.
- [ ] Locked payroll data cannot be silently changed.

### Tests

- [ ] Add payroll calculation unit tests.
- [ ] Add payroll rule effective-date tests.
- [ ] Add payroll permission tests.
- [ ] Add payroll tenant-isolation tests.
- [ ] Add payroll approval and lock workflow tests.
- [ ] Add payslip access tests so employees can only access their own payslips.
- [ ] Manually QA payroll calculation, approval, lock, export, and payslip viewing.
- [ ] Run `npm run check`.

## Sprint 4: Physical Office Attendance

Goal: support physical-office attendance for employees assigned to company office locations, with auditable exceptions and corrections.

### Tasks

- [ ] Extend branch or location data for physical offices.
- [ ] Add office address fields.
- [ ] Add optional office latitude and longitude fields.
- [ ] Add optional allowed radius field for location-based validation.
- [ ] Add optional IP or Wi-Fi hint fields for office network validation.
- [ ] Add employee office assignment behavior.
- [ ] Add physical check-in validation against assigned office rules.
- [ ] Add physical check-out validation against assigned office rules.
- [ ] Add privacy-safe storage for location or network evidence when captured.
- [ ] Add attendance exception states or metadata for outside office, late, missing checkout, and manually corrected records.
- [ ] Preserve existing late and missing-checkout behavior.
- [ ] Add manual correction workflow with required reason and audit history.
- [ ] Add HR dashboard filters by office, branch, department, status, exception type, and date.
- [ ] Add manager-scoped office attendance views.
- [ ] Update employee-facing UI with clear feedback when office validation fails.
- [ ] Document location evidence, privacy expectations, and manual fallback behavior.

### Definition Of Done

- [ ] Employees can clock in and out for assigned physical offices.
- [ ] HR can review office attendance and attendance exceptions.
- [ ] HR can correct attendance with a required reason.
- [ ] Corrections are audited with before and after values.
- [ ] Manager views remain scoped to assigned employees.
- [ ] Existing attendance flows continue to work for non-office or manually managed employees.

### Tests

- [ ] Add office assignment tests.
- [ ] Add physical check-in validation tests.
- [ ] Add physical check-out validation tests.
- [ ] Add attendance exception tests.
- [ ] Add attendance correction audit tests.
- [ ] Add dashboard filter tests.
- [ ] Add manager-scope tests.
- [ ] Manually QA check-in and check-out flow.
- [ ] Run `npm run check`.

## Sprint 5: Custom Reports

Goal: let HR build, save, run, and export localized reports without developer help.

### Tasks

- [ ] Add saved report definition model per company.
- [ ] Add report type, filters, columns, sort, language, and owner metadata to saved reports.
- [ ] Add report builder UI for HR and owners.
- [ ] Support date range filters.
- [ ] Support employee, department, branch, office, status, and payroll-period filters where relevant.
- [ ] Support selectable output columns.
- [ ] Add attendance summary report template.
- [ ] Add lateness and absence report template.
- [ ] Add leave balance report template.
- [ ] Add payroll summary report template.
- [ ] Add employee directory report template.
- [ ] Add holiday impact report template.
- [ ] Add localized Excel export headers.
- [ ] Add localized report titles and filter labels.
- [ ] Add saved report permissions.
- [ ] Add report API tenant scoping.
- [ ] Document how to add new report templates.

### Definition Of Done

- [ ] HR can create, save, run, and export custom reports.
- [ ] Reports support Arabic and English labels.
- [ ] Reports do not leak cross-tenant data.
- [ ] Saved reports are reusable within the same company.
- [ ] Report exports open correctly in spreadsheet software.

### Tests

- [ ] Add report filter tests.
- [ ] Add report template tests.
- [ ] Add Excel export tests.
- [ ] Add saved report permission tests.
- [ ] Add report tenant-isolation tests.
- [ ] Manually QA report builder and exported workbooks.
- [ ] Run `npm run check`.

## Sprint 6: Local Support And WhatsApp Business API

Goal: add local support workflows and real WhatsApp Business API messaging with templates, consent, and delivery tracking.

### Tasks

- [ ] Add support ticket model with company, requester, category, priority, status, assignee, and timestamps.
- [ ] Add support ticket notes.
- [ ] Add support ticket attachments where needed.
- [ ] Add employee support request UI.
- [ ] Add admin support request UI.
- [ ] Add platform support dashboard.
- [ ] Add support assignment and status-change workflow.
- [ ] Add bilingual support categories and status labels.
- [ ] Add WhatsApp Business API provider configuration.
- [ ] Store provider credentials through environment variables or secure configuration, not plain UI fields.
- [ ] Add approved WhatsApp template registry.
- [ ] Add Arabic and English templates for support, candidates, interviews, leave, payroll, and attendance.
- [ ] Add outbound WhatsApp message endpoint.
- [ ] Add WhatsApp webhook receiver for sent, delivered, read, failed, and inbound events where supported.
- [ ] Track WhatsApp message status and provider message IDs.
- [ ] Add consent and opt-in tracking for WhatsApp recipients.
- [ ] Add retry or failure visibility for outbound messages.
- [ ] Add audit logs for support and WhatsApp-sensitive actions.
- [ ] Document provider setup, template approval, webhook configuration, and sandbox QA.

### Definition Of Done

- [ ] Users can request local support.
- [ ] Support staff can manage ticket status, assignees, and notes.
- [ ] Approved WhatsApp messages can be sent.
- [ ] WhatsApp delivery status is tracked.
- [ ] WhatsApp messaging respects consent or opt-in state.
- [ ] Provider setup is documented enough for staging and pilot use.

### Tests

- [ ] Add support ticket workflow tests.
- [ ] Add support permission tests.
- [ ] Add support tenant-isolation tests.
- [ ] Add WhatsApp template validation tests.
- [ ] Add outbound WhatsApp request tests with provider mocked.
- [ ] Add WhatsApp webhook parsing tests.
- [ ] Add WhatsApp consent tests.
- [ ] Manually QA provider sandbox or test-number flow.
- [ ] Run `npm run check`.

## Sprint 7: Local Implementation Help And Pilot Readiness

Goal: make Palestinian pilot onboarding repeatable through checklists, imports, implementation tracking, and full localized regression.

### Tasks

- [ ] Add implementation checklist model per company.
- [ ] Track setup status for company profile.
- [ ] Track setup status for departments.
- [ ] Track setup status for branches and physical offices.
- [ ] Track setup status for employees.
- [ ] Track setup status for schedules.
- [ ] Track setup status for holidays.
- [ ] Track setup status for leave policy.
- [ ] Track setup status for payroll rules.
- [ ] Track setup status for WhatsApp configuration.
- [ ] Add platform implementation dashboard.
- [ ] Add company admin implementation dashboard.
- [ ] Add import helper for employees.
- [ ] Add import helper for departments.
- [ ] Add import helper for branches and offices.
- [ ] Add import helper for holidays.
- [ ] Add import helper for payroll opening balances.
- [ ] Add validation preview before imports are committed.
- [ ] Add import error export or clear inline error reporting.
- [ ] Add bilingual onboarding checklist docs.
- [ ] Add bilingual pilot handoff checklist.
- [ ] Run full Palestinian localization regression.
- [ ] Update known limitations before pilot launch.

### Implementation Notes

- Use `ImplementationStep` for tenant setup progress with auto-detected status plus manual override notes.
- Use `ImportBatch` for preview-first CSV/XLSX imports; preview must not write tenant data.
- Expose admin implementation endpoints under `/implementation` and platform readiness under `/implementation/platform/companies`.
- Keep import commits tenant-scoped and idempotent by stable business keys such as department name, branch name, holiday date/name, and employee email.
- Document pilot onboarding and handoff in `docs/palestinian-pilot-onboarding.md` and `docs/palestinian-pilot-handoff.md`.

### Definition Of Done

- [ ] A Palestinian pilot company can be onboarded without database edits.
- [ ] Setup progress is visible to implementation users.
- [ ] Imports validate data before writing records.
- [ ] Failed imports provide actionable errors.
- [ ] Full localized pilot smoke test passes.
- [ ] Known limitations and legal-review dependencies are documented.

### Tests

- [ ] Add import validation tests.
- [ ] Add checklist completion tests.
- [ ] Add implementation dashboard permission tests.
- [ ] Add platform/admin tenant-boundary tests.
- [ ] Manually QA company onboarding from an empty tenant.
- [ ] Manually QA full Arabic pilot smoke test.
- [ ] Manually QA full English pilot smoke test.
- [ ] Run `npm run check`.

## Assumptions

- Payroll is a computation MVP only.
- Payroll does not include bank payments in this track.
- Payroll does not include official tax filing in this track.
- Payroll does not include government submission integration in this track.
- Palestinian labor and payroll values must be legally reviewed before production reliance.
- Labor-law, payroll, holiday, and overtime assumptions must stay configurable.
- WhatsApp uses the WhatsApp Business API, including provider configuration, approved templates, webhooks, message status, and consent handling.
- Existing HorizonPS modules should be extended rather than replaced.
- The implementation should continue using NestJS API modules, React web pages, Prisma migrations, and the existing tenant-isolation model.

## Documentation Acceptance Criteria

- [ ] This Markdown file is clear enough for another AI agent to implement sprint by sprint.
- [ ] Each sprint includes a goal, tasks, definition of done, and tests.
- [ ] The document references existing repo conventions: NestJS API, React web, Prisma, tenant isolation, and `npm run check`.
- [ ] The document avoids ambiguous research work except where legal review is explicitly required.
- [ ] The sprint plan can be used as a delivery checklist for Palestinian localization.
