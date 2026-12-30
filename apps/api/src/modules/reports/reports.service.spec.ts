import { BadRequestException } from "@nestjs/common";
import { ReportTemplate } from "@prisma/client";
import { ReportsService } from "./reports.service";

describe("ReportsService", () => {
  it("preserves selected column order and rejects unsupported columns", () => {
    const service = new ReportsService({} as any);
    const columns = service.selectColumns(ReportTemplate.EMPLOYEE_DIRECTORY, ["employee", "branch", "status"]);

    expect(columns.map((column) => column.key)).toEqual(["employee", "branch", "status"]);
    expect(() => service.selectColumns(ReportTemplate.EMPLOYEE_DIRECTORY, ["employee", "notReal"])).toThrow(BadRequestException);
  });

  it("builds tenant-scoped employee directory rows", async () => {
    const prisma = {
      employee: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: "employee-1",
            name: "Employee User",
            email: "employee@example.com",
            phone: "+970",
            jobTitle: "Developer",
            status: "ACTIVE",
            agreedDailyMinutes: 480,
            department: { name: "Engineering" },
            branch: { name: "Ramallah Office" },
            manager: { name: "Manager User" }
          }
        ])
      }
    };
    const service = new ReportsService(prisma as any);

    const rows = await service.rows("company-1", ReportTemplate.EMPLOYEE_DIRECTORY, { departmentIds: ["department-1"] });

    expect(prisma.employee.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ companyId: "company-1", departmentId: { in: ["department-1"] } })
    }));
    expect(rows[0]).toMatchObject({ employee: "Employee User", branch: "Ramallah Office", manager: "Manager User" });
  });

  it("shows the saved day and leaves the next month out of attendance rows", async () => {
    const findMany = jest.fn().mockResolvedValue([
      { id: "record-1", employeeId: "employee-1", date: new Date(2026, 5, 1), status: "PRESENT", lateMinutes: 0, corrections: [], employee: { name: "Employee User" } }
    ]);
    const service = new ReportsService({ attendanceRecord: { findMany }, attendanceTimeEntry: { groupBy: jest.fn().mockResolvedValue([]) } } as any);

    const rows: any[] = await service.rows("company-1", ReportTemplate.ATTENDANCE, { month: "2026-06" });

    expect(rows[0].date).toBe("2026-06-01");
    expect(findMany.mock.calls[0][0].where.date).toEqual({ gte: new Date(2026, 5, 1), lt: new Date(2026, 6, 1) });
  });

  it("shows holidays on the saved day", async () => {
    const prisma = {
      companyHoliday: { findMany: jest.fn().mockResolvedValue([{ date: new Date(2027, 0, 1), nameEn: "New Year's Day", type: "PUBLIC", observed: true }]) },
      employee: { count: jest.fn().mockResolvedValue(3) },
      attendanceRecord: { groupBy: jest.fn().mockResolvedValue([]) }
    };
    const rows: any[] = await new ReportsService(prisma as any).rows("company-1", ReportTemplate.HOLIDAY_IMPACT, { year: 2027 });
    expect(rows[0].date).toBe("2027-01-01");
  });
});
