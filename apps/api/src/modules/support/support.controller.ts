import { Body, Controller, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";
import { CurrentUser, RequestUser } from "../../shared/current-user";
import { Roles } from "../../shared/roles.decorator";
import { PrismaService } from "../prisma/prisma.service";
import { AttachSupportFileDto, CreateSupportNoteDto, CreateSupportTicketDto, UpdateSupportTicketDto } from "./dto";
import { SupportService } from "./support.service";

@Controller("support")
export class SupportController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly support: SupportService
  ) {}

  @Get("tickets")
  async list(@CurrentUser() user: RequestUser, @Query("mine") mine?: string) {
    const where = user.role === UserRole.PLATFORM_ADMIN
      ? {}
      : this.support.isHr(user) && mine !== "true"
        ? { companyId: user.companyId! }
        : { companyId: user.companyId!, requesterUserId: user.id };
    return { data: await this.prisma.supportTicket.findMany({ where, orderBy: { updatedAt: "desc" }, take: 200 }) };
  }

  @Post("tickets")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE)
  async create(@CurrentUser() user: RequestUser, @Body() dto: CreateSupportTicketDto) {
    const ticket = await this.prisma.supportTicket.create({
      data: {
        companyId: user.companyId!,
        requesterUserId: user.id,
        requesterEmployeeId: user.employeeId,
        category: dto.category,
        priority: dto.priority,
        subject: dto.subject,
        description: dto.description
      }
    });
    await this.audit(user, "SUPPORT_TICKET_CREATED", "SupportTicket", ticket.id, { after: ticket });
    await this.support.notifyTicket(ticket, "created");
    return { data: ticket };
  }

  @Get("tickets/:id")
  async get(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return { data: await this.support.visibleTicket(user, id) };
  }

  @Patch("tickets/:id")
  @Roles(UserRole.PLATFORM_ADMIN, UserRole.OWNER, UserRole.HR_ADMIN)
  async update(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: UpdateSupportTicketDto) {
    const before = await this.support.visibleTicket(user, id);
    const ticket = await this.prisma.supportTicket.update({
      where: { id: before.id },
      data: { ...dto, ...this.support.statusTimestamps(dto.status) }
    });
    await this.audit(user, "SUPPORT_TICKET_UPDATED", "SupportTicket", ticket.id, { before, after: ticket });
    await this.support.notifyTicket(ticket, "updated");
    return { data: ticket };
  }

  @Post("tickets/:id/notes")
  async note(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: CreateSupportNoteDto) {
    const ticket = await this.support.visibleTicket(user, id);
    const internal = !!dto.internal && (this.support.isHr(user) || this.support.isPlatform(user));
    const note = await this.prisma.supportTicketNote.create({ data: { ticketId: ticket.id, authorUserId: user.id, body: dto.body, internal } });
    await this.audit(user, internal ? "SUPPORT_INTERNAL_NOTE_CREATED" : "SUPPORT_NOTE_CREATED", "SupportTicket", ticket.id, { noteId: note.id });
    await this.support.notifyTicket(ticket, "note");
    return { data: note };
  }

  @Post("tickets/:id/attachments")
  async attach(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: AttachSupportFileDto) {
    const ticket = await this.support.visibleTicket(user, id);
    await this.prisma.fileObject.findFirstOrThrow({ where: { id: dto.fileId, companyId: ticket.companyId } });
    const attachment = await this.prisma.supportTicketAttachment.upsert({
      where: { ticketId_fileId: { ticketId: ticket.id, fileId: dto.fileId } },
      update: {},
      create: { ticketId: ticket.id, fileId: dto.fileId }
    });
    await this.audit(user, "SUPPORT_ATTACHMENT_ADDED", "SupportTicket", ticket.id, { fileId: dto.fileId });
    return { data: attachment };
  }

  private async audit(user: RequestUser, action: string, entityType: string, entityId: string, metadata?: Record<string, unknown>) {
    await this.prisma.auditLog.create({ data: { companyId: user.companyId, actorUserId: user.id, action, entityType, entityId, metadata: metadata as Prisma.InputJsonValue | undefined } });
  }
}
