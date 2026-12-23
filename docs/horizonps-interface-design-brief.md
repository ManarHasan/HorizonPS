# HorizonPS Interface Design Brief

This document describes the HorizonPS web app for an AI interface designer. It focuses on what each page does functionally and which interfaces are needed. It does not prescribe visual style, code, database design, or implementation details.

## Product Overview

HorizonPS is a multi-tenant HRMS and ATS web app for small and medium companies. It combines employee self-service, company HR administration, applicant tracking, local/private AI candidate review, reporting, and a lightweight platform admin area.

The app has four main surfaces:

- Public candidate pages for job discovery and job applications.
- Employee portal for personal HR tasks.
- Company admin panel for owners, HR admins, and managers.
- Platform admin panel for system operators.

Primary roles:

- `PLATFORM_ADMIN`: manages tenant companies and system-level health.
- `OWNER`: full company admin access.
- `HR_ADMIN`: company HR admin access.
- `MANAGER`: scoped access to assigned employees/candidates.
- `EMPLOYEE`: self-service access only.

## Global App Shell

Needed for authenticated pages.

Functions:

- Show current product name.
- Show signed-in user name and role.
- Provide role-aware navigation.
- Provide notification bell with unread count.
- Open notification menu.
- Let user mark notifications read.
- Provide logout action.

Interfaces needed:

- Fixed/top header.
- Persistent side navigation.
- Notification popover/dropdown.
- User identity/role display.
- Logout icon/action.
- Responsive mobile navigation variant.

Navigation items:

- My Dashboard.
- My Timesheet.
- Company Admin.
- Employees.
- Attendance.
- Timesheets.
- Leave.
- Reports.
- Jobs.
- Candidates.
- Settings.
- Platform Admin.
- Public Jobs link.

## Authentication Pages

### Login Page

Route: `/login`

Functions:

- Let users sign in with email and password.
- Show login errors.
- Link to forgot password.
- Support all app roles through the same login page.

Interfaces needed:

- Login form.
- Email input.
- Password input.
- Submit button.
- Error alert.
- Forgot password link.

### Forgot Password Page

Route: `/forgot-password`

Functions:

- Let a user request a password reset link by email.
- Show success/error feedback.

Interfaces needed:

- Email input.
- Submit button.
- Confirmation alert.
- Error alert.

### Reset Password Page

Route: `/reset-password/:token`

Functions:

- Let a user set a new password using a reset token.
- Show success/error feedback.

Interfaces needed:

- New password input.
- Submit button.
- Success alert.
- Error alert.

### Accept Invite Page

Route: `/accept-invite/:token`

Functions:

- Let invited users activate their account.
- Let users create their password.
- Show success/error feedback.

Interfaces needed:

- Password creation form.
- Submit button.
- Success alert.
- Error alert.

### Unauthorized Page

Route: `/unauthorized`

Functions:

- Inform users they do not have permission for the requested page.
- Provide a path back to their dashboard.

Interfaces needed:

- Permission message.
- Dashboard navigation button.

## Public Candidate Pages

### Public Jobs Page

Route: `/jobs`

Functions:

- Show all published jobs across companies.
- Let visitors inspect job basics.
- Let visitors start an application.

Interfaces needed:

- Public job list.
- Job cards or table rows.
- Company name.
- Job title.
- Location.
- Job type.
- Published/open status indicator.
- Apply button.
- Empty state when there are no public jobs.

### Public Job Application Page

Route: `/jobs/:slug/apply`

Functions:

- Show job details.
- Collect candidate application information.
- Upload CV.
- Collect screening question answers.
- Submit application.
- Show duplicate application, validation, and success states.

Interfaces needed:

- Job summary header.
- Candidate form.
- Full name input.
- Email input.
- Phone input.
- City input.
- LinkedIn URL input.
- GitHub URL input.
- Portfolio URL input.
- Expected salary input.
- Availability/notice period input.
- CV upload control.
- Dynamic screening question inputs.
- Submit button.
- Success confirmation.
- Error/validation alerts.

## Employee Portal

### My Dashboard

Route: `/app`

Functions:

- Show employee self-service overview.
- Show leave balance.
- Show leave request count.
- Show current role.
- Let employee check in.
- Let employee check out.
- Link to monthly timesheet.
- Show today’s attendance status.
- Show recent attendance history.
- Show safe employee profile details.

Interfaces needed:

- Summary stat cards.
- Check-in button.
- Check-out button.
- Monthly timesheet link/button.
- Today attendance status.
- Recent attendance list.
- Profile details panel.

### My Timesheet

Route: `/app/timesheet`

Functions:

