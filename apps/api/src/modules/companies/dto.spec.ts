import { validate } from "class-validator";
import { plainToInstance } from "class-transformer";
import { UpdateCompanyDto } from "./dto";

describe("UpdateCompanyDto", () => {
  it("accepts valid schedule fields", async () => {
    const dto = plainToInstance(UpdateCompanyDto, {
      startTime: "08:00",
      endTime: "16:30",
      gracePeriodMin: 10
    });
    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it("rejects invalid time values", async () => {
    const dto = plainToInstance(UpdateCompanyDto, {
      startTime: "8am",
      endTime: "16:00"
    });
    const errors = await validate(dto);
    expect(errors.some((error) => error.property === "startTime")).toBe(true);
  });
});
