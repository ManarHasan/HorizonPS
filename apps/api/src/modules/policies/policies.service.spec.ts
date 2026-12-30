import { palestinianHolidayDefaults, palestinianLaborPolicyDefaults } from "./palestinian-defaults";
import { calendarDate } from "../../shared/calendar-date";
import { dateOnly, PoliciesService } from "./policies.service";

describe("Palestinian policy defaults", () => {
  it("builds review-required labor policy assumptions from company weekends", () => {
    const defaults = palestinianLaborPolicyDefaults({ id: "company-1", weekendDays: [5, 6] });
    expect(defaults.companyId).toBe("company-1");
    expect(defaults.weekendDays).toEqual([5, 6]);
    expect(defaults.legalReviewStatus).toBe("NEEDS_REVIEW");
  });

  it("seeds configurable 2026 Palestinian holidays", () => {
    const holidays = palestinianHolidayDefaults(2026);
    expect(holidays.length).toBeGreaterThan(10);
    expect(holidays.some((holiday) => holiday.nameEn === "Labour Day")).toBe(true);
    expect(holidays.every((holiday) => holiday.sourceNotes?.includes("Confirm official announcements"))).toBe(true);
  });

  it("seeds the expected 2027 holidays, marked for confirmation", () => {
    const holidays = palestinianHolidayDefaults(2027);
    const days = (name: string) => holidays.filter((holiday) => holiday.nameEn.startsWith(name)).map((holiday) => calendarDate(holiday.date));
    expect(days("Eid al-Fitr")).toEqual(["2027-03-08", "2027-03-09", "2027-03-10", "2027-03-11"]);
    expect(days("Eid al-Adha")).toEqual(["2027-05-15", "2027-05-16", "2027-05-17", "2027-05-18", "2027-05-19"]);
    expect(days("The Prophet's Ascension")[0]).toBe("2027-01-06");
    expect(holidays.every((holiday) => holiday.year === 2027 && holiday.date.getFullYear() === 2027)).toBe(true);
    expect(holidays.every((holiday) => /confirm|Announced/i.test(holiday.sourceNotes))).toBe(true);
    expect(new Set(holidays.map((holiday) => calendarDate(holiday.date) + holiday.nameEn)).size).toBe(holidays.length);
  });

  it("does not clear a year it has no holiday list for", async () => {
    const deleteMany = jest.fn();
    const service = new PoliciesService({ companyHoliday: { deleteMany } } as any);
    await expect(service.seedPalestinianHolidays("company-1", 2028, true)).rejects.toThrow("2028");
    expect(deleteMany).not.toHaveBeenCalled();
  });

  it("normalizes date-only values to start of day", () => {
    expect(dateOnly("2026-05-01T13:30:00.000Z").getHours()).toBe(0);
  });
});
