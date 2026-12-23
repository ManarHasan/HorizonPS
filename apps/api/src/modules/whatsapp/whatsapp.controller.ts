import { Body, Controller, Get, Param, Patch, Post } from "@nestjs/common";
import { Prisma, UserRole, WhatsAppProvider } from "@prisma/client";
import { CurrentUser, RequestUser } from "../../shared/current-user";
import { Public } from "../../shared/public.decorator";
import { Roles } from "../../shared/roles.decorator";
import { PrismaService } from "../prisma/prisma.service";
import { SendWhatsAppMessageDto, UpdateConsentDto, UpdateWhatsAppConfigDto, UpsertWhatsAppTemplateDto } from "./dto";
import { normalizePhone, WhatsAppService } from "./whatsapp.service";

@Controller("whatsapp")
export class WhatsAppController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly whatsApp: WhatsAppService
  ) {}

  @Get("config")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async getConfig(@CurrentUser() user: RequestUser) {
    return { data: await this.whatsApp.ensureConfig(user.companyId!) };
  }

  @Patch("config")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async updateConfig(@CurrentUser() user: RequestUser, @Body() dto: UpdateWhatsAppConfigDto) {
    const config = await this.prisma.whatsAppProviderConfig.upsert({
      where: { companyId_provider: { companyId: user.companyId!, provider: dto.provider } },
      update: { ...dto, credentialJson: dto.credentialJson as Prisma.InputJsonValue | undefined },
      create: { companyId: user.companyId!, ...dto, credentialJson: dto.credentialJson as Prisma.InputJsonValue | undefined }
    });
    await this.audit(user, "WHATSAPP_CONFIG_UPDATED", "WhatsAppProviderConfig", config.id, { provider: config.provider });
    return { data: config };
  }

  @Get("templates")
  @Roles(UserRole.PLATFORM_ADMIN, UserRole.OWNER, UserRole.HR_ADMIN)
  async listTemplates(@CurrentUser() user: RequestUser) {
    return { data: await this.prisma.whatsAppTemplate.findMany({ where: user.role === UserRole.PLATFORM_ADMIN ? {} : { companyId: user.companyId! }, orderBy: [{ key: "asc" }, { language: "asc" }] }) };
  }

  @Post("templates")
  @Roles(UserRole.PLATFORM_ADMIN, UserRole.OWNER, UserRole.HR_ADMIN)
  async createTemplate(@CurrentUser() user: RequestUser, @Body() dto: UpsertWhatsAppTemplateDto) {
    const companyId = user.companyId ?? (await this.prisma.company.findFirstOrThrow()).id;
    const template = await this.prisma.whatsAppTemplate.upsert({
      where: { companyId_key_language: { companyId, key: dto.key, language: dto.language } },
      update: dto,
      create: { companyId, ...dto }
    });
    await this.audit(user, "WHATSAPP_TEMPLATE_UPSERTED", "WhatsAppTemplate", template.id, { key: template.key, language: template.language });
    return { data: template };
  }

  @Patch("templates/:id")
  @Roles(UserRole.PLATFORM_ADMIN, UserRole.OWNER, UserRole.HR_ADMIN)
  async updateTemplate(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: UpsertWhatsAppTemplateDto) {
    const before = await this.prisma.whatsAppTemplate.findFirstOrThrow({ where: user.role === UserRole.PLATFORM_ADMIN ? { id } : { id, companyId: user.companyId! } });
    const template = await this.prisma.whatsAppTemplate.update({ where: { id: before.id }, data: dto });
    await this.audit(user, "WHATSAPP_TEMPLATE_UPDATED", "WhatsAppTemplate", template.id, { before, after: template });
    return { data: template };
  }

  @Get("consents/:phone")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async getConsent(@CurrentUser() user: RequestUser, @Param("phone") rawPhone: string) {
    const phone = normalizePhone(rawPhone);
    return { data: await this.prisma.whatsAppConsent.findUnique({ where: { companyId_phone: { companyId: user.companyId!, phone } } }) };
  }

  @Patch("consents/:phone")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async updateConsent(@CurrentUser() user: RequestUser, @Param("phone") rawPhone: string, @Body() dto: UpdateConsentDto) {
    const phone = normalizePhone(rawPhone);
    const consent = await this.prisma.whatsAppConsent.upsert({
      where: { companyId_phone: { companyId: user.companyId!, phone } },
      update: { ...dto, optedInAt: dto.optedIn ? new Date() : undefined, optedOutAt: dto.optedIn ? null : new Date() },
      create: { companyId: user.companyId!, phone, ...dto, optedInAt: dto.optedIn ? new Date() : undefined, optedOutAt: dto.optedIn ? undefined : new Date() }
    });
    await this.audit(user, "WHATSAPP_CONSENT_UPDATED", "WhatsAppConsent", consent.id, { phone, optedIn: consent.optedIn });
    return { data: consent };
  }

  @Post("messages")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async send(@CurrentUser() user: RequestUser, @Body() dto: SendWhatsAppMessageDto) {
    const message = await this.whatsApp.send(user.companyId!, user.id, dto);
    await this.audit(user, "WHATSAPP_MESSAGE_SENT", "WhatsAppMessage", message.id, { phone: message.recipientPhone, templateId: message.templateId });
    return { data: message };
  }

  @Post("webhook/:provider")
  @Public()
  async webhook(@Param("provider") provider: WhatsAppProvider, @Body() payload: unknown) {
    return { data: await this.whatsApp.applyWebhook(provider, payload) };
  }

  private async audit(user: RequestUser, action: string, entityType: string, entityId: string, metadata?: Record<string, unknown>) {
    await this.prisma.auditLog.create({ data: { companyId: user.companyId, actorUserId: user.id, action, entityType, entityId, metadata: metadata as Prisma.InputJsonValue | undefined } });
  }
}
