import { WhatsAppMessageStatus, WhatsAppProvider } from "@prisma/client";

export type SendTemplateInput = {
  messageId: string;
  phone: string;
  templateName: string;
  language: string;
  variables?: Record<string, unknown>;
};

export type ProviderSendResult = {
  provider: WhatsAppProvider;
  providerMessageId: string;
  status: WhatsAppMessageStatus;
};

export type WebhookEvent = {
  providerMessageId: string;
  status: WhatsAppMessageStatus;
  failureReason?: string;
};

export interface WhatsAppProviderAdapter {
  sendTemplateMessage(input: SendTemplateInput): Promise<ProviderSendResult>;
  parseWebhook(payload: unknown): WebhookEvent[];
}

export class SandboxWhatsAppAdapter implements WhatsAppProviderAdapter {
  async sendTemplateMessage(input: SendTemplateInput): Promise<ProviderSendResult> {
    return {
      provider: WhatsAppProvider.SANDBOX,
      providerMessageId: `sandbox-${input.messageId}`,
      status: WhatsAppMessageStatus.SENT
    };
  }

  parseWebhook(payload: any): WebhookEvent[] {
    const events: any[] = Array.isArray(payload?.events) ? payload.events : [payload];
    return events
      .filter((event) => event?.providerMessageId && event?.status)
      .map((event) => ({
        providerMessageId: String(event.providerMessageId),
        status: String(event.status).toUpperCase() as WhatsAppMessageStatus,
        failureReason: event.failureReason
      }));
  }
}
