# Palestinian Pilot Handoff Notes

## Required Pilot Checks

- Run the implementation checklist recompute for the pilot company.
- Confirm all steps are `COMPLETE` or have an explicit manual status and note.
- Import departments, branches/offices, employees, holidays, and payroll opening balances through preview/commit.
- Confirm Arabic and English UI switching still works across admin, employee, payroll, reports, support, WhatsApp, and implementation pages.
- Confirm tenant isolation by using only company-scoped admin users for setup.
- Run `npm run check` before pilot handoff.

## Known Limits

- Payroll remains computation-only.
- Palestinian labor/payroll defaults are not legal advice.
- WhatsApp production providers require deployment-specific credentials and review.
- Import templates validate operational fields but do not replace human HR review.
- Checklist status can be manually overridden, so platform handoff should review notes before launch approval.

## Recommended Pilot Smoke Test

1. Log in as owner or HR admin.
2. Open Admin > Implementation.
3. Download and preview each import template with a small valid file.
4. Commit a validated import batch.
5. Recompute checklist status.
6. Review platform readiness from the platform admin account.
7. Switch company language to Arabic and verify RTL layout on the implementation page.
8. Switch back to English and confirm persisted language behavior.
