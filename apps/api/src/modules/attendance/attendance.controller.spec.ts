import { AttendanceStatus } from "@prisma/client";
import { AttendanceController } from "./attendance.controller";
import { AttendanceService } from "./attendance.service";

function employee(id: string) {
  return {
    id,
    companyId: "company-1",
    userId: null,
    name: id,
    email: `${id}@example.com`,
    phone: null,
    jobTitle: "Developer",
    departmentId: null,
    branchId: null,
    managerId: null,
    startDate: new Date("2026-01-01T00:00:00"),
    salaryOptional: null,
    status: "ACTIVE",
    leaveBalance: "14" as any,
    emergencyName: null,
    emergencyPhone: null,
    agreedDailyMinutes: 480,
    createdAt: new Date(),
    updatedAt: new Date(),
    department: null,
    branch: null,
    account: null,
    manager: null
  };
}

function user() {
  return {
    id: "user-1",
    companyId: "company-1",
    employeeId: "employee-1",
    name: "User",
    email: "user@example.com",
    role: "OWNER"
  };
}

describe("AttendanceController approved leave batching", () => {
  function createController(overrides: {
    employees?: Array<Record<string, unknown>>;
    employee?: Record<string, unknown>;
    leaves?: Array<{ employeeId: string; startDate: Date; endDate: Date }>;
    records?: Array<Record<string, unknown>>;
    entries?: Array<Record<string, unknown>>;
  } = {}) {
    const prisma = {
      company: {
        findUniqueOrThrow: jest.fn().mockResolvedValue({
          id: "company-1",
          weekendDays: [6, 0],
          manualTimesheetEnabled: true
        })
      },
      employee: {
        findMany: jest.fn().mockResolvedValue(overrides.employees ?? [employee("employee-1"), employee("employee-2")]),
        findFirstOrThrow: jest.fn().mockResolvedValue(overrides.employee ?? employee("employee-1"))
      },
      attendanceRecord: {
        findMany: jest.fn().mockResolvedValue(overrides.records ?? [])
      },
      attendanceTimeEntry: {
        findMany: jest.fn().mockResolvedValue(overrides.entries ?? [])
      },
      leaveRequest: {
        findMany: jest.fn().mockResolvedValue(overrides.leaves ?? [])
      }
    };
    const controller = new AttendanceController(
      prisma as any,
      new AttendanceService(),
      { notifyMissingCheckout: jest.fn() } as any,
      { observedHolidayDates: jest.fn().mockResolvedValue(new Set()) } as any
    );
    return { controller, prisma };
  }

  it("builds dashboard rows with one leave query for many employees", async () => {
    const { controller, prisma } = createController({
      leaves: [{
        employeeId: "employee-1",
        startDate: new Date("2026-06-08T00:00:00"),
        endDate: new Date("2026-06-08T00:00:00")
      }]
    });

    const rows = await (controller as any).rowsForDate(user(), new Date("2026-06-08T00:00:00"), {});

    expect(prisma.leaveRequest.findMany).toHaveBeenCalledTimes(1);
    expect(rows).toHaveLength(2);
    expect(rows[0].status).toBe(AttendanceStatus.ON_LEAVE);
    expect(rows[1].status).toBe(AttendanceStatus.ABSENT);
  });

  it("builds employee history with one leave query for the requested range", async () => {
    const { controller, prisma } = createController({
      leaves: [{
        employeeId: "employee-1",
        startDate: new Date("2026-06-09T00:00:00"),
        endDate: new Date("2026-06-09T00:00:00")
      }]
    });

    const rows = await (controller as any).historyForEmployee(user(), "employee-1", {
      from: "2026-06-08",
      to: "2026-06-10"
    });

    expect(prisma.leaveRequest.findMany).toHaveBeenCalledTimes(1);
    expect(rows.find((row: any) => row.date.getTime() === new Date("2026-06-09T00:00:00").getTime())?.status).toBe(AttendanceStatus.ON_LEAVE);
  });

  it("builds monthly timesheets with one leave query and zero target minutes for leave days", async () => {
    const { controller, prisma } = createController({
      leaves: [{
        employeeId: "employee-1",
        startDate: new Date("2026-06-15T00:00:00"),
        endDate: new Date("2026-06-15T00:00:00")
      }]
    });

    const timesheet = await (controller as any).monthlyTimesheet(user(), "employee-1", "2026-06");
    const leaveDay = timesheet.rows.find((row: any) => row.date === "2026-06-15");

    expect(prisma.leaveRequest.findMany).toHaveBeenCalledTimes(1);
    expect(leaveDay.targetMinutes).toBe(0);
    expect(leaveDay.status).toBe(AttendanceStatus.ON_LEAVE);
  });
});
