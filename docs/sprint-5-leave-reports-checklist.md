# Sprint 5 Leave And Reports Checklist

Sprint 5 completes leave operations and practical monthly HR exports.

## Leave Types

- [ ] Owner/HR can create leave types.
- [ ] Owner/HR can update leave types.
- [ ] Leave types can affect balance or be non-balance leave.
- [ ] Leave types can store default annual days and attachment requirement metadata.

## Leave Requests

- [ ] Employees can submit leave requests.
- [ ] Leave days exclude company weekend days.
- [ ] Start date after end date is rejected.
- [ ] Employees can view their own leave requests.
- [ ] Owner/HR can view all company leave requests.
- [ ] Managers can view direct-report leave requests.

## Approvals And Balances

- [ ] Owner/HR can approve or reject requests.
- [ ] Managers can approve or reject direct-report requests only.
- [ ] Rejection requires a reason.
- [ ] First approval of balance-affecting leave deducts balance.
- [ ] Non-balance leave does not deduct balance.
- [ ] Owner/HR can manually adjust leave balance with an audit reason.
- [ ] Sensitive leave and balance actions create audit logs.

## Reports

- [ ] Monthly attendance report shows status, worked hours, manual hours, late minutes, and correction state.
- [ ] Leave usage report shows used balance leave, non-balance leave, pending days, and remaining balance.
- [ ] Attendance report exports to `.xlsx`.
- [ ] Leave usage report exports to `.xlsx`.
- [ ] Report endpoints are owner/HR only.

## Manual QA

- [ ] Create annual leave and sick leave types.
- [ ] Submit leave as an employee.
- [ ] Approve leave as manager or HR.
- [ ] Reject leave with a reason.
- [ ] Confirm leave balance before and after approval.
- [ ] Apply a manual leave balance adjustment.
- [ ] Generate attendance and leave reports.
- [ ] Export both reports and open the workbooks.

## Automated Checks

- [ ] Leave day calculation tests pass.
- [ ] Manager scope tests pass.
- [ ] Balance deduction tests pass.
- [ ] `npm run check` passes.
