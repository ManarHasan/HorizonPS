# Sprint 4 Attendance Checklist

Sprint 4 makes attendance dependable for daily employee use and HR review.

## Employee Flow

- [ ] Employee-linked users can check in once per day.
- [ ] Duplicate check-in is rejected.
- [ ] Checkout requires an existing check-in.
- [ ] Duplicate checkout is rejected.
- [ ] Worked hours are calculated after checkout.
- [ ] Late minutes are calculated from company start time and grace period.
- [ ] Employee dashboard shows today status and recent history.
- [ ] Employee can open a monthly manual timesheet when company setting is enabled.
- [ ] Employee can add multiple work entries to one day.
- [ ] Employee can add an optional break inside each work entry.
- [ ] Employee cannot save overlapping work periods.
- [ ] Daily logged time is compared with agreed daily hours.
- [ ] Manual timesheet actions are hidden/disabled when the company setting is disabled.

## Dashboard

- [ ] HR/owner dashboard shows complete daily attendance.
- [ ] Dashboard includes virtual absent/weekend/on-leave rows.
- [ ] Dashboard supports date, department, branch, status, and search filters.
- [ ] Dashboard includes summary counts by status.
- [ ] Manager dashboard is scoped to direct reports.

## Corrections

- [ ] Owner/HR can correct existing attendance records.
- [ ] Owner/HR can create correction records for missing employee/date rows.
- [ ] Correction reason is required.
- [ ] Corrections store before/after audit data.
- [ ] Corrected rows show correction state in the dashboard.

## History

- [ ] Employees can view only their own attendance history.
- [ ] Owner/HR can view employee attendance history.
- [ ] Managers can view direct-report attendance history only.
- [ ] History uses virtual rows for missing days.

## Manual QA

- [ ] Check in and check out as employee.
- [ ] Try duplicate check-in and duplicate checkout.
- [ ] View own attendance history.
- [ ] View HR dashboard for a selected date.
- [ ] Filter by department, branch, status, and search.
- [ ] Apply correction with reason.
- [ ] Confirm manager sees only assigned employees.
- [ ] Enable manual timesheets in company settings.
- [ ] Set agreed daily hours on an employee.
- [ ] Add multiple manual entries to one day.
- [ ] Try overlapping manual entries and confirm validation error.
- [ ] Disable manual timesheets and confirm saves are blocked.

## Automated Checks

- [ ] `npm run check` passes.
- [ ] Attendance status engine tests pass.
- [ ] Manual timesheet net-minute, break, and overlap validation tests pass.
- [ ] Virtual row tests pass.
- [ ] Sprint 2 and Sprint 3 regression tests still pass.
