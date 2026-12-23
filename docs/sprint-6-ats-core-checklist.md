# Sprint 6 ATS Core Checklist

Sprint 6 makes job publishing and candidate pipeline management usable for company hiring teams.

## Jobs

- [ ] Owner/HR can create jobs.
- [ ] Owner/HR can edit jobs.
- [ ] Owner/HR can publish jobs.
- [ ] Owner/HR can close jobs.
- [ ] Owner/HR can duplicate jobs.
- [ ] Jobs can include screening questions.
- [ ] Published jobs expose public application links.
- [ ] Public job list only shows published jobs.
- [ ] Closed/draft jobs cannot receive public applications.

## Applications

- [ ] Public application form captures candidate profile fields.
- [ ] Public application form captures screening answers.
- [ ] Public application form accepts an optional CV upload.
- [ ] Duplicate applications with the same email for the same job are blocked.
- [ ] Candidate and screening answer records are created together.
- [ ] CV upload creates a private file metadata record.

## Candidate Pipeline

- [ ] Candidate list supports search, job filter, and stage filter.
- [ ] Candidate detail shows profile, screening answers, notes, AI review, and stage history data.
- [ ] HR/managers can move candidates through pipeline stages.
- [ ] Candidate notes store author and timestamp.
- [ ] Rejection requires a structured reason.
- [ ] Owner/HR can hire a candidate into an employee record.
- [ ] Hiring is idempotent and avoids duplicate employee records by company email.
- [ ] Managers only see candidates for departments they manage.

## Automated Checks

- [ ] Job and candidate DTO/type checks pass.
- [ ] Existing auth, attendance, leave, and report tests still pass.
- [ ] `npm run check` passes.

## Manual QA

- [ ] Create, edit, publish, close, and duplicate a job.
- [ ] Add screening questions to a job.
- [ ] Open the public application link.
- [ ] Submit an application with CV and answers.
- [ ] Try duplicate application with the same email.
- [ ] Filter candidates by search, job, and stage.
- [ ] Add a candidate note.
- [ ] Move candidate stages.
- [ ] Reject candidate with reason.
- [ ] Hire candidate and confirm employee record exists.
