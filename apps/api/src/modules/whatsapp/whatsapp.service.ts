import { BadRequestException, Injectable } from "@nestjs/common";
import { Prisma, WhatsAppMessageStatus, WhatsAppProvider } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { SandboxWhatsAppAdapter } from "./whatsapp-provider";

export function normalizePhone(phone: string) {
  return phone.replace(/[^\d]/g, "");
}

@Injectable()
export class WhatsAppService {
  private readonly sandbox = new SandboxWhatsAppAdapter();

  constructor(private readonly prisma: PrismaService) {}

  adapter(_provider: WhatsAppProvider) {
    return this.sandbox;
  }

  async ensureConfig(companyId: string) {
    return this.prisma.whatsAppProviderConfig.upsert({
      where: { companyId_provider: { companyId, provider: WhatsAppProvider.SANDBOX } },
      update: {},
      create: { companyId, provider: WhatsAppProvider.SANDBOX, enabled: true, sandbox: true, senderId: "sandbox", defaultLanguage: "en" }
    });
  }

  async send(companyId: string, actorUserId: string, input: {
    phone: string;
    templateKey: string;
    language: string;
    variables?: Record<string, unknown>;
    relatedEntityType?: string;
    relatedEntityId?: string;
    supportOptIn?: boolean;
  }) {
    const phone = normalizePhone(input.phone);
    if (!phone) throw new BadRequestException("Phone number is required.");
    const config = await this.ensureConfig(companyId);
    if (!config.enabled) throw new BadRequestException("WhatsApp provider is disabled.");
    const template = await this.prisma.whatsAppTemplate.findFirst({
      where: { companyId, key: input.templateKey, language: input.language, approved: true, active: true }
    });
    if (!template) throw new BadRequestException("Approved WhatsApp template was not found.");
    const consent = await this.prisma.whatsAppConsent.findUnique({ where: { companyId_phone: { companyId, phone } } });
    if (!consent?.optedIn && !input.supportOptIn) throw new BadRequestException("WhatsApp consent is required.");
    if (input.supportOptIn && !consent?.optedIn) {
      await this.prisma.whatsAppConsent.upsert({
        where: { companyId_phone: { companyId, phone } },
        update: { optedIn: true, optedInAt: new Date(), optedOutAt: null, source: "support", notes: "Captured during support messaging" },
        create: { companyId, phone, optedIn: true, optedInAt: new Date(), source: "support" }
      });
    }
    const message = await this.prisma.whatsAppMessage.create({
      data: {
        companyId,
        templateId: template.id,
        recipientPhone: phone,
        language: input.language,
        variables: input.variables as Prisma.InputJsonValue,
        provider: config.provider,
        relatedEntityType: input.relatedEntityType,
        relatedEntityId: input.relatedEntityId,
        createdById: actorUserId
      }
    });
    const result = await this.adapter(config.provider).sendTemplateMessage({
      messageId: message.id,
      phone,
      templateName: template.providerTemplateName,
      language: input.language,
      variables: input.variables
    });
    return this.prisma.whatsAppMessage.update({
      where: { id: message.id },
      data: { providerMessageId: result.providerMessageId, status: result.status, sentAt: new Date() },
      include: { template: true }
    });
  }

  async applyWebhook(provider: WhatsAppProvider, payload: unknown) {
    const events = this.adapter(provider).parseWebhook(payload);
    const updates = [];
    for (const event of events) {
      const stamp =
        event.status === WhatsAppMessageStatus.DELIVERED ? { deliveredAt: new Date() } :
        event.status === WhatsAppMessageStatus.READ ? { readAt: new Date() } :
        event.status === WhatsAppMessageStatus.FAILED ? { failedAt: new Date(), failureReason: event.failureReason } :
        {};
      updates.push(await this.prisma.whatsAppMessage.updateMany({
        where: { provider, providerMessageId: event.providerMessageId },
        data: { status: event.status, ...stamp }
      }));
    }
    return { events, updates };
  }
}
