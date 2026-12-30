import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { AttendanceStatus, EmploymentStatus, LeaveRequestStatus, OfficeValidationStatus, Prisma, ReportDefinition, ReportTemplate } from "@prisma/client";
import { calendarDate } from "../../shared/calendar-date";
import { PrismaService } from "../prisma/prisma.service";

export type ReportColumn = { key: string; labelEn: string; labelAr: string; type: "text" | "number" | "date" | "datetime" | "boolean" };
type Filters = Record<string, any>;

function dateOnly(value?: string, fallback?: Date) {
  if (!value) return fallback ?? new Date();
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function monthRange(month?: string) {
  const target = month && /^\d{4}-\d{2}$/.test(month) ? month : calendarDate(new Date()).slice(0, 7);
  const [year, monthIndex] = target.split("-").map(Number);
  return { target, start: new Date(year, monthIndex - 1, 1), end: new Date(year, monthIndex, 1) };
}

function yearRange(year?: string | number) {
  const target = Number(year) || new Date().getFullYear();
  return { target, start: new Date(target, 0, 1), end: new Date(target + 1, 0, 1) };
}

function numberValue(value: unknown) {
  if (value == null) return null;
  return Number(value);
}

export const reportRegistry: Record<ReportTemplate, { columns: ReportColumn[]; defaults: string[] }> = {
  ATTENDANCE: {
    defaults: ["date", "employee", "department", "branch", "status", "officeValidationStatus", "workedHours", "manualHours", "lateMinutes", "corrected"],
    columns: [
      { key: "date", labelEn: "Date", labelAr: "التاريخ", type: "date" },
      { key: "employee", labelEn: "Employee", labelAr: "الموظف", type: "text" },
      { key: "department", labelEn: "Department", labelAr: "القسم", type: "text" },
      { key: "branch", labelEn: "Branch", labelAr: "الفرع", type: "text" },
      { key: "status", labelEn: "Status", labelAr: "الحالة", type: "text" },
      { key: "officeValidationStatus", labelEn: "Office Validation", labelAr: "التحقق من المكتب", type: "text" },
      { key: "checkIn", labelEn: "Check In", labelAr: "تسجيل الحضور", type: "datetime" },
      { key: "checkOut", labelEn: "Check Out", labelAr: "تسجيل الانصراف", type: "datetime" },
      { key: "workedHours", labelEn: "Worked Hours", labelAr: "ساعات العمل", type: "number" },
      { key: "manualHours", labelEn: "Manual Hours", labelAr: "ساعات يدوية", type: "number" },
      { key: "lateMinutes", labelEn: "Late Minutes", labelAr: "دقائق التأخير", type: "number" },
      { key: "corrected", labelEn: "Corrected", labelAr: "مصصح", type: "boolean" },
      { key: "correctionReason", labelEn: "Correction Reason", labelAr: "سبب التصحيح", type: "text" }
    ]
  },
  LATENESS_ABSENCE: {
    defaults: ["date", "employee", "department", "branch", "status", "officeValidationStatus", "lateMinutes", "correctionReason"],
    columns: []
  },
  LEAVE_BALANCE: {
    defaults: ["employee", "department", "branch", "jobTitle", "usedBalanceDays", "usedNonBalanceDays", "pendingDays", "remainingBalance"],
    columns: [
      { key: "employee", labelEn: "Employee", labelAr: "الموظف", type: "text" },
      { key: "department", labelEn: "Department", labelAr: "القسم", type: "text" },
      { key: "branch", labelEn: "Branch", labelAr: "الفرع", type: "text" },
      { key: "jobTitle", labelEn: "Job Title", labelAr: "المسمى الوظيفي", type: "text" },
      { key: "usedBalanceDays", labelEn: "Used Balance Leave", labelAr: "الرصيد المستخدم", type: "number" },
      { key: "usedNonBalanceDays", labelEn: "Non Balance Leave", labelAr: "لا يؤثر على الرصيد", type: "number" },
      { key: "pendingDays", labelEn: "Pending Days", labelAr: "أيام قيد الانتظار", type: "number" },
      { key: "remainingBalance", labelEn: "Remaining Balance", labelAr: "الرصيد المتبقي", type: "number" }
    ]
  },
  PAYROLL_SUMMARY: {
    defaults: ["month", "employee", "department", "branch", "currency", "grossPay", "pitDeduction", "otherDeductions", "netPay", "status"],
    columns: [
      { key: "month", labelEn: "Month", labelAr: "الشهر", type: "text" },
      { key: "employee", labelEn: "Employee", labelAr: "الموظف", type: "text" },
      { key: "department", labelEn: "Department", labelAr: "القسم", type: "text" },
      { key: "branch", labelEn: "Branch", labelAr: "الفرع", type: "text" },
      { key: "currency", labelEn: "Currency", labelAr: "العملة", type: "text" },
      { key: "grossPay", labelEn: "Gross", labelAr: "الإجمالي", type: "number" },
      { key: "pitDeduction", labelEn: "PIT", labelAr: "ضريبة الدخل", type: "number" },
      { key: "otherDeductions", labelEn: "Deductions", labelAr: "الخصومات", type: "number" },
      { key: "netPay", labelEn: "Net", labelAr: "الصافي", type: "number" },
      { key: "status", labelEn: "Status", labelAr: "الحالة", type: "text" }
    ]
  },
  EMPLOYEE_DIRECTORY: {
    defaults: ["employee", "email", "phone", "jobTitle", "department", "branch", "manager", "status", "agreedDailyMinutes"],
    columns: [
      { key: "employee", labelEn: "Employee", labelAr: "الموظف", type: "text" },
      { key: "email", labelEn: "Email", labelAr: "البريد الإلكتروني", type: "text" },
      { key: "phone", labelEn: "Phone", labelAr: "الهاتف", type: "text" },
      { key: "jobTitle", labelEn: "Job Title", labelAr: "المسمى الوظيفي", type: "text" },
      { key: "department", labelEn: "Department", labelAr: "القسم", type: "text" },
      { key: "branch", labelEn: "Branch", labelAr: "الفرع", type: "text" },
      { key: "manager", labelEn: "Manager", labelAr: "المدير", type: "text" },
      { key: "status", labelEn: "Status", labelAr: "الحالة", type: "text" },
      { key: "agreedDailyMinutes", labelEn: "Daily Minutes", labelAr: "الدقائق اليومية", type: "number" }
    ]
  },
  HOLIDAY_IMPACT: {
    defaults: ["date", "holiday", "type", "observed", "activeEmployees", "holidayRows"],
    columns: [
      { key: "date", labelEn: "Date", labelAr: "التاريخ", type: "date" },
      { key: "holiday", labelEn: "Holiday", labelAr: "العطلة", type: "text" },
      { key: "type", labelEn: "Type", labelAr: "النوع", type: "text" },
      { key: "observed", labelEn: "Observed", labelAr: "معتمدة", type: "boolean" },
      { key: "activeEmployees", labelEn: "Active Employees", labelAr: "الموظفون النشطون", type: "number" },
      { key: "holidayRows", labelEn: "Holiday Attendance Rows", labelAr: "صفوف حضور العطلة", type: "number" }
    ]
  }
};
reportRegistry.LATENESS_ABSENCE.columns = reportRegistry.ATTENDANCE.columns;

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  templateMetadata() {
    return Object.entries(reportRegistry).map(([template, value]) => ({ template, columns: value.columns, defaultColumns: value.defaults }));
  }

  selectColumns(template: ReportTemplate, requested?: unknown): ReportColumn[] {
    const registry = reportRegistry[template];
    const keys = Array.isArray(requested) && requested.length ? requested.map(String) : registry.defaults;
    const allowed = new Map(registry.columns.map((column) => [column.key, column]));
    const unsupported = keys.filter((key) => !allowed.has(key));
    if (unsupported.length) throw new BadRequestException(`Unsupported report columns: ${unsupported.join(", ")}`);
    return keys.map((key) => allowed.get(key)!);
  }

  async runDefinition(definition: ReportDefinition) {
    const filters = (definition.filters ?? {}) as Filters;
    const columns = this.selectColumns(definition.template, definition.columns);
    const rows = await this.rows(definition.companyId, definition.template, filters);
    return { definition, columns, rows, totals: { rows: rows.length } };
  }

  async rows(companyId: string, template: ReportTemplate, filters: Filters) {
    if (template === ReportTemplate.ATTENDANCE || template === ReportTemplate.LATENESS_ABSENCE) {
      const rows = await this.attendanceRows(companyId, filters);
      if (template === ReportTemplate.LATENESS_ABSENCE) {
        return rows.filter((row) => row.status === AttendanceStatus.LATE || row.status === AttendanceStatus.ABSENT || row.status === AttendanceStatus.MISSING_CHECKOUT ||
          !["VALID", "NOT_REQUIRED"].includes(row.officeValidationStatus));
      }
      return rows;
    }
    if (template === ReportTemplate.LEAVE_BALANCE) return this.leaveBalanceRows(companyId, filters);
    if (template === ReportTemplate.PAYROLL_SUMMARY) return this.payrollRows(companyId, filters);
    if (template === ReportTemplate.EMPLOYEE_DIRECTORY) return this.employeeRows(companyId, filters);
    if (template === ReportTemplate.HOLIDAY_IMPACT) return this.holidayImpactRows(companyId, filters);
    throw new NotFoundException("Report template not found.");
  }

  private async attendanceRows(companyId: string, filters: Filters) {
    const range = filters.month ? monthRange(filters.month) : { start: dateOnly(filters.from, new Date(new Date().getFullYear(), new Date().getMonth(), 1)), end: dateOnly(filters.to, new Date()), target: "" };
    // A month ends at the start of the next one, which must not be included; a chosen "to" day must be.
    const date = filters.month ? { gte: range.start, lt: range.end } : { gte: range.start, lte: range.end };
    const records = await this.prisma.attendanceRecord.findMany({
      where: {
        companyId,
        date,
        ...(filters.statuses?.length ? { status: { in: filters.statuses as AttendanceStatus[] } } : {}),
        ...(filters.officeValidationStatuses?.length ? { officeValidationStatus: { in: filters.officeValidationStatuses as OfficeValidationStatus[] } } : {}),
        employee: {
          ...(filters.employeeIds?.length ? { id: { in: filters.employeeIds } } : {}),
          ...(filters.departmentIds?.length ? { departmentId: { in: filters.departmentIds } } : {}),
          ...(filters.branchIds?.length ? { branchId: { in: filters.branchIds } } : {})
        }
      },
      include: { employee: { include: { department: true, branch: true } }, corrections: true },
      orderBy: [{ date: "asc" }]
    });
    const manualEntries = await this.prisma.attendanceTimeEntry.groupBy({
      by: ["employeeId", "date"],
      where: { companyId, date },
      _sum: { netMinutes: true }
    });
    const manualByEmployeeDate = new Map(manualEntries.map((entry) => [`${entry.employeeId}:${entry.date.getTime()}`, entry._sum.netMinutes ?? 0]));
    return records.map((record) => ({
      id: record.id,
      date: calendarDate(record.date),
      employee: record.employee.name,
      employeeId: record.employeeId,
      department: record.employee.department?.name ?? "",
      branch: record.employee.branch?.name ?? "",
      status: record.status,
      officeValidationStatus: record.officeValidationStatus,
      checkIn: record.checkIn,
      checkOut: record.checkOut,
      workedHours: numberValue(record.workedHours),
      manualHours: (manualByEmployeeDate.get(`${record.employeeId}:${record.date.getTime()}`) ?? 0) / 60,
      lateMinutes: record.lateMinutes,
      corrected: !!record.manualEditReason || record.corrections.length > 0,
      correctionReason: record.manualEditReason ?? record.officeExceptionReason ?? ""
    }));
  }

  private async leaveBalanceRows(companyId: string, filters: Filters) {
    const range = yearRange(filters.year);
    const [employees, requests] = await Promise.all([
      this.prisma.employee.findMany({
        where: {
          companyId,
          ...(filters.employeeIds?.length ? { id: { in: filters.employeeIds } } : {}),
          ...(filters.departmentIds?.length ? { departmentId: { in: filters.departmentIds } } : {}),
          ...(filters.branchIds?.length ? { branchId: { in: filters.branchIds } } : {})
        },
        include: { department: true, branch: true },
        orderBy: { name: "asc" }
      }),
      this.prisma.leaveRequest.findMany({
        where: { companyId, startDate: { gte: range.start, lt: range.end }, ...(filters.leaveStatuses?.length ? { status: { in: filters.leaveStatuses as LeaveRequestStatus[] } } : {}) },
        include: { leaveType: true }
      })
    ]);
    return employees.map((employee) => {
      const employeeRequests = requests.filter((request) => request.employeeId === employee.id);
      const approved = employeeRequests.filter((request) => request.status === LeaveRequestStatus.APPROVED);
      const pending = employeeRequests.filter((request) => request.status === LeaveRequestStatus.PENDING);
      return {
        employeeId: employee.id,
        employee: employee.name,
        department: employee.department?.name ?? "",
        branch: employee.branch?.name ?? "",
        jobTitle: employee.jobTitle,
        usedBalanceDays: approved.filter((request) => request.leaveType.affectsBalance).reduce((total, request) => total + Number(request.numberOfDays), 0),
        usedNonBalanceDays: approved.filter((request) => !request.leaveType.affectsBalance).reduce((total, request) => total + Number(request.numberOfDays), 0),
        pendingDays: pending.reduce((total, request) => total + Number(request.numberOfDays), 0),
        remainingBalance: Number(employee.leaveBalance)
      };
    });
  }

  private async payrollRows(companyId: string, filters: Filters) {
    const runs = await this.prisma.payrollRun.findMany({
      where: {
        companyId,
        ...(filters.month ? { period: { month: filters.month } } : {}),
        ...(filters.payrollStatuses?.length ? { status: { in: filters.payrollStatuses } } : {}),
        ...(filters.payrollRunId ? { id: filters.payrollRunId } : {})
      },
      include: { period: true, employeeSnapshots: true },
      orderBy: { createdAt: "desc" }
    });
    return runs.flatMap((run) => run.employeeSnapshots.map((snapshot) => ({
      month: run.period.month,
      employee: snapshot.employeeName,
      employeeId: snapshot.employeeId,
      department: snapshot.departmentName ?? "",
      branch: snapshot.branchName ?? "",
      currency: snapshot.currency,
      grossPay: Number(snapshot.grossPay),
      pitDeduction: Number(snapshot.pitDeduction),
      otherDeductions: Number(snapshot.otherDeductions),
      netPay: Number(snapshot.netPay),
      status: run.status
    })));
  }

  private async employeeRows(companyId: string, filters: Filters) {
    const employees = await this.prisma.employee.findMany({
      where: {
        companyId,
        ...(filters.employeeIds?.length ? { id: { in: filters.employeeIds } } : {}),
        ...(filters.departmentIds?.length ? { departmentId: { in: filters.departmentIds } } : {}),
        ...(filters.branchIds?.length ? { branchId: { in: filters.branchIds } } : {}),
        ...(filters.employeeStatuses?.length ? { status: { in: filters.employeeStatuses as EmploymentStatus[] } } : {})
      },
      include: { department: true, branch: true, manager: true },
      orderBy: { name: "asc" }
    });
    return employees.map((employee) => ({
      employeeId: employee.id,
      employee: employee.name,
      email: employee.email,
      phone: employee.phone ?? "",
      jobTitle: employee.jobTitle,
      department: employee.department?.name ?? "",
      branch: employee.branch?.name ?? "",
      manager: employee.manager?.name ?? "",
      status: employee.status,
      agreedDailyMinutes: employee.agreedDailyMinutes
    }));
  }

  private async holidayImpactRows(companyId: string, filters: Filters) {
    const range = yearRange(filters.year);
    const [holidays, activeEmployees, holidayRecords] = await Promise.all([
      this.prisma.companyHoliday.findMany({ where: { companyId, date: { gte: range.start, lt: range.end } }, orderBy: { date: "asc" } }),
      this.prisma.employee.count({ where: { companyId, status: EmploymentStatus.ACTIVE } }),
      this.prisma.attendanceRecord.groupBy({ by: ["date"], where: { companyId, status: AttendanceStatus.HOLIDAY, date: { gte: range.start, lt: range.end } }, _count: { _all: true } })
    ]);
    const counts = new Map(holidayRecords.map((row) => [row.date.getTime(), row._count._all]));
    return holidays.map((holiday) => ({
      date: calendarDate(holiday.date),
      holiday: holiday.nameEn,
      type: holiday.type,
      observed: holiday.observed,
      activeEmployees,
      holidayRows: counts.get(holiday.date.getTime()) ?? 0
    }));
  }
}
