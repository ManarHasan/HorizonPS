import { validate } from "class-validator";
import { plainToInstance } from "class-transformer";
import { CreateEmployeeDto, UpdateEmployeeDto } from "./dto";

describe("employee DTOs", () => {
  it("validates required create fields", async () => {
    const dto = plainToInstance(CreateEmployeeDto, {
      name: "Amina Saleh",
      email: "amina@example.com",
      jobTitle: "HR Officer",
      startDate: "2026-06-08"
    });
    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it("rejects invalid update status", async () => {
    const dto = plainToInstance(UpdateEmployeeDto, { status: "UNKNOWN" });
    const errors = await validate(dto);
    expect(errors.some((error) => error.property === "status")).toBe(true);
  });
});
