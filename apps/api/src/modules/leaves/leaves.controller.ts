import { BadRequestException, Body, Controller, Get, Param, Patch, Post } from "@nestjs/common";
import { IsBoolean, IsDateString, IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min } from "class-validator";
import { Prisma, UserRole } from "@prisma/client";
import { managerEmployeeScope } from "../../shared/access-control";
import { CurrentUser, RequestUser } from "../../shared/current-user";
import { Roles } from "../../shared/roles.decorator";
import { NotificationsService } from "../notifications/notifications.service";
import { PoliciesService } from "../policies/policies.service";
import { PrismaService } from "../prisma/prisma.service";
import { dateOnly, LeaveService } from "./leave.service";

class RequestLeaveDto {
  @IsString()
  leaveTypeId!: string;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsString()
  @IsNotEmpty()
  reason!: string;
}

class CreateLeaveTypeDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsOptional()
  @IsBoolean()
  affectsBalance?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(365)
  defaultAnnualDays?: number;

  @IsOptional()
  @IsBoolean()
  requiresAttachment?: boolean;
}

class UpdateLeaveTypeDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsBoolean()
  affectsBalance?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(365)
  defaultAnnualDays?: number;

  @IsOptional()
  @IsBoolean()
  requiresAttachment?: boolean;
}

class RejectLeaveDto {
  @IsString()
  @IsNotEmpty()
  reason!: string;
}

class BalanceAdjustmentDto {
  @IsString()
  employeeId!: string;

  @IsNumber()
  @Min(-365)
  @Max(365)
  days!: number;

  @IsString()
  @IsNotEmpty()
  reason!: string;
}

