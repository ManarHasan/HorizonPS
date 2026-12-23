import { AttendanceStatus, OfficeValidationStatus, OrgUnitStatus } from "@prisma/client";
import { AttendanceService, calculateAttendanceStatus, ipMatchesHints } from "./attendance.service";

describe("calculateAttendanceStatus", () => {
  const company = { startTime: "08:00", gracePeriodMin: 10 };

  it("marks absent when there is no check-in", () => {
    expect(calculateAttendanceStatus(company, null, null)).toBe(AttendanceStatus.ABSENT);
  });

  it("marks missing checkout after check-in without checkout", () => {
    expect(calculateAttendanceStatus(company, new Date("2026-06-08T08:05:00"), null)).toBe(AttendanceStatus.MISSING_CHECKOUT);
  });

  it("marks late after the grace period when checkout exists", () => {
    expect(calculateAttendanceStatus(company, new Date("2026-06-08T08:30:00"), new Date("2026-06-08T16:00:00"))).toBe(AttendanceStatus.LATE);
  });

  it("marks present inside the grace period when checkout exists", () => {
    expect(calculateAttendanceStatus(company, new Date("2026-06-08T08:06:00"), new Date("2026-06-08T16:00:00"))).toBe(AttendanceStatus.PRESENT);
  });
});

