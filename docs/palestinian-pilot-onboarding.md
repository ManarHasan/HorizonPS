# Palestinian Pilot Onboarding

This guide covers the Sprint 7 onboarding flow for a Palestinian HorizonPS pilot company. The goal is to complete setup without direct database edits.

## Setup Checklist

Use **Admin > Implementation** to recompute and review the company checklist:

- Company profile: company name, language, timezone, workday settings.
- Departments: active departments loaded manually or by import.
- Branches/offices: active branch records, with at least one physical office for office attendance.
- Employees: active employee profiles with email, job title, start date, and optional salary.
- Schedules: company working days, weekend days, start/end times, and grace period.
- Holidays: active observed Palestinian/company holidays for the current year.
- Leave policy: leave types and labor-policy assumptions reviewed by HR/legal.
- Payroll rules: rule set, currency, and PIT bracket assumptions reviewed by HR/legal.
- WhatsApp config: sandbox/provider config plus approved active templates.
- Reports: saved reports for pilot operations.
- Support: a support channel or implementation support ticket confirmed.

Automatic status is calculated from tenant data. Manual status and notes are available for HR/platform exceptions such as legal review, blocked data collection, or pilot sign-off.

## Imports

Use the import helper in **Admin > Implementation**:

1. Download the CSV or XLSX template for the import type.
2. Fill the template without renaming headers.
3. Upload the file and run preview.
4. Review valid and error counts.
5. Fix invalid rows if needed, then upload again.
6. Commit only a `VALIDATED` batch.

Supported imports:

- Employees
- Departments
- Branches/offices
- Holidays
- Payroll opening balances

Preview never writes data. Commit writes only rows that passed validation and records an immutable import batch history.

## Legal And Payroll Review

Palestinian labor-law, holiday, payroll, and PIT values are configurable assumptions. They must be reviewed by qualified HR/legal/payroll advisors before production reliance.

Sprint 7 does not add bank payments, official tax filing, government submission integration, or production WhatsApp credential hardening.
