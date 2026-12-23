import { SupportCategory, SupportPriority, SupportStatus } from "@prisma/client";
import { IsBoolean, IsEnum, IsNotEmpty, IsOptional, IsString } from "class-validator";

export class CreateSupportTicketDto {
  @IsEnum(SupportCategory)
  category!: SupportCategory;

  @IsEnum(SupportPriority)
  priority!: SupportPriority;

  @IsString()
  @IsNotEmpty()
  subject!: string;

  @IsString()
  @IsNotEmpty()
  description!: string;
}

export class UpdateSupportTicketDto {
  @IsOptional()
  @IsEnum(SupportStatus)
  status?: SupportStatus;

  @IsOptional()
  @IsEnum(SupportPriority)
  priority?: SupportPriority;

  @IsOptional()
  @IsEnum(SupportCategory)
  category?: SupportCategory;

  @IsOptional()
  @IsString()
  assigneeUserId?: string;
}

export class CreateSupportNoteDto {
  @IsString()
  @IsNotEmpty()
  body!: string;

  @IsOptional()
  @IsBoolean()
  internal?: boolean;
}

export class AttachSupportFileDto {
  @IsString()
  fileId!: string;
}
