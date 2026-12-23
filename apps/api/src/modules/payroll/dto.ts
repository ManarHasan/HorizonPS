import { LegalReviewStatus, PayrollAdjustmentType } from "@prisma/client";
import { IsDateString, IsEnum, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Matches, Max, Min } from "class-validator";

export class CreatePayrollRunDto {
  @Matches(/^\d{4}-\d{2}$/)
  month!: string;

  @IsOptional()
  @IsString()
  ruleSetId?: string;
}

export class UpdatePayrollRuleSetDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  currency?: string;

  @IsOptional()
  @IsDateString()
  effectiveFrom?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(366)
  monthlyProrationDays?: number;

  @IsOptional()
  absenceDeductionEnabled?: boolean;

  @IsOptional()
  lateDeductionEnabled?: boolean;

  @IsOptional()
  overtimeEnabled?: boolean;

  @IsOptional()
  @IsEnum(LegalReviewStatus)
  legalReviewStatus?: LegalReviewStatus;

  @IsOptional()
  @IsString()
  legalReviewNotes?: string;
}

export class ReplaceTaxBracketsDto {
  brackets!: Array<{
    minAnnualIncome: number;
    maxAnnualIncome?: number | null;
    ratePercent: number;
  }>;
}

export class CreatePayrollAdjustmentDto {
  @IsString()
  employeeId!: string;

  @IsEnum(PayrollAdjustmentType)
  type!: PayrollAdjustmentType;

  @IsNumber()
  @Min(0.01)
  amount!: number;

  @IsString()
  @IsNotEmpty()
  reason!: string;
}
