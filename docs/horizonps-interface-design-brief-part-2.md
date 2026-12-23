# HorizonPS Interface Design Brief - Part 2

This document extends `horizonps-interface-design-brief.md` for an AI interface designer. It covers the newer Palestinian localization, payroll, office attendance, custom reports, support, WhatsApp, and implementation-readiness screens.

It describes what each page must do functionally and which interfaces are needed. It does not prescribe visual style, code, database design, or implementation details.

## Product Context Additions

HorizonPS now supports Palestinian pilot readiness with:

- Arabic and English UI.
- RTL layout for Arabic.
- Palestinian labor-policy assumptions and holidays.
- Payroll computation MVP.
- Physical-office attendance review.
- Custom saved reports.
- Local support tickets.
- WhatsApp Business API sandbox/configuration flows.
- Company implementation checklist and import helpers.

Design all additions as operational SaaS interfaces: dense, scannable, form/table driven, and suitable for daily HR work.

## Global App Shell Additions

Functions:

- Let authorized company admins switch company language between English and Arabic.
- Render Arabic pages in RTL.
- Add navigation items for Payroll, Support, WhatsApp, and Implementation.
- Preserve role-aware navigation:
  - `OWNER` and `HR_ADMIN`: payroll, WhatsApp, support admin, implementation.
  - `PLATFORM_ADMIN`: platform admin and platform support/readiness.
  - Employees/managers: support request access.

Interfaces needed:

- Language selector in the top bar.
- RTL-safe side navigation.
- Payroll navigation item.
- Support navigation item.
- WhatsApp navigation item.
- Implementation navigation item.
- Clear disabled/read-only state for users who cannot change language.

## Localization And RTL Requirements

Every designed screen should support:

- English LTR.
- Arabic RTL.
- Arabic and English labels for buttons, fields, tables, status chips, dialogs, and empty states.
- Status labels translated through display labels, while underlying enum/code values remain unchanged.
- Long Arabic text without clipping.
- Mirrored layout where appropriate, especially side navigation, forms, tables, and action buttons.

Interfaces needed:

- Language switcher.
- RTL table layout.
- RTL form layout.
- Bilingual status chips.
- Bilingual empty/loading/error states.

## Settings Additions

### Labor Policy Settings

Route: `/admin/settings`

Functions:

- Let HR/owner view and edit company labor-policy assumptions.
- Show legal-review status and notes.
- Make clear that values are configurable assumptions requiring review.
- Configure weekly hours, default daily minutes, weekend days, annual leave defaults, sick leave defaults, holiday treatment, Ramadan notes, and seasonal notes.

Interfaces needed:

- Labor policy form.
- Effective date input.
- Weekly hours input.
- Default daily minutes input.
- Weekend days input or selector.
- Annual leave days input.
- Sick leave paid/half-paid inputs.
- Holiday paid toggle.
- Exclude holidays from leave toggle.
- Ramadan notes textarea.
- Seasonal notes textarea.
- Legal-review status selector.
- Legal-review notes textarea.
- Save policy button.
- Review-required warning or status chip.

### Holiday Calendar Settings

Route: `/admin/settings`

Functions:

- Let HR/owner view, add, edit, seed, reset, and archive company holidays.
- Support Palestinian default holidays and company overrides.
- Show English and Arabic holiday names.
- Show observed/optional/active flags.

Interfaces needed:

- Holiday table.
- Add holiday inline form or dialog.
- Edit holiday dialog.
- Holiday date input.
- English name input.
- Arabic name input.
- Holiday type selector.
- Observed toggle.
- Optional toggle.
- Active toggle.
- Source notes field.
- Seed Palestinian holidays action.
- Reset Palestinian holidays action.
- Archive action.

### Physical Office Branch Settings

Route: `/admin/settings`

Functions:

- Extend branch management into physical-office configuration.
- Let HR/owner configure office address, coordinates, allowed radius, IP hints, Wi-Fi hints, and validation toggle.
- Keep Wi-Fi hints informational.

Interfaces needed:

- Branch/office table.
- Physical office toggle.
- Attendance validation toggle.
- Latitude input.
- Longitude input.
- Allowed radius input.
- Allowed IP/CIDR hints input.
- Wi-Fi hints input.
- Edit branch/office dialog.
- Active/inactive status chip.

