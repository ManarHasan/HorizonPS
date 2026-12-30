import { ReportsController } from "./reports.controller";

describe("monthly attendance report", () => {
  it("keeps the saved days and lists an employee once when two holidays share a day", async () => {
    const prisma = {
      attendanceRecord: { findMany: async () => [{ id: "record-1", employeeId: "employee-1", date: new Date(2027, 2, 1), status: "PRESENT", lateMinutes: 0, corrections: [], employee: { name: "Employee User" } }] },
      attendanceTimeEntry: { groupBy: async () => [] },
      employee: { findMany: async () => [{ id: "employee-1", name: "Employee User" }] },
      companyHoliday: { findMany: async () => [{ date: new Date(2027, 2, 8) }, { date: new Date(2027, 2, 8) }] }
    };
    const controller = new ReportsController(prisma as any, {} as any);
    const { data } = await controller.monthlyAttendance({ companyId: "company-1" } as any, "2027-03");
    expect(data.records.map((row: any) => [row.date, row.status])).toEqual([["2027-03-01", "PRESENT"], ["2027-03-08", "HOLIDAY"]]);
  });
});
