import { ForbiddenException } from "@nestjs/common";
import { LeaveRequestStatus, UserRole } from "@prisma/client";
import { LeaveService } from "./leave.service";

describe("LeaveService", () => {
  const service = new LeaveService();

  it("calculates leave days excluding company weekends", () => {
    const days = service.calculateLeaveDays(
      new Date("2026-06-12T00:00:00"),
      new Date("2026-06-16T00:00:00"),
      [6, 0]
    );
    expect(days).toBe(3);
  });

  it("calculates leave days excluding observed holidays", () => {
    const holidayDates = new Set([new Date("2026-06-15T00:00:00").getTime()]);
    const days = service.calculateLeaveDays(
      new Date("2026-06-12T00:00:00"),
      new Date("2026-06-16T00:00:00"),
      [6, 0],
      holidayDates
    );
    expect(days).toBe(2);
  });

  it("rejects end dates before start dates", () => {
    expect(() => service.calculateLeaveDays(
      new Date("2026-06-16T00:00:00"),
      new Date("2026-06-12T00:00:00"),
      [6, 0]
    )).toThrow("Start date");
  });

  it("allows manager approval for direct reports", () => {
    expect(() => service.ensureCanManageRequest({
      id: "manager-user",
      companyId: "company-1",
      employeeId: "manager-employee",
      email: "manager@example.com",
      role: UserRole.MANAGER
    }, { managerId: "manager-employee" })).not.toThrow();
  });

  it("rejects manager approval for unrelated employees", () => {
    expect(() => service.ensureCanManageRequest({
      id: "manager-user",
      companyId: "company-1",
      employeeId: "manager-employee",
      email: "manager@example.com",
      role: UserRole.MANAGER
    }, { managerId: "another-manager" })).toThrow(ForbiddenException);
  });

  it("deducts balance only for first approval of balance-affecting leave", () => {
    expect(service.balanceDeltaForApproval({ status: LeaveRequestStatus.PENDING, numberOfDays: 2 }, { affectsBalance: true }).toNumber()).toBe(-2);
    expect(service.balanceDeltaForApproval({ status: LeaveRequestStatus.APPROVED, numberOfDays: 2 }, { affectsBalance: true }).toNumber()).toBe(0);
    expect(service.balanceDeltaForApproval({ status: LeaveRequestStatus.PENDING, numberOfDays: 2 }, { affectsBalance: false }).toNumber()).toBe(0);
  });
});
