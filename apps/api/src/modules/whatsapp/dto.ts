import { WhatsAppProvider, WhatsAppTemplateCategory } from "@prisma/client";
import { IsArray, IsBoolean, IsEnum, IsIn, IsNotEmpty, IsObject, IsOptional, IsString } from "class-validator";

export class UpdateWhatsAppConfigDto {
  @IsEnum(WhatsAppProvider)
  provider!: WhatsAppProvider;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsBoolean()
  sandbox?: boolean;

  @IsOptional()
  @IsString()
  phoneNumberId?: string;

  @IsOptional()
  @IsString()
  senderId?: string;

  @IsOptional()
  @IsString()
  webhookVerifyToken?: string;

  @IsOptional()
  @IsObject()
  credentialJson?: Record<string, unknown>;

  @IsOptional()
  @IsIn(["en", "ar"])
  defaultLanguage?: string;
}

export class UpsertWhatsAppTemplateDto {
  @IsString()
  @IsNotEmpty()
  key!: string;

  @IsEnum(WhatsAppTemplateCategory)
  category!: WhatsAppTemplateCategory;

  @IsIn(["en", "ar"])
  language!: string;

  @IsString()
  providerTemplateName!: string;

  @IsString()
  bodyPreview!: string;

  @IsOptional()
  @IsArray()
  variables?: string[];

  @IsOptional()
  @IsBoolean()
  approved?: boolean;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateConsentDto {
  @IsBoolean()
  optedIn!: boolean;

  @IsString()
  source!: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class SendWhatsAppMessageDto {
  @IsString()
  phone!: string;

  @IsString()
  templateKey!: string;

  @IsIn(["en", "ar"])
  language!: string;

  @IsOptional()
  @IsObject()
  variables?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  relatedEntityType?: string;

  @IsOptional()
  @IsString()
  relatedEntityId?: string;

  @IsOptional()
  @IsBoolean()
  supportOptIn?: boolean;
}
