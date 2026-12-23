import { IsArray, IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, Matches, Max, Min } from "class-validator";

export class UpdateCompanyDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  @IsIn(["en", "ar"])
  language?: string;

  @IsOptional()
  @IsString()
  timezone?: string;

  @IsOptional()
  @IsArray()
  workingDays?: number[];

  @IsOptional()
  @IsArray()
  weekendDays?: number[];

  @IsOptional()
  @IsString()
  @Matches(/^\d{2}:\d{2}$/)
  startTime?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{2}:\d{2}$/)
  endTime?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(120)
  gracePeriodMin?: number;

  @IsOptional()
  @IsBoolean()
  manualTimesheetEnabled?: boolean;
}

export class CreateDepartmentDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  managerId?: string;
}

export class UpdateDepartmentDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  managerId?: string;
}

export class CreateBranchDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsBoolean()
  isPhysicalOffice?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10_000)
  allowedRadiusMeters?: number;

  @IsOptional()
  @IsArray()
  allowedIpCidrs?: string[];

  @IsOptional()
  @IsArray()
  wifiHints?: string[];

  @IsOptional()
  @IsBoolean()
  attendanceValidationEnabled?: boolean;
}

export class UpdateBranchDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsBoolean()
  isPhysicalOffice?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10_000)
  allowedRadiusMeters?: number;

  @IsOptional()
  @IsArray()
  allowedIpCidrs?: string[];

  @IsOptional()
  @IsArray()
  wifiHints?: string[];

  @IsOptional()
  @IsBoolean()
  attendanceValidationEnabled?: boolean;
}