- Let employee view a monthly timesheet.
- Let employee manually add multiple daily work entries if enabled.
- Let employee enter work start/end time.
- Let employee enter break start/end time.
- Let employee enter comments.
- Prevent overlapping time entries.
- Show target hours, logged hours, and balance per day.
- Show daily status: weekend, on leave, absent, present.
- Save each day independently.

Interfaces needed:

- Month selector.
- Monthly table with one row per day.
- Date and day name columns.
- Status indicator.
- Target hours column.
- Logged hours column.
- Balance column.
- Repeatable time-entry editor per day.
- Add entry button.
- Remove entry button.
- Save day button.
- Disabled/unavailable state when manual timesheet is off.
- Validation/error alert per failed save.

## Company Admin Panel

### Company Admin Dashboard

Route: `/admin`

Functions:

- Give owners/HR/managers a high-level operational overview.
- Surface areas that need attention.
- Link users toward employee, attendance, leave, reports, jobs, candidates, and settings workflows.

Interfaces needed:

- Summary stat cards.
- Operational focus panel.
- Quick links or action shortcuts.

### Employees Page

Route: `/admin/employees`

Functions:

- List employees.
- Search employees.
- Create employee records.
- Edit employee records.
- Deactivate employees.
- Invite employees to create user accounts.
- Assign department, branch, and manager.
- Set agreed daily work hours.
- Store emergency contact details.

Interfaces needed:

- Employee directory table.
- Search input.
- Add employee button.
- Edit employee action.
- Deactivate action.
- Invite action.
- Employee create/edit modal.
- Name input.
- Email input.
- Phone input.
- Job title input.
- Start date input.
- Agreed daily hours input.
- Department selector.
- Branch selector.
- Manager selector.
- Emergency contact inputs.
- Status indicator.

### Attendance Page

Route: `/admin/attendance`

Functions:

- Show daily attendance dashboard for company or manager scope.
- Filter by date.
- Filter by status.
- Filter by department.
- Filter by branch.
- Search employees.
- Show attendance summary counts.
- Show attendance records and virtual rows.
- Show manual timesheet totals beside clock attendance.
- Allow HR/owner to correct attendance with required reason.

Interfaces needed:

- Attendance status summary cards.
- Date filter.
- Status filter.
- Department filter.
- Branch filter.
- Search input.
- Attendance table.
- Employee column.
- Department column.
- Branch column.
- Status column.
- Check-in column.
- Check-out column.
- Worked hours column.
- Manual logged time column.
- Correction flag/indicator.
- Correction dialog.
- Check-in datetime input.
- Check-out datetime input.
- Required correction reason input.
- Save correction button.

### Admin Timesheets Page

Route: `/admin/timesheets`

Functions:

- Let HR/owner view employee monthly timesheets.
- Let HR/owner edit employee timesheets when manual timesheets are enabled.
- Let managers view scoped direct-report timesheets.
- Compare logged time against agreed hours.

Interfaces needed:

- Month selector.
- Employee selector.
- Monthly timesheet table.
- Editable daily entries for permitted users.
- Read-only state for managers or disabled mode.
- Save day actions.
- Target/logged/balance indicators.

### Leave Page

Route: `/admin/leave`

Functions:

- Let employees submit leave requests.
- Let HR/owner manage leave types.
- Let HR/owner view and adjust leave balances.
- Let managers/HR/owner approve or reject leave requests.
- Require rejection reason.
- Require adjustment reason.
- Show request status.

Interfaces needed:

- Leave request form.
- Leave type selector.
- Start date input.
- End date input.
- Reason input.
- Submit button.
- Leave types management panel.
- Add leave type form.
- Affects balance checkbox.
- Annual days input.
- Requires attachment checkbox.
- Leave balances table.
- Balance adjustment dialog.
- Leave requests table.
- Approve action.
- Reject action.
- Rejection dialog.
- Status chips.

### Reports Page

Route: `/admin/reports`

Functions:

- Show monthly attendance report.
- Export attendance report to XLSX.
- Show leave usage report.
- Export leave report to XLSX.
- Filter attendance report by month.
- Filter leave report by year.

Interfaces needed:

- Attendance report panel.
- Month selector.
- Export XLSX button.
- Attendance report table.
- Leave report panel.
- Year selector.
- Export XLSX button.
- Leave report table.

Attendance report table should show:

- Date.
- Employee.
- Status.
- Worked hours.
- Manual logged hours.
- Late minutes.
- Corrected yes/no.

Leave report table should show:

- Employee.
- Department.
- Used balance.
- Non-balance leave.
- Pending leave.
- Remaining balance.

### Jobs Page

Route: `/admin/jobs`

Functions:

- List jobs.
- Create jobs.
- Edit jobs.
- Duplicate jobs.
- Publish draft jobs.
- Close published jobs.
- Copy public application link.
- Manage screening questions.
- Show candidate count per job.

