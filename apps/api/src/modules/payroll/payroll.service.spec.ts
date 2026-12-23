import { BadRequestException } from "@nestjs/common";
import { PayrollRunStatus, Prisma } from "@prisma/client";
import { PayrollService } from "./payroll.service";

describe("PayrollService", () => {
  const service = new PayrollService({} as any);

  it("prorates annual PIT brackets into monthly payroll tax", () => {
    const brackets = [
      { minAnnualIncome: new Prisma.Decimal(0), maxAnnualIncome: new Prisma.Decimal(75_000), ratePercent: new Prisma.Decimal(5) },
      { minAnnualIncome: new Prisma.Decimal(75_000), maxAnnualIncome: new Prisma.Decimal(150_000), ratePercent: new Prisma.Decimal(10) },
      { minAnnualIncome: new Prisma.Decimal(150_000), maxAnnualIncome: null, ratePercent: new Prisma.Decimal(15) }
    ];

    expect(service.monthlyPit(4_500, brackets)).toBe(225);
    expect(service.monthlyPit(10_000, brackets)).toBe(687.5);
  });

  it("rejects mutation on approved or locked runs", () => {
    expect(() => service.assertMutable(PayrollRunStatus.DRAFT)).not.toThrow();
    expect(() => service.assertMutable(PayrollRunStatus.CALCULATED)).not.toThrow();
    expect(() => service.assertMutable(PayrollRunStatus.APPROVED)).toThrow(BadRequestException);
    expect(() => service.assertMutable(PayrollRunStatus.LOCKED)).toThrow(BadRequestException);
  });
});
