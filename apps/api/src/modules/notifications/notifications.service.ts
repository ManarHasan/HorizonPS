import { Injectable } from "@nestjs/common";
import { Employee, UserRole } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

type NotificationInput = {
  companyId: string;
  userId: string;
  title: string;
  body: string;
  href?: string;
};

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: NotificationInput) {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const existing = await this.prisma.notification.findFirst({
      where: {
        companyId: input.companyId,
        userId: input.userId,
        title: input.title,
        href: input.href,
        createdAt: { gte: since }
      }
    });
    if (existing) return existing;
    return this.prisma.notification.create({ data: input });
  }

  async createForUsers(companyId: string, userIds: string[], title: string, body: string, href?: string) {
    const uniqueUserIds = [...new Set(userIds.filter(Boolean))];
    await Promise.all(uniqueUserIds.map((userId) => this.create({ companyId, userId, title, body, href })));
  }

  async companyHrUserIds(companyId: string) {
    const users = await this.prisma.user.findMany({
      where: { companyId, status: "ACTIVE", role: { in: [UserRole.OWNER, UserRole.HR_ADMIN] } },
      select: { id: true }
    });
    return users.map((user) => user.id);
  }

  async managerUserId(employee: Pick<Employee, "managerId">) {
    if (!employee.managerId) return null;
    const manager = await this.prisma.employee.findUnique({
      where: { id: employee.managerId },
      select: { account: { select: { id: true, status: true } } }
    });
    return manager?.account?.status === "ACTIVE" ? manager.account.id : null;
  }

  async notifyLeaveRequested(request: { id: string; companyId: string; employee: Pick<Employee, "name" | "managerId"> }) {
    const users = await this.companyHrUserIds(request.companyId);
    const managerUserId = await this.managerUserId(request.employee);
    if (managerUserId) users.push(managerUserId);
    await this.createForUsers(
      request.companyId,
      users,
      "Leave request submitted",
      `${request.employee.name} submitted a leave request.`,
      "/admin/leave"
    );
  }

  async notifyLeaveDecision(request: { companyId: string; status: string; employee: { account?: { id: string; status: string } | null } }) {
    if (request.employee.account?.status !== "ACTIVE") return;
    await this.create({
      companyId: request.companyId,
      userId: request.employee.account.id,
      title: `Leave request ${request.status.toLowerCase()}`,
      body: `Your leave request was ${request.status.toLowerCase()}.`,
      href: "/admin/leave"
    });
  }

  async notifyCandidateApplied(candidate: { id: string; companyId: string; name: string; job: { title: string; department?: { manager?: { account?: { id: string; status: string } | null } | null } | null } }) {
    const users = await this.companyHrUserIds(candidate.companyId);
    const managerAccount = candidate.job.department?.manager?.account;
    if (managerAccount?.status === "ACTIVE") users.push(managerAccount.id);
    await this.createForUsers(
      candidate.companyId,
      users,
      "New candidate application",
      `${candidate.name} applied for ${candidate.job.title}.`,
      `/admin/candidates/${candidate.id}`
    );
  }

  async notifyCandidateUpdated(candidate: { id: string; companyId: string; name: string; stage: string }, actorUserId: string) {
    const users = (await this.companyHrUserIds(candidate.companyId)).filter((id) => id !== actorUserId);
    await this.createForUsers(
      candidate.companyId,
      users,
      "Candidate pipeline updated",
      `${candidate.name} moved to ${candidate.stage}.`,
      `/admin/candidates/${candidate.id}`
    );
  }

  async notifyMissingCheckout(companyId: string, employee: { name: string; account?: { id: string; status: string } | null }, dateKey: string) {
    if (employee.account?.status !== "ACTIVE") return;
    await this.create({
      companyId,
      userId: employee.account.id,
      title: "Missing checkout",
      body: `Your attendance for ${dateKey} is missing a checkout time.`,
      href: "/app"
    });
  }
}