## Employee Dashboard Additions

Route: `/app`

Functions:

- Show assigned office name and address.
- On check-in/check-out, request browser location only at action time.
- If location is denied/unavailable, still submit attendance and show HR-review message.
- Show office validation exception status when relevant.

Interfaces needed:

- Assigned office panel or row.
- Check-in/check-out location permission state.
- Submitted-for-review alert.
- Office validation status chip.
- No assigned office state.

## Attendance Page Additions

Route: `/admin/attendance`

Functions:

- Show physical-office validation state for attendance records.
- Filter by office/branch, department, status, date, and office validation status.
- Show exception chips for outside radius, no location, IP mismatch, missing checkout, late, and manually corrected records.
- Let HR/owner add correction notes for office exceptions.

Interfaces needed:

- Office validation filter.
- Office/branch filter.
- Exception chips in attendance table.
- Office validation column.
- Office distance column.
- Correction dialog with office exception reason.
- Audit/corrected indicator.

## Payroll Admin Page

Route: `/admin/payroll`

Functions:

- Let HR/owner configure payroll rules and PIT brackets.
- Create monthly payroll runs.
- Calculate payroll.
- Review, approve, and lock runs.
- Add manual additions/deductions with required reason.
- Show bilingual payslip data.
- Export payroll run summaries.
- Show legal-review notes and configurable formula assumptions.

Interfaces needed:

- Payroll page with tabs or sections:
  - Rule setup.
  - Tax brackets.
  - Payroll runs.
  - Run details.
  - Adjustments.
  - Exports.
  - Legal-review notes.
- Currency selector/input.
- Rule effective date input.
- Tax bracket table/editor.
- Create run form.
- Payroll run status chips.
- Calculate/review/approve/lock actions.
- Employee payroll snapshot table.
- Gross/tax/deduction/net columns.
- Manual adjustment dialog.
- Export button.
- Locked read-only state.

## Employee Payslips Page

Route: `/app/payslips`

Functions:

- Let employees view only their own issued payslips.
- Show bilingual payslip information.
- Show gross pay, deductions, PIT, additions, net pay, currency, and issue date.

Interfaces needed:

- Payslip list.
- Payslip detail panel.
- Payroll period/month label.
- Gross/tax/deductions/net summary.
- Line item table.
- Empty state when no payslips exist.

## Custom Reports Page Additions

Route: `/admin/reports`

Functions:

- Keep existing quick reports.
- Add saved custom reports.
- Add report builder.
- Let HR/owner create, save, run, export, edit, and archive saved reports.
- Support report templates:
  - Attendance.
  - Lateness/absence.
  - Leave balance.
  - Payroll summary.
  - Employee directory.
  - Holiday impact.
- Support localized Excel headers.

Interfaces needed:

- Reports page tabs or sections:
  - Quick reports.
  - Saved reports.
  - Report builder.
- Saved reports table.
- Report name input.
- Description input.
- Template selector.
- Language selector.
- Date range/month/year inputs.
- Employee filter.
- Department filter.
- Branch filter.
- Status filter.
- Column multi-select.
- Save report action.
- Run report action.
- Export report action.
- Archive report action.
- Results table with selected columns.
- Empty results state.

## Support Pages

### Employee Support Page

Route: `/app/support`

Functions:

- Let employees/managers/admins create support tickets.
- Let requesters view their own ticket history.
- Let requesters add public notes.
- Hide internal notes from non-HR users.

Interfaces needed:

- New ticket form.
- Category selector.
- Priority selector.
- Subject input.
- Description textarea.
- Create ticket button.
- My tickets table/list.
- Ticket status chip.
- Ticket detail panel.
- Public note form.
- Empty state.

### Admin Support Page

Route: `/admin/support`

Functions:

- Let `OWNER` and `HR_ADMIN` manage company tickets.
- Change ticket status, priority, category, and assignee.
- Add public or internal notes.
- View attachments when available.

Interfaces needed:

- Company ticket table.
- Filters by status, category, priority, requester, and assignee.
- Ticket detail drawer or panel.
- Status selector.
- Priority selector.
- Category selector.
- Assignee selector.
- Public/internal note toggle.
- Notes timeline.
- Attachment list.

### Platform Support Page

