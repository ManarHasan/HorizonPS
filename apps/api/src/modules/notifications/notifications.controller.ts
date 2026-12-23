import { BadRequestException, Body, Controller, Get, Patch, Post, Query } from "@nestjs/common";
import { IsArray, IsIn, IsOptional, IsString } from "class-validator";
import { CurrentUser, RequestUser } from "../../shared/current-user";
import { PrismaService } from "../prisma/prisma.service";
import { NotificationTemplateLanguage, renderWhatsAppTemplate, WhatsAppTemplateKey } from "./message-templates";

class NotificationQueryDto {
  @IsOptional()
  @IsString()
  unreadOnly?: string;
}

class MarkReadDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  ids?: string[];
}

class WhatsAppLinkDto {
  @IsString()
  phone!: string;

  @IsIn(["candidate_followup", "interview_invite", "leave_reminder"])
  template!: WhatsAppTemplateKey;

  @IsOptional()
  @IsIn(["en", "ar"])
  language?: NotificationTemplateLanguage;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  role?: string;
}

@Controller("notifications")
export class NotificationsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@CurrentUser() user: RequestUser, @Query() query: NotificationQueryDto) {
    if (!user.companyId) throw new BadRequestException("A company workspace is required for notifications.");
    const where = {
      companyId: user.companyId!,
      userId: user.id,
      ...(query.unreadOnly === "true" ? { readAt: null } : {})
    };
    const [items, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({ where, orderBy: { createdAt: "desc" }, take: 30 }),
      this.prisma.notification.count({ where: { companyId: user.companyId!, userId: user.id, readAt: null } })
    ]);
    return { data: { items, unreadCount } };
  }

  @Patch("read")
  async markRead(@CurrentUser() user: RequestUser, @Body() dto: MarkReadDto) {
    if (!user.companyId) throw new BadRequestException("A company workspace is required for notifications.");
    const where = {
      companyId: user.companyId!,
      userId: user.id,
      ...(dto.ids?.length ? { id: { in: dto.ids } } : {})
    };
    const result = await this.prisma.notification.updateMany({ where, data: { readAt: new Date() } });
    return { data: result };
  }

  @Post("whatsapp-link")
  async whatsAppLink(@Body() dto: WhatsAppLinkDto) {
    const phone = dto.phone.replace(/[^\d]/g, "");
    if (!phone) throw new BadRequestException("Phone number is required.");
    const message = renderWhatsAppTemplate(dto);
    return {
      data: {
        phone,
        message,
        url: `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
      }
    };
  }
}
