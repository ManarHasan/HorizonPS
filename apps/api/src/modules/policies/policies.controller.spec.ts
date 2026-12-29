import { ValidationPipe } from "@nestjs/common";
import { HolidayQueryDto } from "./policies.controller";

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
