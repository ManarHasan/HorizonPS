import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { SupportStatus, UserRole } from "@prisma/client";
import { RequestUser } from "../../shared/current-user";
import { NotificationsService } from "../notifications/notifications.service";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class SupportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService
  ) {}

  isHr(user: RequestUser) {
    return user.role === UserRole.OWNER || user.role === UserRole.HR_ADMIN;
  }

  isPlatform(user: RequestUser) {
    return user.role === UserRole.PLATFORM_ADMIN;
  }

  async visibleTicket(user: RequestUser, id: string) {
    const ticket = await this.prisma.supportTicket.findFirst({
      where: this.isPlatform(user) ? { id } : { id, companyId: user.companyId! },
      include: { notes: { orderBy: { createdAt: "asc" } }, attachments: true }
    });
    if (!ticket) throw new NotFoundException("Support ticket not found.");
    if (!this.isPlatform(user) && !this.isHr(user) && ticket.requesterUserId !== user.id) {
      throw new ForbiddenException("You cannot access this support ticket.");
    }
    return {
      ...ticket,
      notes: this.isPlatform(user) || this.isHr(user) ? ticket.notes : ticket.notes.filter((note) => !note.internal)
    };
  }

  async notifyTicket(ticket: { companyId: string; id: string; subject: string; requesterUserId: string }, action: "created" | "updated" | "note") {
    const hrUsers = await this.notifications.companyHrUserIds(ticket.companyId);
    await this.notifications.createForUsers(ticket.companyId, hrUsers, `Support ticket ${action}`, ticket.subject, "/admin/support");
    if (action !== "created") {
      await this.notifications.create({ companyId: ticket.companyId, userId: ticket.requesterUserId, title: `Support ticket ${action}`, body: ticket.subject, href: "/app/support" });
    }
  }

  statusTimestamps(status?: SupportStatus) {
    if (status === SupportStatus.RESOLVED) return { resolvedAt: new Date() };
    if (status === SupportStatus.CLOSED) return { closedAt: new Date() };
    return {};
  }
}
