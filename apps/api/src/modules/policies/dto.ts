import { HolidayType, LegalReviewStatus } from "@prisma/client";
import { IsArray, IsBoolean, IsDateString, IsEnum, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min } from "class-validator";

export class UpdateLaborPolicyDto {
  @IsOptional()
  @IsDateString()
  effectiveFrom?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(80)
  weeklyHours?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1440)
  defaultDailyMinutes?: number;

  @IsOptional()
  @IsArray()
  weekendDays?: number[];

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(365)
  annualLeaveDays?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(365)
  sickLeavePaidDays?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(365)
  sickLeaveHalfPaidDays?: number;

  @IsOptional()
  @IsBoolean()
  holidaysPaid?: boolean;

  @IsOptional()
  @IsBoolean()
  excludeHolidaysFromLeave?: boolean;

  @IsOptional()
  @IsString()
  ramadanNotes?: string;

  @IsOptional()
  @IsString()
  seasonalNotes?: string;

  @IsOptional()
  @IsEnum(LegalReviewStatus)
  legalReviewStatus?: LegalReviewStatus;

  @IsOptional()
  @IsString()
  legalReviewNotes?: string;
}

export class UpsertHolidayDto {
  @IsDateString()
  date!: string;

  @IsString()
  @IsNotEmpty()
  nameEn!: string;

  @IsString()
  @IsNotEmpty()
  nameAr!: string;

  @IsOptional()
  @IsEnum(HolidayType)
  type?: HolidayType;

  @IsOptional()
  @IsBoolean()
  observed?: boolean;

  @IsOptional()
  @IsBoolean()
  optional?: boolean;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsString()
  sourceNotes?: string;
}

export class SeedHolidaysDto {
  @IsInt()
  @Min(2020)
  @Max(2100)
  year!: number;

  @IsOptional()
  @IsBoolean()
  reset?: boolean;
}
