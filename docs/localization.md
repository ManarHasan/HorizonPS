# Localization Implementation Notes

HorizonPS supports English and Arabic in the React web app. Sprint 1 uses the existing `Company.language` field as the company-wide source of truth.

## Supported Languages

- `en`: English, left-to-right.
- `ar`: Arabic, right-to-left.

Invalid or missing language values fall back to English.

## Web Conventions

- Translation dictionaries live in `apps/web/src/i18n/locales`.
- Shared language helpers live in `apps/web/src/i18n/types.ts`.
- Use `useTranslation()` from `react-i18next` for UI copy.
- Use `useEnumLabel()` for enum/status values so API values remain unchanged while labels are localized.
- Do not translate database-owned free text such as employee names, department names, job titles, candidate notes, or custom leave type names.
- Add every new key to both English and Arabic dictionaries in the same change.

## Direction And Theme

- The app sets `html lang` and `html dir` from the normalized company language.
- `createAppTheme(direction, mode)` builds the MUI theme for `ltr` or `rtl`, in light or dark mode.
- The RTL path uses Emotion cache plus `stylis-plugin-rtl`.

## Backend Messages

- Backend data contracts stay language-neutral in Sprint 1.
- WhatsApp helper templates live in `apps/api/src/modules/notifications/message-templates.ts`.
- API-localized behavior should use explicit language parameters until a later sprint adds request-locale negotiation.
