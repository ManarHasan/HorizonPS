import { ImportBatchStatus, ImplementationStepKey, ImplementationStepStatus, ImportType } from "@prisma/client";
import { IsEnum, IsIn, IsOptional, IsString } from "class-validator";

export class UpdateImplementationStepDto {
  @IsOptional()
  @IsEnum(ImplementationStepStatus)
  manualStatus?: ImplementationStepStatus;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class ImportPreviewDto {
  @IsOptional()
  @IsString()
  @IsIn(["en", "ar"])
  language?: string;
}

export class ImportTypeParamDto {
  @IsEnum(ImportType)
  type!: ImportType;
}

export class ImplementationStepParamDto {
  @IsEnum(ImplementationStepKey)
  stepKey!: ImplementationStepKey;
}

export class CancelImportDto {
  @IsOptional()
  @IsEnum(ImportBatchStatus)
  status?: ImportBatchStatus;
}
