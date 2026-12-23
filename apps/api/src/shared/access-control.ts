import { ForbiddenException } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { RequestUser } from "./current-user";

export function requireCompanyUser(user: RequestUser) {
  if (!user.companyId) {
    throw new ForbiddenException("A company workspace is required for this action.");
  }
  return user.companyId;
}

export function managerEmployeeScope(user: RequestUser) {
  return user.role === UserRole.MANAGER ? { managerId: user.employeeId ?? "__none__" } : {};
}

export function managerCandidateScope(user: RequestUser) {
  return user.role === UserRole.MANAGER
    ? { job: { department: { managerId: user.employeeId ?? "__none__" } } }
    : {};
}
