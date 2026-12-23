# Palestinian Payroll Computation MVP

This sprint adds computation-only payroll for Palestinian pilot companies. It extends existing HorizonPS company settings, attendance, leave, holidays, reports, audit logs, React web, Prisma, and NestJS API patterns.

## Scope

- Monthly payroll periods and runs.
- Configurable company payroll rule sets and currency.
- Editable annual PIT brackets with effective dates.
- Attendance, manual timesheet, approved leave, holiday, absence, late-minute, and manual adjustment inputs.
- Snapshot-based payroll calculations, bilingual line labels, employee payslip self-service, and Excel exports.
- Workflow states: draft, calculated, reviewed, approved, locked.

## Explicit Limits

- No bank payments.
- No official tax filing.
- No government submission integration.
- No hardcoded final legal truth.
- Social security or statutory fund deductions are placeholders through manual deductions or future configurable rules.

## Calculation Assumptions

- Payroll runs are monthly by default.
- Currency is configured on the payroll rule set and snapshotted onto each run and payslip.
- ILS is seeded as the demo default because public Palestinian PIT references commonly express brackets in ILS.
- Working days exclude company weekend days and active observed company holidays.
- Approved leave on working days is paid and does not create an absence deduction.
- Manual time entries on a working day prevent absence deduction for that day.
- Absence deduction uses monthly salary divided by working days in the run period.
- Late deduction uses the absence daily rate divided by the employee agreed daily minutes.
- PIT brackets are annual and prorated monthly by calculating annual tax on monthly taxable gross times 12, then dividing by 12.

## Legal Review

Seeded payroll values are configurable assumptions and must be reviewed before production reliance. Reference context:

- Palestinian Labour Law No. 7 of 2000: https://faolex.fao.org/docs/pdf/pal228232E.pdf
- PwC Palestinian territories personal income tax summary: https://taxsummaries.pwc.com/palestinian-territories/individual/taxes-on-personal-income

## Implementation Notes

- Backend module: `apps/api/src/modules/payroll`.
- Admin web page: `/admin/payroll`.
- Employee self-service page: `/app/payslips`.
- Prisma models include payroll periods, runs, employee snapshots, line items, payslips, rule sets, tax brackets, and adjustments.
- All admin payroll endpoints require `OWNER` or `HR_ADMIN`.
- Employees can only read their own payslips.
- Tenant isolation is enforced with `companyId` on every payroll query and mutation.
- Approved or locked runs cannot be recalculated or adjusted; corrections should be made through a later adjustment/correction run.

## AI Implementation Checklist

- Run `npm run prisma:validate -w @horizonps/api`.
- Run `npm run prisma:generate -w @horizonps/api` after schema changes.
- Run `npm run lint -w @horizonps/api`.
- Run `npm run lint -w @horizonps/web`.
- Run `npm run check`.
- Manually QA creating a default rule set, creating a run, adding an adjustment, calculating, reviewing, approving, locking, exporting, and viewing an employee payslip.
