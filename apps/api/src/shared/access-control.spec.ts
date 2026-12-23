import { UserRole } from "@prisma/client";
import { managerCandidateScope, managerEmployeeScope, requireCompanyUser } from "./access-control";
import { RequestUser } from "./current-user";

const baseUser: RequestUser = {
  id: "user-1",
  companyId: "company-1",
  employeeId: "employee-1",
  email: "user@example.com",
  role: UserRole.MANAGER
};

describe("access-control helpers", () => {
  it("requires a company workspace", () => {
    expect(requireCompanyUser(baseUser)).toBe("company-1");
    expect(() => requireCompanyUser({ ...baseUser, companyId: null })).toThrow("company workspace");
  });

  it("scopes manager employee access to direct reports", () => {
    expect(managerEmployeeScope(baseUser)).toEqual({ managerId: "employee-1" });
    expect(managerEmployeeScope({ ...baseUser, role: UserRole.HR_ADMIN })).toEqual({});
  });

  it("scopes manager candidate access through managed departments", () => {
    expect(managerCandidateScope(baseUser)).toEqual({ job: { department: { managerId: "employee-1" } } });
    expect(managerCandidateScope({ ...baseUser, role: UserRole.OWNER })).toEqual({});
  });
});
