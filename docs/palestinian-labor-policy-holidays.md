# Palestinian Labor Policy And Holiday Assumptions

Sprint 2 adds configurable labor-policy assumptions and company holiday calendars for Palestinian pilot tenants.

## Important Legal Review Note

The default values and seeded 2026 and 2027 holidays are implementation assumptions for pilot setup. They are not legal advice and must be reviewed by Palestinian HR/legal counsel before production reliance.

Reference context:

- Palestinian Labour Law No. 7 of 2000.
- Palestine Council of Ministers public-holiday guidance.
- Current payroll/tax context should be handled in the payroll sprint, not in this HR policy sprint.

## Labor Policy

Each company can maintain a current labor policy with:

- Effective date.
- Weekly hours and default daily minutes.
- Weekend days.
- Annual leave and sick leave assumption fields.
- Holiday treatment flags.
- Ramadan and seasonal notes.
- Legal-review status and notes.

The policy is informational and configurable in Sprint 2. It does not block attendance or leave calculations.

## Holidays

Company holidays are tenant-scoped records with:

- Date and year.
- English and Arabic names.
- Type: public, religious, company, or bank.
- Observed, optional, and active flags.
- Source notes.

The 2027 list follows the national table in Cabinet Decision No. 5 of 2025 (which covers 2026). 6 and 7 January 2027 were announced by the Cabinet; the other dates are expected ones. Islamic dates are Umm al-Qura estimates and can move by a day, so check them against each official announcement. Each holiday's source notes say which kind it is.

Holiday matching is date-only and tenant-scoped. Active observed holidays are excluded from leave-day calculations and appear as `HOLIDAY` in virtual attendance rows and monthly attendance reports.

Historical attendance records are not rewritten. If an attendance record already exists for a holiday date, the stored record remains the source of truth.