@Controller("leave")
export class LeavesController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly leave: LeaveService,
    private readonly notifications: NotificationsService,
    private readonly policies: PoliciesService
  ) {}

  @Get("types")
  async types(@CurrentUser() user: RequestUser) {
    return {
      data: await this.prisma.leaveType.findMany({
        where: { companyId: user.companyId! },
        orderBy: { name: "asc" }
      })
    };
  }

  @Post("types")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async createType(@CurrentUser() user: RequestUser, @Body() dto: CreateLeaveTypeDto) {
    const leaveType = await this.prisma.leaveType.create({
      data: {
        companyId: user.companyId!,
        name: dto.name,
        affectsBalance: dto.affectsBalance ?? true,
        defaultAnnualDays: dto.defaultAnnualDays,
        requiresAttachment: dto.requiresAttachment ?? false
      }
    });
    await this.audit(user, "LEAVE_TYPE_CREATED", "LeaveType", leaveType.id, { after: leaveType });
    return { data: leaveType };
  }

  @Patch("types/:id")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async updateType(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: UpdateLeaveTypeDto) {
    const before = await this.prisma.leaveType.findFirstOrThrow({ where: { id, companyId: user.companyId! } });
    const leaveType = await this.prisma.leaveType.update({
      where: { id: before.id },
      data: dto
    });
    await this.audit(user, "LEAVE_TYPE_UPDATED", "LeaveType", leaveType.id, { before, after: leaveType });
    return { data: leaveType };
  }

  @Get("balances")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN, UserRole.MANAGER)
  async balances(@CurrentUser() user: RequestUser) {
    return {
      data: await this.prisma.employee.findMany({
        where: { companyId: user.companyId!, ...managerEmployeeScope(user) },
        select: {
          id: true,
          name: true,
          email: true,
          jobTitle: true,
          leaveBalance: true,
          managerId: true,
          department: true,
          branch: true
        },
        orderBy: { name: "asc" }
      })
    };
  }

  @Post("balance-adjustments")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async adjustBalance(@CurrentUser() user: RequestUser, @Body() dto: BalanceAdjustmentDto) {
    const employee = await this.prisma.employee.findFirstOrThrow({ where: { id: dto.employeeId, companyId: user.companyId! } });
    const result = await this.prisma.$transaction(async (tx) => {
      const adjustment = await tx.leaveBalanceAdjustment.create({
        data: {
          employeeId: employee.id,
          adjustedById: user.id,
          days: dto.days,
          reason: dto.reason
        }
      });
      const updatedEmployee = await tx.employee.update({
        where: { id: employee.id },
        data: { leaveBalance: { increment: dto.days } }
      });
      await tx.auditLog.create({
        data: {
          companyId: user.companyId,
          actorUserId: user.id,
          action: "LEAVE_BALANCE_ADJUSTED",
          entityType: "Employee",
          entityId: employee.id,
          metadata: { beforeBalance: employee.leaveBalance, afterBalance: updatedEmployee.leaveBalance, adjustment }
        }
      });
      return { adjustment, employee: updatedEmployee };
    });
    return { data: result };
  }

  @Get("requests")
  async requests(@CurrentUser() user: RequestUser) {
    const where = user.role === UserRole.EMPLOYEE
      ? { companyId: user.companyId!, employeeId: user.employeeId! }
      : { companyId: user.companyId!, employee: managerEmployeeScope(user) };
    return {
      data: await this.prisma.leaveRequest.findMany({
        where,
        include: { employee: { include: { department: true, branch: true } }, leaveType: true },
        orderBy: { createdAt: "desc" }
      })
    };
  }

  @Post("requests")
  @Roles(UserRole.EMPLOYEE, UserRole.MANAGER, UserRole.HR_ADMIN, UserRole.OWNER)
  async request(@CurrentUser() user: RequestUser, @Body() dto: RequestLeaveDto) {
    if (!user.employeeId) throw new BadRequestException("No employee profile is linked to this user.");
    const leaveType = await this.prisma.leaveType.findFirstOrThrow({ where: { id: dto.leaveTypeId, companyId: user.companyId! } });
    const company = await this.prisma.company.findUniqueOrThrow({ where: { id: user.companyId! } });
    const startDate = dateOnly(dto.startDate);
    const endDate = dateOnly(dto.endDate);
    const holidayDates = await this.policies.observedHolidayDates(user.companyId!, startDate, endDate);
    const numberOfDays = this.leave.calculateLeaveDays(startDate, endDate, company.weekendDays, holidayDates);
    const request = await this.prisma.leaveRequest.create({
      data: {
        companyId: user.companyId!,
        employeeId: user.employeeId,
        leaveTypeId: leaveType.id,
        startDate,
        endDate,
        numberOfDays,
        reason: dto.reason
      },
      include: { employee: true, leaveType: true }
    });
    await this.audit(user, "LEAVE_REQUEST_CREATED", "LeaveRequest", request.id, { after: request });
    await this.notifications.notifyLeaveRequested(request);
    return { data: request };
  }

  @Patch("requests/:id/approve")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN, UserRole.MANAGER)
  async approve(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    const existing = await this.prisma.leaveRequest.findFirstOrThrow({
      where: { id, companyId: user.companyId! },
      include: { employee: true, leaveType: true }
    });
    this.leave.ensureCanManageRequest(user, existing.employee);
    const balanceDelta = this.leave.balanceDeltaForApproval(existing, existing.leaveType);
    const request = await this.prisma.$transaction(async (tx) => {
      if (!balanceDelta.equals(0)) {
        await tx.employee.update({
          where: { id: existing.employeeId },
          data: { leaveBalance: { increment: balanceDelta } }
        });
      }
      const updated = await tx.leaveRequest.update({
        where: { id: existing.id },
        data: { status: "APPROVED", approvedById: user.id, rejectionReason: null },
        include: { employee: { include: { account: true } }, leaveType: true }
      });
      await tx.auditLog.create({
        data: {
          companyId: user.companyId,
          actorUserId: user.id,
          action: "LEAVE_REQUEST_APPROVED",
          entityType: "LeaveRequest",
          entityId: existing.id,
          metadata: { before: existing, after: updated, balanceDelta }
        }
      });
      return updated;
    });
    await this.notifications.notifyLeaveDecision(request);
    return { data: request };
  }

  @Patch("requests/:id/reject")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN, UserRole.MANAGER)
  async reject(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: RejectLeaveDto) {
    const existing = await this.prisma.leaveRequest.findFirstOrThrow({
      where: { id, companyId: user.companyId! },
      include: { employee: true, leaveType: true }
    });
    this.leave.ensureCanManageRequest(user, existing.employee);
    const request = await this.prisma.leaveRequest.update({
      where: { id: existing.id },
      data: { status: "REJECTED", approvedById: user.id, rejectionReason: dto.reason },
      include: { employee: { include: { account: true } }, leaveType: true }
    });
    await this.audit(user, "LEAVE_REQUEST_REJECTED", "LeaveRequest", request.id, { before: existing, after: request });
    await this.notifications.notifyLeaveDecision(request);
    return { data: request };
  }

  private async audit(user: RequestUser, action: string, entityType: string, entityId: string, metadata?: Record<string, unknown>) {
    await this.prisma.auditLog.create({
      data: { companyId: user.companyId, actorUserId: user.id, action, entityType, entityId, metadata: metadata as Prisma.InputJsonValue | undefined }
    });
  }
}