Route: `/platform/support`

Functions:

- Let platform admins triage support tickets across all companies.
- Show company context for each ticket.
- Manage status, priority, category, assignee, and internal notes.

Interfaces needed:

- Cross-company ticket table.
- Company column.
- Platform filters.
- Ticket detail panel.
- Internal notes section.
- Company context display.

## WhatsApp Admin Page

Route: `/admin/whatsapp`

Functions:

- Configure WhatsApp provider settings.
- Support sandbox provider first.
- Manage approved template registry.
- Look up and update consent.
- Send approved template messages.
- Show message history and delivery/read/failure statuses.

Interfaces needed:

- Provider configuration panel.
- Provider selector.
- Enabled toggle.
- Sandbox toggle/status.
- Sender/phone number ID inputs.
- Webhook token input.
- Default language selector.
- Template table.
- Template create/edit form.
- Template key input.
- Category selector.
- Language selector.
- Provider template name input.
- Body preview textarea.
- Variables input.
- Approved toggle.
- Active toggle.
- Consent lookup by phone.
- Opt-in toggle.
- Consent source/notes fields.
- Send template form.
- Template selector.
- Variables editor.
- Message history table.
- Message status chips: queued, sent, delivered, read, failed, inbound.
- Failure reason display.

## Implementation Page

Route: `/admin/implementation`

Functions:

- Let `OWNER` and `HR_ADMIN` track onboarding readiness.
- Show setup checklist with auto-detected status and manual override.
- Recompute checklist status from tenant data.
- Add notes for blocked or review-required steps.
- Download CSV/XLSX import templates.
- Upload CSV/XLSX files.
- Preview imports before any data writes.
- Show valid/error row counts.
- Commit validated imports.
- Cancel uncommitted imports.

Checklist steps:

- Company profile.
- Departments.
- Branches/offices.
- Employees.
- Schedules.
- Holidays.
- Leave policy.
- Payroll rules.
- WhatsApp config.
- Reports.
- Support.

Import types:

- Employees.
- Departments.
- Branches/offices.
- Holidays.
- Payroll opening balances.

Interfaces needed:

- Readiness stat cards.
- Overall progress bar.
- Checklist table.
- Step name column.
- Auto status chip.
- Manual status selector.
- Effective status chip.
- Notes input.
- Save step action.
- Recompute button.
- Import type selector.
- CSV template download button.
- XLSX template download button.
- File upload button.
- Preview import button.
- Import batches table.
- Import type column.
- File name column.
- Status chip.
- Valid row count.
- Error row count.
- Created date.
- Commit action.
- Cancel action.
- Preview failed alert.
- Empty state when no imports exist.

Important states:

- `NOT_STARTED`.
- `NEEDS_REVIEW`.
- `COMPLETE`.
- `BLOCKED`.
- `VALIDATED`.
- `COMMITTED`.
- `FAILED`.
- `CANCELLED`.

## Platform Readiness Additions

Route: `/platform`

Functions:

- Show implementation readiness across tenant companies.
- Help platform admins identify blocked companies and review-required setup.
- Show last import activity.
- Show labor/payroll legal-review flags.

Interfaces needed:

- Implementation readiness table.
- Company name column.
- Readiness percentage column.
- Completed steps column.
- Needs-review count.
- Blocked count.
- Last import type/status.
- Legal-review flags.
- Status chips.
- Empty/error states.

## Required States Across New Pages

Every new interface should include:

- Loading state.
- Empty state.
- API error state.
- Validation error state.
- Disabled action state.
- Read-only/unauthorized state.
- Success feedback after save/commit/send.
- Arabic RTL layout.
- English LTR layout.
- Mobile-friendly layout.

## Design Constraints For Part 2

- Keep the app operational and information-dense.
- Prefer tables, filters, compact forms, dialogs, drawers, tabs, and status chips.
- Do not design marketing-style landing pages for admin workflows.
- Make legal/payroll assumptions visibly reviewable without blocking normal MVP workflows.
- Make import preview clearly separate from commit.
- Make WhatsApp sandbox/provider status clear so users do not mistake sandbox messages for production delivery.
- Make payroll locked states visibly read-only.
- Make office-attendance exceptions easy for HR to scan and resolve.
- Make platform readiness useful at a glance for implementation teams.
