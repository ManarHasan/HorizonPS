import { BadRequestException, ForbiddenException, Injectable } from "@nestjs/common";
import { LeaveRequestStatus, LeaveType, Prisma, UserRole } from "@prisma/client";
import { RequestUser } from "../../shared/current-user";

export function dateOnly(value: string | Date) {
  const source = typeof value === "string" ? new Date(value) : value;
  const date = new Date(source);
  date.setHours(0, 0, 0, 0);
  return date;
}

@Injectable()
export class LeaveService {
  calculateLeaveDays(startDate: Date, endDate: Date, weekendDays: number[], holidayDates: Set<number> = new Set()) {
    if (startDate > endDate) {
      throw new BadRequestException("Start date must be before or equal to end date.");
    }
    let days = 0;
    for (const cursor = new Date(startDate); cursor <= endDate; cursor.setDate(cursor.getDate() + 1)) {
      if (!weekendDays.includes(cursor.getDay()) && !holidayDates.has(cursor.getTime())) days += 1;
    }
    return Math.max(1, days);
  }

  ensureCanManageRequest(user: RequestUser, employee: { managerId: string | null }) {
    if (user.role === UserRole.OWNER || user.role === UserRole.HR_ADMIN) return;
    if (user.role === UserRole.MANAGER && employee.managerId === user.employeeId) return;
    throw new ForbiddenException("You cannot manage this employee's leave request.");
  }

  balanceDeltaForApproval(request: { status: LeaveRequestStatus; numberOfDays: Prisma.Decimal | number }, leaveType: Pick<LeaveType, "affectsBalance">) {
    if (!leaveType.affectsBalance || request.status === LeaveRequestStatus.APPROVED) return new Prisma.Decimal(0);
    return new Prisma.Decimal(request.numberOfDays).mul(-1);
  }
}
