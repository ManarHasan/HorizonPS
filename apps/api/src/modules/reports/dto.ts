import { ReportTemplate } from "@prisma/client";
import { IsEnum, IsIn, IsNotEmpty, IsObject, IsOptional, IsString } from "class-validator";

export class UpsertReportDefinitionDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(ReportTemplate)
  template!: ReportTemplate;

  @IsOptional()
  @IsObject()
  filters?: Record<string, unknown>;

  @IsOptional()
  columns?: string[];

  @IsOptional()
  @IsObject()
  sort?: Record<string, unknown>;

  @IsOptional()
  @IsIn(["en", "ar"])
  language?: string;
}
