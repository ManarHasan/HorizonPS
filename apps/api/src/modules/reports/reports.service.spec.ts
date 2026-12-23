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
});
