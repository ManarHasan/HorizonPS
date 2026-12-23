import { palestinianHolidayDefaults, palestinianLaborPolicyDefaults } from "./palestinian-defaults";
import { dateOnly } from "./policies.service";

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

  it("normalizes date-only values to start of day", () => {
    expect(dateOnly("2026-05-01T13:30:00.000Z").getHours()).toBe(0);
  });
});
