export type NotificationTemplateLanguage = "en" | "ar";
export type WhatsAppTemplateKey = "candidate_followup" | "interview_invite" | "leave_reminder";

export const whatsAppTemplates: Record<NotificationTemplateLanguage, Record<WhatsAppTemplateKey, string>> = {
  en: {
    candidate_followup: "Hello {name}, thank you for applying for {role}. We will review your application and follow up soon.",
    interview_invite: "Hello {name}, we would like to schedule an interview for {role}. Please reply with your availability.",
    leave_reminder: "Hello {name}, please review your leave request status in Horizon HRMS."
  },
  ar: {
    candidate_followup: "مرحبا {name}، شكرا لتقديمك على وظيفة {role}. سنراجع الطلب ونتواصل معك قريبا.",
    interview_invite: "مرحبا {name}، نود تحديد مقابلة لوظيفة {role}. يرجى إرسال الأوقات المناسبة لك.",
    leave_reminder: "مرحبا {name}، يرجى مراجعة حالة طلب الإجازة في Horizon HRMS."
  }
};

export function renderWhatsAppTemplate(input: {
  language?: NotificationTemplateLanguage;
  template: WhatsAppTemplateKey;
  name?: string;
  role?: string;
}) {
  const language = input.language ?? "en";
  return whatsAppTemplates[language][input.template]
    .replace("{name}", input.name?.trim() || (language === "ar" ? "هناك" : "there"))
    .replace("{role}", input.role?.trim() || (language === "ar" ? "هذه الوظيفة" : "the role"));
}
