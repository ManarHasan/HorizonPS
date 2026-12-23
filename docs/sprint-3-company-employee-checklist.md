# Sprint 3 Company Setup And Employee Core Checklist

Sprint 3 makes company setup and employee management usable without database edits.

## Company Settings

- [ ] Owner/HR can update company name, language, timezone, working days, weekend days, work start/end time, and grace period.
- [ ] Company settings validate time format and grace period.
- [ ] Company settings changes create audit logs.
- [ ] Manager/employee cannot update company settings.

## Departments

- [ ] Owner/HR can create departments.
- [ ] Owner/HR can assign a manager to a department.
- [ ] Owner/HR can archive departments.
- [ ] Managers can list departments.
- [ ] Archived departments remain in history and are not hard-deleted.
- [ ] Department changes create audit logs.

## Branches

- [ ] Owner/HR can create branches.
- [ ] Owner/HR can edit branch city/address.
- [ ] Owner/HR can archive branches.
- [ ] Managers can list branches.
- [ ] Archived branches remain in history and are not hard-deleted.
- [ ] Branch changes create audit logs.

## Employees

- [ ] Owner/HR can create employees.
- [ ] Owner/HR can edit core employee fields and emergency contact.
- [ ] Owner/HR can deactivate employees.
- [ ] Owner/HR can optionally invite an employee to create a login account.
- [ ] Employee emails are normalized to lowercase.
- [ ] Employee directory supports search and key filters.
- [ ] Manager employee list remains scoped to direct reports.
- [ ] Employee self-service profile hides salary and sensitive admin-only fields.
- [ ] Employee changes create audit logs.

## Manual QA

- [ ] Configure company profile and schedule.
- [ ] Create departments and branches.
- [ ] Archive a department and branch.
- [ ] Create employee with department, branch, manager, and emergency contact.
- [ ] Edit employee details.
- [ ] Deactivate employee.
- [ ] Invite employee and confirm a dev invite link is returned.
- [ ] Log in as employee and view self-service profile.

## Automated Checks

- [ ] `npm run check` passes.
- [ ] Company/org helper tests pass.
- [ ] Employee access helper tests pass.
- [ ] Sprint 2 auth tests still pass.