Interfaces needed:

- Jobs table.
- Add job button.
- Job create/edit modal.
- Title input.
- Department selector.
- Location input.
- Job type input.
- Description textarea.
- Requirements textarea.
- Screening questions editor.
- Required question toggle.
- Save job button.
- Status chips.
- Publish action.
- Close action.
- Duplicate action.
- Copy public link action.
- Candidate count column.

### Candidates Page

Route: `/admin/candidates`

Functions:

- List candidates.
- Filter candidates by search.
- Filter by pipeline stage.
- Filter by job.
- Show candidate stage.
- Show note count.
- Show latest AI score.
- Open candidate detail.

Interfaces needed:

- Pipeline filters panel.
- Search input.
- Stage selector.
- Job selector.
- Candidates table.
- Name column.
- Email column.
- Job column.
- Stage chip.
- Notes count column.
- AI score column.
- Open/detail action.

### Candidate Detail Page

Route: `/admin/candidates/:id`

Functions:

- Show candidate profile.
- Download private CV through authorized endpoint.
- Generate WhatsApp follow-up link.
- Generate WhatsApp interview link.
- Move candidate through pipeline stages.
- Reject candidate with reason.
- Hire candidate and convert to employee.
- Show screening answers.
- Show AI review.
- Regenerate AI review.
- Hide/unhide AI review.
- Edit AI summary.
- Add notes.
- Show existing notes.
- Show fallback/error note when local AI is unavailable or review fails.

Interfaces needed:

- Candidate profile panel.
- Stage/status chip.
- Contact details.
- Job applied for.
- Candidate links.
- Download CV button.
- WhatsApp follow-up button.
- WhatsApp interview button.
- Pipeline stage selector.
- Hire candidate button.
- Reject with reason button.
- Rejection dialog.
- Screening answers table.
- AI review panel.
- Score display.
- AI status chip.
- Summary text.
- Explanation text.
- Skill list.
- Neutral red flag list.
- Interview questions list.
- Regenerate AI button.
- Edit summary dialog.
- Hide/unhide button.
- Notes form.
- Notes list with author/date.

### Settings Page

Route: `/admin/settings`

Functions:

- Manage company profile.
- Manage company language and timezone.
- Manage working schedule.
- Enable/disable manual monthly timesheets.
- Manage departments.
- Assign department managers.
- Archive departments.
- Manage branches.
- Archive branches.

Interfaces needed:

- Company profile/settings form.
- Company name input.
- Main language input or selector.
- Timezone input or selector.
- Start time input.
- End time input.
- Grace period input.
- Working days selector.
- Weekend days selector.
- Manual timesheet toggle.
- Save settings button.
- Departments panel.
- Add department form.
- Department manager selector.
- Departments table.
- Archive department action.
- Branches panel.
- Add branch form.
- City input.
- Address input.
- Branches table.
- Archive branch action.

## Platform Admin Panel

### Platform Admin Page

Route: `/platform`

Functions:

- Show platform-level tenant overview.
- Show counts for companies, users, candidates, jobs, and AI status.
- List tenant companies.
- Show tenant metadata.
- Support platform-only operational review.

Interfaces needed:

- Platform stat cards.
- Tenant companies table.
- Company name column.
- Status column.
- Timezone column.
- Language column.
- System health indicators.
- Empty/error states.

## Notifications

Functions:

- Notify users of leave submissions.
- Notify employees of leave decisions.
- Notify HR/managers of candidate applications.
- Notify HR/owners of candidate pipeline updates.
- Notify employees of missing checkout.
- Let users mark notifications read.

Interfaces needed:

- Notification bell.
- Unread count.
- Notification dropdown.
- Notification item title.
- Notification item body.
- Timestamp.
- Read/unread state.
- Mark all read action.
- Click-through to related page.

## Required States Across The App

Every designed interface should include these states where relevant:

- Loading.
- Empty.
- Validation error.
- API error.
- Success confirmation.
- Disabled action.
- Unauthorized access.
- Read-only role access.
- Mobile layout.
- RTL-ready layout.

## Design Constraints For A UI Generator

- This is an operational SaaS application, not a marketing website.
- Prioritize dense, scannable, work-focused layouts.
- Tables, filters, forms, dialogs, and status indicators are core UI patterns.
- Use clear role-based navigation.
- Avoid decorative layouts that reduce information density.
- Public job pages may be more candidate-friendly, but still should be direct and form-focused.
- AI review must appear advisory, not as an automated decision.
- Protected/private files must be represented as authorized download actions, not public URLs.
- Manual timesheet editing must clearly show target hours, logged hours, balance, and validation errors.
