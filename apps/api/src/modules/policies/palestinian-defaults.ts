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
  if (year === 2027) return holidays2027();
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

// Follows the national table in Cabinet Decision No. 5 of 2025 (Official Gazette 234), which covers 2026.
// Islamic dates use the Umm al-Qura calendar, like the 2026 list, unless the Cabinet has announced the day.
function holidays2027() {
  const year = 2027;
  const { PUBLIC, RELIGIOUS } = HolidayType;
  const announced = "Announced by the Palestinian Cabinet in December 2026 (session 141).";
  const expected = "Expected for 2027, based on the 2026 Cabinet decision. Confirm against the official 2027 list.";
  const moon = "Estimated for 2027 from the Umm al-Qura calendar. May move by a day with the moon sighting; confirm the official announcement.";
  const holiday = (month: number, day: number, nameEn: string, nameAr: string, type: HolidayType, sourceNotes: string, optional = false) =>
    ({ date: dateOnly(year, month, day), year, nameEn, nameAr, type, observed: true, optional, active: true, sourceNotes });
  return [
    holiday(1, 1, "New Year's Day", "رأس السنة الميلادية", PUBLIC, expected),
    holiday(1, 6, "The Prophet's Ascension", "الإسراء والمعراج", RELIGIOUS, announced),
    holiday(1, 7, "Orthodox Christmas", "عيد الميلاد الشرقي", RELIGIOUS, announced, true),
    holiday(3, 8, "International Women's Day", "يوم المرأة العالمي", PUBLIC, expected),
    holiday(3, 8, "Eid al-Fitr Holiday", "عطلة عيد الفطر", RELIGIOUS, moon),
    holiday(3, 9, "Eid al-Fitr", "عيد الفطر", RELIGIOUS, moon),
    holiday(3, 10, "Eid al-Fitr Holiday", "عطلة عيد الفطر", RELIGIOUS, moon),
    holiday(3, 11, "Eid al-Fitr Holiday", "عطلة عيد الفطر", RELIGIOUS, moon),
    holiday(5, 1, "Labour Day", "عيد العمال", PUBLIC, expected),
    holiday(5, 2, "Easter", "عيد الفصح المجيد", RELIGIOUS, expected, true),
    holiday(5, 15, "Eid al-Adha Holiday", "عطلة عيد الأضحى", RELIGIOUS, moon),
    holiday(5, 16, "Eid al-Adha", "عيد الأضحى", RELIGIOUS, moon),
    holiday(5, 17, "Eid al-Adha Holiday", "عطلة عيد الأضحى", RELIGIOUS, moon),
    holiday(5, 18, "Eid al-Adha Holiday", "عطلة عيد الأضحى", RELIGIOUS, moon),
    holiday(5, 19, "Eid al-Adha Holiday", "عطلة عيد الأضحى", RELIGIOUS, moon),
    holiday(6, 6, "Islamic New Year", "رأس السنة الهجرية", RELIGIOUS, moon),
    holiday(8, 14, "The Prophet's Birthday", "المولد النبوي", RELIGIOUS, moon),
    holiday(11, 15, "Independence Day", "يوم الاستقلال", PUBLIC, expected),
    holiday(12, 25, "Christmas Day", "عيد الميلاد الغربي", RELIGIOUS, expected, true),
    holiday(12, 25, "The Prophet's Ascension", "الإسراء والمعراج", RELIGIOUS, moon)
  ];
}
