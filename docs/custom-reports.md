# Custom Reports MVP

Sprint 5 adds company-shared custom reports for `OWNER` and `HR_ADMIN` users.

## Behavior

- Saved report definitions belong to one company and are shared across that company's owner/HR users.
- Managers and employees cannot access custom report endpoints in Sprint 5.
- Each report uses a fixed template with server-validated columns.
- Filters, selected columns, sort metadata, and language are stored as JSON for template flexibility.
- Existing quick attendance and leave report endpoints remain backward compatible.

## Templates

- `ATTENDANCE`: attendance rows with status, office validation, manual hours, late minutes, and correction fields.
- `LATENESS_ABSENCE`: attendance exceptions, missing checkout, absence, lateness, and office exceptions.
- `LEAVE_BALANCE`: employee leave usage and remaining balance.
- `PAYROLL_SUMMARY`: payroll snapshot rows from calculated/reviewed/approved/locked payroll runs.
- `EMPLOYEE_DIRECTORY`: employee profile directory with department, branch, manager, and status.
- `HOLIDAY_IMPACT`: holiday dates with active employee count and holiday attendance row counts.

## API

- `GET /api/v1/reports/templates`
- `GET /api/v1/reports/definitions`
- `POST /api/v1/reports/definitions`
- `GET /api/v1/reports/definitions/:id`
- `PATCH /api/v1/reports/definitions/:id`
- `PATCH /api/v1/reports/definitions/:id/archive`
- `POST /api/v1/reports/definitions/:id/run`
- `GET /api/v1/reports/definitions/:id/export`

## Excel Export

Exports use the saved report language to choose English or Arabic headers. Only selected columns are exported, in the saved order. Enum/code values remain unchanged in raw rows.

## QA Checklist

- Create and run an attendance exceptions report.
- Create and export an Arabic employee directory report.
- Archive a report and verify it disappears from the saved list.
- Verify a report cannot select unsupported columns.
- Verify payroll reports use payroll snapshots and do not recalculate payroll.
