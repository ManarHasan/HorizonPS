import { ValidationPipe } from "@nestjs/common";
import { HolidayQueryDto, PoliciesController } from "./policies.controller";
import { dateOnly } from "./policies.service";

describe("holiday query", () => {
  // Same options as the global pipe in main.ts.
  const pipe = new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true });
  const parse = (query: Record<string, string>) => pipe.transform(query, { type: "query", metatype: HolidayQueryDto });

  it("accepts the year as it arrives in the URL and converts it to a number", async () => {
    await expect(parse({ year: "2026" })).resolves.toEqual({ year: 2026 });
  });

  it("still allows no year and rejects invalid ones", async () => {
    await expect(parse({})).resolves.toEqual({});
    await expect(parse({ year: "abc" })).rejects.toThrow();
    await expect(parse({ year: "1999" })).rejects.toThrow();
  });
});

describe("policy dates in responses", () => {
  const user = { id: "user-1", companyId: "company-1" } as any;

  it("returns the calendar day that was saved", async () => {
    const service = {
      listHolidays: async () => [{ id: "holiday-1", date: dateOnly("2026-05-01") }],
      ensureLaborPolicy: async () => ({ id: "policy-1", effectiveFrom: dateOnly("2026-01-01") })
    };
    const controller = new PoliciesController({} as any, service as any);
    expect((await controller.listHolidays(user, { year: 2026 })).data[0].date).toBe("2026-05-01");
    expect((await controller.getLaborPolicy(user)).data.effectiveFrom).toBe("2026-01-01");
  });
});
