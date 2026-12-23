import { BadRequestException } from "@nestjs/common";
import { WhatsAppMessageStatus, WhatsAppProvider } from "@prisma/client";
import { SandboxWhatsAppAdapter } from "./whatsapp-provider";
import { normalizePhone, WhatsAppService } from "./whatsapp.service";

describe("WhatsAppService", () => {
  it("normalizes phone numbers", () => {
    expect(normalizePhone("+970 599-000-000")).toBe("970599000000");
  });

  it("sandbox adapter creates deterministic provider ids and parses webhook statuses", async () => {
    const adapter = new SandboxWhatsAppAdapter();
    await expect(adapter.sendTemplateMessage({ messageId: "message-1", phone: "970", templateName: "support_update", language: "en" }))
      .resolves.toEqual({ provider: WhatsAppProvider.SANDBOX, providerMessageId: "sandbox-message-1", status: WhatsAppMessageStatus.SENT });
    expect(adapter.parseWebhook({ providerMessageId: "sandbox-message-1", status: "delivered" })[0]).toMatchObject({
      providerMessageId: "sandbox-message-1",
      status: WhatsAppMessageStatus.DELIVERED
    });
  });

  it("rejects sending without consent", async () => {
    const prisma = {
      whatsAppProviderConfig: {
        upsert: jest.fn().mockResolvedValue({ companyId: "company-1", provider: WhatsAppProvider.SANDBOX, enabled: true })
      },
      whatsAppTemplate: {
        findFirst: jest.fn().mockResolvedValue({ id: "template-1", key: "support_update", providerTemplateName: "support_update", approved: true, active: true })
      },
      whatsAppConsent: {
        findUnique: jest.fn().mockResolvedValue(null)
      }
    };
    const service = new WhatsAppService(prisma as any);

    await expect(service.send("company-1", "user-1", { phone: "970599000000", templateKey: "support_update", language: "en" })).rejects.toThrow(BadRequestException);
  });
});