describe("AttendanceService", () => {
  const service = new AttendanceService();
  const officeEmployee = {
    id: "employee-1",
    companyId: "company-1",
    userId: null,
    name: "Employee",
    email: "employee@example.com",
    phone: null,
    jobTitle: "Developer",
    departmentId: null,
    branchId: "branch-1",
    managerId: null,
    startDate: new Date("2026-01-01"),
    salaryOptional: null,
    status: "ACTIVE",
    leaveBalance: "14" as any,
    emergencyName: null,
    emergencyPhone: null,
    agreedDailyMinutes: 480,
    createdAt: new Date(),
    updatedAt: new Date(),
    branch: {
      id: "branch-1",
      companyId: "company-1",
      name: "Ramallah Office",
      city: "Ramallah",
      address: "Al-Masyoun",
      isPhysicalOffice: true,
      latitude: "31.9038" as any,
      longitude: "35.2034" as any,
      allowedRadiusMeters: 150,
      allowedIpCidrs: [],
      wifiHints: [],
      attendanceValidationEnabled: true,
      status: OrgUnitStatus.ACTIVE,
      createdAt: new Date(),
      updatedAt: new Date()
    }
  };

  it("calculates worked hours", () => {
    expect(service.workedHours(new Date("2026-06-08T08:00:00"), new Date("2026-06-08T16:30:00"))).toBe("8.50");
  });

  it("calculates late minutes after grace period", () => {
    expect(service.lateMinutes({ startTime: "08:00", gracePeriodMin: 10 }, new Date("2026-06-08T08:25:00"))).toBe(15);
  });

  it("uses weekend before absent for virtual rows", () => {
    expect(service.statusForVirtualDay({ weekendDays: [6, 0] }, new Date("2026-06-07T00:00:00"), false)).toBe(AttendanceStatus.WEEKEND);
  });

  it("uses holiday before weekend or leave for virtual rows", () => {
    expect(service.statusForVirtualDay({ weekendDays: [6, 0] }, new Date("2026-06-07T00:00:00"), true, true)).toBe(AttendanceStatus.HOLIDAY);
  });

  it("uses approved leave for virtual workdays", () => {
    expect(service.statusForVirtualDay({ weekendDays: [6, 0] }, new Date("2026-06-08T00:00:00"), true)).toBe(AttendanceStatus.ON_LEAVE);
  });

  it("builds virtual absent rows", () => {
    const row = service.buildRow({
      company: { weekendDays: [6, 0] },
      date: new Date("2026-06-08T00:00:00"),
      employee: {
        id: "employee-1",
        companyId: "company-1",
        userId: null,
        name: "Employee",
        email: "employee@example.com",
        phone: null,
        jobTitle: "Developer",
        departmentId: null,
        branchId: null,
        managerId: null,
        startDate: new Date("2026-01-01"),
        salaryOptional: null,
        status: "ACTIVE",
        leaveBalance: "14" as any,
        emergencyName: null,
        emergencyPhone: null,
        agreedDailyMinutes: 480,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      hasApprovedLeave: false
    });
    expect(row.virtual).toBe(true);
    expect(row.status).toBe(AttendanceStatus.ABSENT);
  });

  it("calculates manual net minutes after break", () => {
    const entries = service.validateManualEntries(new Date("2026-06-08T00:00:00"), [
      { workStart: "09:00", workEnd: "17:00", breakStart: "12:00", breakEnd: "13:00" }
    ]);
    expect(entries[0].netMinutes).toBe(420);
  });

  it("rejects breaks outside the work period", () => {
    expect(() => service.validateManualEntries(new Date("2026-06-08T00:00:00"), [
      { workStart: "09:00", workEnd: "17:00", breakStart: "08:30", breakEnd: "09:15" }
    ])).toThrow("break must be inside");
  });

  it("rejects overlapping manual work periods", () => {
    expect(() => service.validateManualEntries(new Date("2026-06-08T00:00:00"), [
      { workStart: "09:00", workEnd: "12:00" },
      { workStart: "11:30", workEnd: "17:00" }
    ])).toThrow("cannot overlap");
  });

  it("accepts multiple non-overlapping manual work periods", () => {
    const entries = service.validateManualEntries(new Date("2026-06-08T00:00:00"), [
      { workStart: "09:00", workEnd: "12:00" },
      { workStart: "13:00", workEnd: "17:00" }
    ]);
    expect(entries).toHaveLength(2);
    expect(entries.reduce((total, entry) => total + entry.netMinutes, 0)).toBe(420);
  });

  it("marks office validation valid inside radius", () => {
    const result = service.validateOffice(officeEmployee as any, { latitude: 31.9038, longitude: 35.2034, requestIp: "127.0.0.1" });
    expect(result.officeValidationStatus).toBe(OfficeValidationStatus.VALID);
  });

  it("marks office validation outside radius without blocking", () => {
    const result = service.validateOffice(officeEmployee as any, { latitude: 31.91, longitude: 35.21 });
    expect(result.officeValidationStatus).toBe(OfficeValidationStatus.OUTSIDE_RADIUS);
    expect(Number(result.officeDistanceMeters)).toBeGreaterThan(150);
  });

  it("marks missing location when validation is enabled", () => {
    const result = service.validateOffice(officeEmployee as any, {});
    expect(result.officeValidationStatus).toBe(OfficeValidationStatus.NO_LOCATION);
  });

  it("marks no assigned office when the employee has no branch", () => {
    const result = service.validateOffice({ ...officeEmployee, branch: null } as any, { latitude: 31.9038, longitude: 35.2034 });
    expect(result.officeValidationStatus).toBe(OfficeValidationStatus.NO_ASSIGNED_OFFICE);
  });

  it("matches exact and CIDR IP hints", () => {
    expect(ipMatchesHints("127.0.0.1", ["127.0.0.1"])).toBe(true);
    expect(ipMatchesHints("10.4.5.6", ["10.0.0.0/8"])).toBe(true);
    expect(ipMatchesHints("192.168.1.2", ["10.0.0.0/8"])).toBe(false);
  });

  it("builds an approved leave lookup for overlapping leave ranges", async () => {
    const prisma = {
      leaveRequest: {
        findMany: jest.fn().mockResolvedValue([
          {
            employeeId: "employee-1",
            startDate: new Date("2026-06-07T00:00:00"),
            endDate: new Date("2026-06-09T00:00:00")
          },
          {
            employeeId: "employee-2",
            startDate: new Date("2026-06-10T00:00:00"),
            endDate: new Date("2026-06-10T00:00:00")
          }
        ])
      }
    };

    const lookup = await service.approvedLeaveLookup(
      prisma as any,
      "company-1",
      new Date("2026-06-08T00:00:00"),
      new Date("2026-06-10T00:00:00"),
      ["employee-1", "employee-2"]
    );

    expect(prisma.leaveRequest.findMany).toHaveBeenCalledTimes(1);
    expect(lookup.has("employee-1", new Date("2026-06-08T00:00:00"))).toBe(true);
    expect(lookup.has("employee-1", new Date("2026-06-09T00:00:00"))).toBe(true);
    expect(lookup.has("employee-1", new Date("2026-06-10T00:00:00"))).toBe(false);
    expect(lookup.has("employee-2", new Date("2026-06-10T00:00:00"))).toBe(true);
  });

  it("skips leave queries when the employee set is empty", async () => {
    const prisma = { leaveRequest: { findMany: jest.fn() } };

    const lookup = await service.approvedLeaveLookup(
      prisma as any,
      "company-1",
      new Date("2026-06-08T00:00:00"),
      new Date("2026-06-08T00:00:00"),
      []
    );

    expect(prisma.leaveRequest.findMany).not.toHaveBeenCalled();
    expect(lookup.has("employee-1", new Date("2026-06-08T00:00:00"))).toBe(false);
  });
});
