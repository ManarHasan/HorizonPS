import { HolidayType, LegalReviewStatus } from "@prisma/client";

export function dateOnly(year: number, month: number, day: number) {
  return new Date(year, month - 1, day);
}

export function palestinianLaborPolicyDefaults(company: { id: string; weekendDays: number[] }) {
  return {
    companyId: company.id,
    effectiveFrom: dateOnly(2026, 1, 1),
    weeklyHours: 45,
    defaultDailyMinutes: 480,
    weekendDays: company.weekendDays,
    annualLeaveDays: 14,
    sickLeavePaidDays: 14,
    sickLeaveHalfPaidDays: 14,
    holidaysPaid: true,
    excludeHolidaysFromLeave: true,
    ramadanNotes: "Configurable assumption: reduce daily working hours during Ramadan where required by company policy or legal review.",
    seasonalNotes: "Defaults are Palestinian HR assumptions for pilot setup and must be reviewed before production reliance.",
    legalReviewStatus: LegalReviewStatus.NEEDS_REVIEW,
    legalReviewNotes: "Review against Palestinian Labour Law No. 7 of 2000 and company-specific HR/legal advice."
  };
}

export function palestinianHolidayDefaults(year: number) {
  if (year !== 2026) return [];
  const sourceNotes = "Configurable Palestinian public-holiday assumption for 2026. Confirm official announcements before production reliance.";
  return [
    { date: dateOnly(2026, 1, 1), year, nameEn: "New Year's Day", nameAr: "رأس السنة الميلادية", type: HolidayType.PUBLIC, observed: true, optional: false, active: true, sourceNotes },
    { date: dateOnly(2026, 1, 7), year, nameEn: "Orthodox Christmas", nameAr: "عيد الميلاد الشرقي", type: HolidayType.RELIGIOUS, observed: true, optional: true, active: true, sourceNotes },
    { date: dateOnly(2026, 1, 16), year, nameEn: "The Prophet's Ascension", nameAr: "الإسراء والمعراج", type: HolidayType.RELIGIOUS, observed: true, optional: false, active: true, sourceNotes },
    { date: dateOnly(2026, 3, 19), year, nameEn: "Eid al-Fitr Holiday", nameAr: "عطلة عيد الفطر", type: HolidayType.RELIGIOUS, observed: true, optional: false, active: true, sourceNotes },
    { date: dateOnly(2026, 3, 20), year, nameEn: "Eid al-Fitr", nameAr: "عيد الفطر", type: HolidayType.RELIGIOUS, observed: true, optional: false, active: true, sourceNotes },
    { date: dateOnly(2026, 3, 21), year, nameEn: "Eid al-Fitr Holiday", nameAr: "عطلة عيد الفطر", type: HolidayType.RELIGIOUS, observed: true, optional: false, active: true, sourceNotes },
    { date: dateOnly(2026, 3, 22), year, nameEn: "Eid al-Fitr Holiday", nameAr: "عطلة عيد الفطر", type: HolidayType.RELIGIOUS, observed: true, optional: false, active: true, sourceNotes },
    { date: dateOnly(2026, 5, 1), year, nameEn: "Labour Day", nameAr: "عيد العمال", type: HolidayType.PUBLIC, observed: true, optional: false, active: true, sourceNotes },
    { date: dateOnly(2026, 5, 26), year, nameEn: "Eid al-Adha Holiday", nameAr: "عطلة عيد الأضحى", type: HolidayType.RELIGIOUS, observed: true, optional: false, active: true, sourceNotes },
    { date: dateOnly(2026, 5, 27), year, nameEn: "Eid al-Adha", nameAr: "عيد الأضحى", type: HolidayType.RELIGIOUS, observed: true, optional: false, active: true, sourceNotes },
    { date: dateOnly(2026, 5, 28), year, nameEn: "Eid al-Adha Holiday", nameAr: "عطلة عيد الأضحى", type: HolidayType.RELIGIOUS, observed: true, optional: false, active: true, sourceNotes },
    { date: dateOnly(2026, 5, 29), year, nameEn: "Eid al-Adha Holiday", nameAr: "عطلة عيد الأضحى", type: HolidayType.RELIGIOUS, observed: true, optional: false, active: true, sourceNotes },
    { date: dateOnly(2026, 5, 30), year, nameEn: "Eid al-Adha Holiday", nameAr: "عطلة عيد الأضحى", type: HolidayType.RELIGIOUS, observed: true, optional: false, active: true, sourceNotes },
    { date: dateOnly(2026, 6, 16), year, nameEn: "Islamic New Year", nameAr: "رأس السنة الهجرية", type: HolidayType.RELIGIOUS, observed: true, optional: false, active: true, sourceNotes },
    { date: dateOnly(2026, 8, 25), year, nameEn: "The Prophet's Birthday", nameAr: "المولد النبوي", type: HolidayType.RELIGIOUS, observed: true, optional: false, active: true, sourceNotes },
    { date: dateOnly(2026, 11, 15), year, nameEn: "Independence Day", nameAr: "يوم الاستقلال", type: HolidayType.PUBLIC, observed: true, optional: false, active: true, sourceNotes },
    { date: dateOnly(2026, 12, 25), year, nameEn: "Christmas Day", nameAr: "عيد الميلاد الغربي", type: HolidayType.RELIGIOUS, observed: true, optional: true, active: true, sourceNotes }
  ];
}
