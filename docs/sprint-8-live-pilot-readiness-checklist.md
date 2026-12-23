# Sprint 8 Live Pilot Readiness Checklist

Sprint 8 prepares the app for real pilot companies with notifications, safer private files, public endpoint throttling, backup validation, and operational documentation.

## In-App Notifications

- [ ] Users can list their own notifications.
- [ ] Users can mark selected notifications read.
- [ ] Users can mark all notifications read.
- [ ] Leave request submission notifies HR/owner and manager.
- [ ] Leave approval/rejection notifies the requesting employee.
- [ ] Candidate application notifies HR/owner and department manager.
- [ ] Candidate pipeline changes notify HR/owner.
- [ ] Missing checkout rows create employee notifications without daily duplication.

## WhatsApp Helpers

- [ ] Candidate profile exposes follow-up and interview WhatsApp links.
- [ ] Backend generates WhatsApp URLs without storing message content externally.
- [ ] English templates exist.
- [ ] Arabic templates exist.

## Security Hardening

- [ ] Public candidate application endpoint is rate limited.
- [ ] CV downloads use authenticated API endpoints.
- [ ] Wrong-tenant file access is rejected.
- [ ] Manager file access remains scoped to assigned candidates/employees.
- [ ] Employee file access is limited to own employee-owned files.

## Pilot Operations

- [ ] Backup validation script creates a non-empty Postgres dump.
- [ ] Restore rehearsal steps are documented.
- [ ] Basic monitoring checks are documented.
- [ ] Production logging guidance is documented.
- [ ] Known V1 limitations are documented.
- [ ] Pilot onboarding checklist is documented.
- [ ] Release checklist is documented.

## Definition Of Done

- [ ] Pilot companies can receive operational notifications.
- [ ] Private files are not exposed through raw storage URLs.
- [ ] Public candidate submission has abuse protection.
- [ ] Backups and restore rehearsal are documented and testable.
- [ ] Sprint 8 automated checks pass under `npm run check`.
