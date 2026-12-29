import { UserRole } from "@prisma/client";
import { EmployeesController } from "./employees.controller";

describe("EmployeesController list", () => {
  it("returns meta beside data and orders pages deterministically", async () => {
    const prisma = {
      employee: { findMany: jest.fn().mockResolvedValue([{ id: "emp-101" }]), count: jest.fn().mockResolvedValue(101) }
    };
    const controller = new EmployeesController(prisma as any, {} as any);

    const result = await controller.list({ id: "user-1", companyId: "company-1", role: UserRole.OWNER } as any, { page: 2, limit: 100, sortOrder: "asc" });

    expect(result).toEqual({ data: [{ id: "emp-101" }], meta: { page: 2, limit: 100, total: 101, totalPages: 2 } });
    expect(prisma.employee.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 100, take: 100, orderBy: [{ name: "asc" }, { id: "asc" }] })
    );
  });
});
