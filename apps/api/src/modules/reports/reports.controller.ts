import { Body, Controller, Get, Param, Patch, Post, Query, Res } from "@nestjs/common";
import ExcelJS from "exceljs";
import { Response } from "express";
import { AttendanceStatus, EmploymentStatus, LeaveRequestStatus, Prisma, UserRole } from "@prisma/client";
import { calendarDate } from "../../shared/calendar-date";
import { CurrentUser, RequestUser } from "../../shared/current-user";
import { Roles } from "../../shared/roles.decorator";
import { PrismaService } from "../prisma/prisma.service";
import { UpsertReportDefinitionDto } from "./dto";
import { ReportsService } from "./reports.service";

function monthRange(month?: string) {
  const target = month && /^\d{4}-\d{2}$/.test(month) ? month : calendarDate(new Date()).slice(0, 7);
  const [year, monthIndex] = target.split("-").map(Number);
  return {
    target,
    start: new Date(year, monthIndex - 1, 1),
    end: new Date(year, monthIndex, 1)
  };
}

@Controller("reports")
@Roles(UserRole.OWNER, UserRole.HR_ADMIN)
export class ReportsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reports: ReportsService
  ) {}

  @Get("templates")
  async templates() {
    return { data: this.reports.templateMetadata() };
  }

  @Get("definitions")
  async listDefinitions(@CurrentUser() user: RequestUser) {
    return {
      data: await this.prisma.reportDefinition.findMany({
        where: { companyId: user.companyId!, archivedAt: null },
        orderBy: { updatedAt: "desc" }
      })
    };
  }

  @Post("definitions")
  async createDefinition(@CurrentUser() user: RequestUser, @Body() dto: UpsertReportDefinitionDto) {
    this.reports.selectColumns(dto.template, dto.columns);
    const definition = await this.prisma.reportDefinition.create({
      data: {
        companyId: user.companyId!,
        name: dto.name,
        description: dto.description,
        template: dto.template,
        filters: dto.filters as Prisma.InputJsonValue,
        columns: dto.columns as Prisma.InputJsonValue,
        sort: dto.sort as Prisma.InputJsonValue,
        language: dto.language ?? "en",
        createdById: user.id
      }
    });
    await this.audit(user, "REPORT_DEFINITION_CREATED", "ReportDefinition", definition.id, { template: definition.template });
    return { data: definition };
  }

  @Get("definitions/:id")
  async getDefinition(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return { data: await this.prisma.reportDefinition.findFirstOrThrow({ where: { id, companyId: user.companyId!, archivedAt: null } }) };
  }

  @Patch("definitions/:id")
  async updateDefinition(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: UpsertReportDefinitionDto) {
    const before = await this.prisma.reportDefinition.findFirstOrThrow({ where: { id, companyId: user.companyId!, archivedAt: null } });
    this.reports.selectColumns(dto.template, dto.columns);
    const definition = await this.prisma.reportDefinition.update({
      where: { id: before.id },
      data: {
        name: dto.name,
        description: dto.description,
        template: dto.template,
        filters: dto.filters as Prisma.InputJsonValue,
        columns: dto.columns as Prisma.InputJsonValue,
        sort: dto.sort as Prisma.InputJsonValue,
        language: dto.language ?? before.language,
        updatedById: user.id
      }
    });
    await this.audit(user, "REPORT_DEFINITION_UPDATED", "ReportDefinition", definition.id, { before, after: definition });
    return { data: definition };
  }

  @Patch("definitions/:id/archive")
  async archiveDefinition(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    const before = await this.prisma.reportDefinition.findFirstOrThrow({ where: { id, companyId: user.companyId!, archivedAt: null } });
    const definition = await this.prisma.reportDefinition.update({ where: { id: before.id }, data: { archivedAt: new Date(), updatedById: user.id } });
    await this.audit(user, "REPORT_DEFINITION_ARCHIVED", "ReportDefinition", definition.id, { before, after: definition });
    return { data: definition };
  }

  @Post("definitions/:id/run")
  async runDefinition(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    const definition = await this.prisma.reportDefinition.findFirstOrThrow({ where: { id, companyId: user.companyId!, archivedAt: null } });
    return { data: await this.reports.runDefinition(definition) };
  }

  @Get("definitions/:id/export")
  async exportDefinition(@CurrentUser() user: RequestUser, @Param("id") id: string, @Res() response: Response) {
    const definition = await this.prisma.reportDefinition.findFirstOrThrow({ where: { id, companyId: user.companyId!, archivedAt: null } });
    const result = await this.reports.runDefinition(definition);
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(definition.name.slice(0, 31));
    const language = definition.language === "ar" ? "ar" : "en";
    sheet.columns = result.columns.map((column) => ({
      header: language === "ar" ? column.labelAr : column.labelEn,
      key: column.key,
      width: Math.max(14, (language === "ar" ? column.labelAr : column.labelEn).length + 4)
    }));
    for (const row of result.rows) {
      const record = row as Record<string, unknown>;
      sheet.addRow(Object.fromEntries(result.columns.map((column) => [column.key, record[column.key] ?? ""])));
    }
    await this.sendWorkbook(response, workbook, `${definition.name.replace(/[^a-z0-9\-]+/gi, "-").toLowerCase()}-${calendarDate(new Date())}.xlsx`);
  }

  @Get("monthly-attendance")
  async monthlyAttendance(@CurrentUser() user: RequestUser, @Query("month") month?: string) {
    return { data: await this.buildMonthlyAttendance(user.companyId!, month) };
  }

  @Get("monthly-attendance/export")
  async monthlyAttendanceExport(@CurrentUser() user: RequestUser, @Res() response: Response, @Query("month") month?: string) {
    const report = await this.buildMonthlyAttendance(user.companyId!, month);
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Attendance");
    sheet.columns = [
      { header: "Date", key: "date", width: 14 },
      { header: "Employee", key: "employee", width: 24 },
      { header: "Department", key: "department", width: 20 },
      { header: "Branch", key: "branch", width: 20 },
      { header: "Status", key: "status", width: 18 },
      { header: "Office Validation", key: "officeValidationStatus", width: 22 },
      { header: "Office Distance M", key: "officeDistanceMeters", width: 18 },
      { header: "Check In", key: "checkIn", width: 20 },
      { header: "Check Out", key: "checkOut", width: 20 },
      { header: "Worked Hours", key: "workedHours", width: 14 },
      { header: "Manual Hours", key: "manualHours", width: 14 },
      { header: "Late Minutes", key: "lateMinutes", width: 14 },
      { header: "Corrected", key: "corrected", width: 12 },
      { header: "Correction Reason", key: "manualEditReason", width: 30 }
    ];
    for (const row of report.records) {
      sheet.addRow({
        ...row,
        checkIn: row.checkIn ? new Date(row.checkIn).toLocaleString() : "",
        checkOut: row.checkOut ? new Date(row.checkOut).toLocaleString() : "",
        workedHours: row.workedHours ?? "",
        officeDistanceMeters: row.officeDistanceMeters ?? "",
        manualHours: row.manualHours.toFixed(2),
        corrected: row.corrected ? "Yes" : "No"
      });
    }
    await this.sendWorkbook(response, workbook, `monthly-attendance-${report.month}.xlsx`);
  }

  @Get("leave")
  async leave(@CurrentUser() user: RequestUser, @Query("year") year?: string) {
    return { data: await this.buildLeaveUsage(user.companyId!, year) };
  }

  @Get("leave/export")
  async leaveExport(@CurrentUser() user: RequestUser, @Res() response: Response, @Query("year") year?: string) {
    const report = await this.buildLeaveUsage(user.companyId!, year);
    const workbook = new ExcelJS.Workbook();
    const usageSheet = workbook.addWorksheet("Leave Usage");
    usageSheet.columns = [
      { header: "Employee", key: "employee", width: 24 },
      { header: "Department", key: "department", width: 20 },
      { header: "Job Title", key: "jobTitle", width: 24 },
      { header: "Used Balance Leave", key: "usedBalanceDays", width: 20 },
      { header: "Non Balance Leave", key: "usedNonBalanceDays", width: 20 },
      { header: "Pending Days", key: "pendingDays", width: 14 },
      { header: "Remaining Balance", key: "remainingBalance", width: 18 }
    ];
    for (const row of report.employees) usageSheet.addRow(row);

    const requestSheet = workbook.addWorksheet("Requests");
    requestSheet.columns = [
      { header: "Employee", key: "employee", width: 24 },
      { header: "Type", key: "type", width: 20 },
      { header: "Start", key: "startDate", width: 14 },
      { header: "End", key: "endDate", width: 14 },
      { header: "Days", key: "numberOfDays", width: 10 },
      { header: "Status", key: "status", width: 14 },
      { header: "Reason", key: "reason", width: 32 },
      { header: "Rejection Reason", key: "rejectionReason", width: 32 }
    ];
    for (const request of report.requests) requestSheet.addRow(request);
    await this.sendWorkbook(response, workbook, `leave-usage-${report.year}.xlsx`);
  }

  private async buildMonthlyAttendance(companyId: string, month?: string) {
    const range = monthRange(month);
    const [records, manualEntries, employees, holidays] = await Promise.all([
      this.prisma.attendanceRecord.findMany({
        where: { companyId, date: { gte: range.start, lt: range.end } },
        include: { employee: { include: { department: true, branch: true } }, corrections: true },
        orderBy: [{ date: "asc" }]
      }),
      this.prisma.attendanceTimeEntry.groupBy({
        by: ["employeeId", "date"],
        where: { companyId, date: { gte: range.start, lt: range.end } },
        _sum: { netMinutes: true }
      }),
      this.prisma.employee.findMany({
        where: { companyId, status: EmploymentStatus.ACTIVE },
        include: { department: true, branch: true },
        orderBy: { name: "asc" }
      }),
      this.prisma.companyHoliday.findMany({
        where: { companyId, active: true, observed: true, date: { gte: range.start, lt: range.end } },
        orderBy: { date: "asc" }
      })
    ]);
    const manualByEmployeeDate = new Map(manualEntries.map((entry) => [`${entry.employeeId}:${entry.date.getTime()}`, entry._sum.netMinutes ?? 0]));
    const rows = records.map((record) => {
      const manualMinutes = manualByEmployeeDate.get(`${record.employeeId}:${record.date.getTime()}`) ?? 0;
      return {
        id: record.id,
        employeeId: record.employeeId,
        date: calendarDate(record.date),
        employee: record.employee.name,
        department: record.employee.department?.name ?? "",
        branch: record.employee.branch?.name ?? "",
        status: record.status,
        officeValidationStatus: record.officeValidationStatus,
        officeDistanceMeters: record.officeDistanceMeters ? Number(record.officeDistanceMeters) : null,
        checkIn: record.checkIn,
        checkOut: record.checkOut,
        workedHours: record.workedHours ? Number(record.workedHours) : null,
        manualHours: manualMinutes / 60,
        lateMinutes: record.lateMinutes,
        corrected: !!record.manualEditReason || record.corrections.length > 0,
        manualEditReason: record.manualEditReason ?? ""
      };
    });
    const rowKeys = new Set(rows.map((row) => `${row.employeeId}:${row.date}`));
    for (const holiday of holidays) {
      const holidayKey = calendarDate(holiday.date);
      for (const employee of employees) {
        if (rowKeys.has(`${employee.id}:${holidayKey}`)) continue;
        rowKeys.add(`${employee.id}:${holidayKey}`); // two holidays can share a day
        const manualMinutes = manualByEmployeeDate.get(`${employee.id}:${holiday.date.getTime()}`) ?? 0;
        rows.push({
          id: `holiday-${employee.id}-${holidayKey}`,
          employeeId: employee.id,
          date: holidayKey,
          employee: employee.name,
          department: employee.department?.name ?? "",
          branch: employee.branch?.name ?? "",
          status: AttendanceStatus.HOLIDAY,
          officeValidationStatus: "NOT_REQUIRED",
          officeDistanceMeters: null,
          checkIn: null,
          checkOut: null,
          workedHours: null,
          manualHours: manualMinutes / 60,
          lateMinutes: 0,
          corrected: false,
          manualEditReason: ""
        });
      }
    }
    rows.sort((a, b) => a.date.localeCompare(b.date) || a.employee.localeCompare(b.employee));
    const summary = Object.fromEntries(Object.values(AttendanceStatus).map((status) => [status, rows.filter((row) => row.status === status).length]));
    return { month: range.target, summary, records: rows };
  }

  private async buildLeaveUsage(companyId: string, year?: string) {
    const targetYear = Number(year) || new Date().getFullYear();
    const start = new Date(targetYear, 0, 1);
    const end = new Date(targetYear + 1, 0, 1);
    const [employees, requests] = await Promise.all([
      this.prisma.employee.findMany({
        where: { companyId },
        include: { department: true },
        orderBy: { name: "asc" }
      }),
      this.prisma.leaveRequest.findMany({
        where: { companyId, startDate: { gte: start, lt: end } },
        include: { employee: true, leaveType: true },
        orderBy: { startDate: "asc" }
      })
    ]);

    const requestRows = requests.map((request) => ({
      id: request.id,
      employee: request.employee.name,
      type: request.leaveType.name,
      startDate: calendarDate(request.startDate),
      endDate: calendarDate(request.endDate),
      numberOfDays: Number(request.numberOfDays),
      status: request.status,
      reason: request.reason,
      rejectionReason: request.rejectionReason ?? ""
    }));

    const usageRows = employees.map((employee) => {
      const employeeRequests = requests.filter((request) => request.employeeId === employee.id);
      const approved = employeeRequests.filter((request) => request.status === LeaveRequestStatus.APPROVED);
      const pending = employeeRequests.filter((request) => request.status === LeaveRequestStatus.PENDING);
      return {
        employeeId: employee.id,
        employee: employee.name,
        department: employee.department?.name ?? "",
        jobTitle: employee.jobTitle,
        usedBalanceDays: approved.filter((request) => request.leaveType.affectsBalance).reduce((total, request) => total + Number(request.numberOfDays), 0),
        usedNonBalanceDays: approved.filter((request) => !request.leaveType.affectsBalance).reduce((total, request) => total + Number(request.numberOfDays), 0),
        pendingDays: pending.reduce((total, request) => total + Number(request.numberOfDays), 0),
        remainingBalance: Number(employee.leaveBalance)
      };
    });

    return { year: targetYear, employees: usageRows, requests: requestRows, totals: { employees: usageRows.length, requests: requestRows.length } };
  }

  private async sendWorkbook(response: Response, workbook: ExcelJS.Workbook, fileName: string) {
    response.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    response.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
    await workbook.xlsx.write(response);
    response.end();
  }

  private async audit(user: RequestUser, action: string, entityType: string, entityId: string, metadata?: Record<string, unknown>) {
    await this.prisma.auditLog.create({
      data: { companyId: user.companyId, actorUserId: user.id, action, entityType, entityId, metadata: metadata as Prisma.InputJsonValue | undefined }
    });
  }
}
