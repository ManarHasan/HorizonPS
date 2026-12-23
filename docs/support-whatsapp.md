# Local Support And WhatsApp MVP

Sprint 6 adds tenant support tickets and a WhatsApp Business API-ready messaging layer with a sandbox provider.

## Support

- Employees, managers, owners, and HR admins can create support tickets.
- Requesters can view their own tickets and public notes.
- Tenant owners/HR admins can manage company tickets, update status/priority/category, and add internal notes.
- Platform admins can triage tickets across companies.
- Ticket changes create audit logs and in-app notifications.

## WhatsApp

- Sprint 6 uses a provider abstraction with a sandbox adapter.
- The sandbox adapter returns deterministic provider message IDs and supports webhook tests.
- Production Meta/Twilio/360dialog credentials are intentionally deferred.
- Outbound messages require approved active templates.
- Recipient consent is required unless support opt-in is captured during the send action.
- Webhooks update message status using normalized statuses: queued, sent, delivered, read, failed, inbound.

## QA Checklist

- Create a support ticket from `/app/support`.
- Manage company tickets from `/admin/support`.
- Triage tickets as platform admin from `/platform/support`.
- Configure WhatsApp sandbox settings from `/admin/whatsapp`.
- Opt in a phone number, send an approved sandbox template, and post a sandbox webhook status update.
- Confirm existing `/notifications/whatsapp-link` helper links still work as fallback.
