import { LegalReviewStatus, Prisma } from "@prisma/client";

export const defaultPayrollLegalNotes =
  "Palestinian PIT brackets are seeded from public reference context for MVP computation only. Review with local legal/payroll counsel before production reliance.";

export function palestinianPayrollRuleDefaults(companyId: string) {
  return {
    companyId,
    name: "Palestinian Payroll MVP",
    currency: "ILS",
    effectiveFrom: new Date("2026-01-01T00:00:00.000Z"),
    monthlyProrationDays: 30,
    absenceDeductionEnabled: true,
    lateDeductionEnabled: true,
    overtimeEnabled: false,
    legalReviewStatus: LegalReviewStatus.NEEDS_REVIEW,
    legalReviewNotes: defaultPayrollLegalNotes
  };
}

export function palestinianPitBracketDefaults() {
  return [
    { minAnnualIncome: new Prisma.Decimal(0), maxAnnualIncome: new Prisma.Decimal(75_000), ratePercent: new Prisma.Decimal(5), sortOrder: 1 },
    { minAnnualIncome: new Prisma.Decimal(75_000), maxAnnualIncome: new Prisma.Decimal(150_000), ratePercent: new Prisma.Decimal(10), sortOrder: 2 },
    { minAnnualIncome: new Prisma.Decimal(150_000), maxAnnualIncome: null, ratePercent: new Prisma.Decimal(15), sortOrder: 3 }
  ];
}
