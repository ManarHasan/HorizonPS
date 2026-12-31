import { BadRequestException, Body, Controller, Get, Param, Patch, Post, Query, Req } from "@nestjs/common";
import { Type } from "class-transformer";
import { Request } from "express";
import { IsArray, IsDateString, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Matches, Max, Min, ValidateNested } from "class-validator";
import { AttendanceEntrySource, AttendanceStatus, EmploymentStatus, OfficeValidationStatus, UserRole } from "@prisma/client";
import { managerEmployeeScope, managerOrSelfScope } from "../../shared/access-control";
import { CurrentUser, RequestUser } from "../../shared/current-user";
import { Roles } from "../../shared/roles.decorator";
import { NotificationsService } from "../notifications/notifications.service";
import { PoliciesService } from "../policies/policies.service";
import { PrismaService } from "../prisma/prisma.service";
import { AttendanceService, calculateAttendanceStatus, dateKey, parseDateOnly, parseMonth, startOfDay } from "./attendance.service";

class AttendanceDashboardQueryDto {
  @IsOptional()
  @IsDateString()
  date?: string;

  @IsOptional()
  @IsString()
  departmentId?: string;

  @IsOptional()
  @IsString()
  branchId?: string;

  @IsOptional()
  @IsEnum(AttendanceStatus)
  status?: AttendanceStatus;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(OfficeValidationStatus)
  officeValidationStatus?: OfficeValidationStatus;
}

class AttendanceRangeQueryDto {
  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;
}

class TimesheetQueryDto {
  @IsOptional()
  @Matches(/^\d{4}-\d{2}$/)
  month?: string;

  @IsOptional()
  @IsString()
  employeeId?: string;
}

class ManualTimeEntryDto {
  @IsString()
  @Matches(/^\d{2}:\d{2}$/)
  workStart!: string;

  @IsString()
  @Matches(/^\d{2}:\d{2}$/)
  workEnd!: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{2}:\d{2}$/)
  breakStart?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{2}:\d{2}$/)
  breakEnd?: string;

  @IsOptional()
  @IsString()
  comment?: string;
}

class SaveTimesheetDayDto {
  @IsOptional()
  @IsString()
  employeeId?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ManualTimeEntryDto)
  entries!: ManualTimeEntryDto[];
}

class CorrectAttendanceDto {
  @IsOptional()
  @IsString()
  attendanceRecordId?: string;

  @IsOptional()
  @IsString()
  employeeId?: string;

  @IsOptional()
  @IsDateString()
  date?: string;

  @IsOptional()
  @IsDateString()
  checkIn?: string;

  @IsOptional()
  @IsDateString()
  checkOut?: string;

  @IsString()
  @IsNotEmpty()
  reason!: string;

  @IsOptional()
  @IsString()
  officeExceptionReason?: string;
}

class CheckInOutDto {
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  accuracyMeters?: number;

  @IsOptional()
  @IsDateString()
  clientRecordedAt?: string;
}

@Controller("attendance")
export class AttendanceController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly attendance: AttendanceService,
    private readonly notifications: NotificationsService,
    private readonly policies: PoliciesService
  ) {}

  @Get("dashboard")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN, UserRole.MANAGER)
  async dashboard(@CurrentUser() user: RequestUser, @Query() query: AttendanceDashboardQueryDto) {
    const date = parseDateOnly(query.date);
    const rows = await this.rowsForDate(user, date, {
      departmentId: query.departmentId,
      branchId: query.branchId,
      search: query.search
    });
    await Promise.all(rows
      .filter((row) => row.status === AttendanceStatus.MISSING_CHECKOUT)
      .map((row) => this.notifications.notifyMissingCheckout(user.companyId!, row.employee, dateKey(date))));
    const filtered = rows
      .filter((row) => query.status ? row.status === query.status : true)
      .filter((row) => query.officeValidationStatus ? row.officeValidationStatus === query.officeValidationStatus : true);
    const summary = Object.fromEntries(Object.values(AttendanceStatus).map((status) => [status, filtered.filter((row) => row.status === status).length]));
    return { data: { date, summary, rows: filtered } };
  }

  @Get("today")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN, UserRole.MANAGER)
  async today(@CurrentUser() user: RequestUser, @Query("date") date?: string) {
    const rows = await this.rowsForDate(user, parseDateOnly(date), {});
    return { data: rows };
  }

  @Get("me")
  @Roles(UserRole.EMPLOYEE, UserRole.MANAGER, UserRole.HR_ADMIN, UserRole.OWNER)
  async myHistory(@CurrentUser() user: RequestUser, @Query() query: AttendanceRangeQueryDto) {
    if (!user.employeeId) throw new BadRequestException("No employee profile is linked to this user.");
    return { data: await this.historyForEmployee(user, user.employeeId, query) };
  }

  @Get("employees/:employeeId")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN, UserRole.MANAGER)
  async employeeHistory(@CurrentUser() user: RequestUser, @Param("employeeId") employeeId: string, @Query() query: AttendanceRangeQueryDto) {
    await this.ensureEmployeeVisible(user, employeeId);
    return { data: await this.historyForEmployee(user, employeeId, query) };
  }

  @Get("timesheet")
  @Roles(UserRole.EMPLOYEE, UserRole.MANAGER, UserRole.HR_ADMIN, UserRole.OWNER)
  async timesheet(@CurrentUser() user: RequestUser, @Query() query: TimesheetQueryDto) {
    const employeeId = query.employeeId ?? user.employeeId;
    if (!employeeId) throw new BadRequestException("No employee profile is linked to this user.");
    if (user.role === UserRole.EMPLOYEE && employeeId !== user.employeeId) {
      throw new BadRequestException("Employees can only view their own timesheet.");
    }
    await this.ensureEmployeeVisible(user, employeeId);
    return { data: await this.monthlyTimesheet(user, employeeId, query.month) };
  }

  @Patch("timesheet/days/:date")
  @Roles(UserRole.EMPLOYEE, UserRole.HR_ADMIN, UserRole.OWNER)
  async saveTimesheetDay(@CurrentUser() user: RequestUser, @Param("date") rawDate: string, @Body() dto: SaveTimesheetDayDto) {
    const employeeId = dto.employeeId ?? user.employeeId;
    if (!employeeId) throw new BadRequestException("No employee profile is linked to this user.");
    if (user.role === UserRole.EMPLOYEE && employeeId !== user.employeeId) {
      throw new BadRequestException("Employees can only edit their own timesheet.");
    }
    const employee = await this.ensureEmployeeVisible(user, employeeId, false);
    const company = await this.prisma.company.findUniqueOrThrow({ where: { id: user.companyId! } });
    if (!company.manualTimesheetEnabled) {
      throw new BadRequestException("Manual monthly timesheets are disabled for this company.");
    }
    const date = parseDateOnly(rawDate);
    let normalized;
    try {
      normalized = this.attendance.validateManualEntries(date, dto.entries ?? []);
    } catch (error) {
      throw new BadRequestException(error instanceof Error ? error.message : "Invalid manual time entries.");
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.attendanceTimeEntry.deleteMany({
        where: { companyId: user.companyId!, employeeId, date, source: AttendanceEntrySource.MANUAL }
      });
      if (normalized.length) {
        await tx.attendanceTimeEntry.createMany({
          data: normalized.map((entry) => ({
            companyId: user.companyId!,
            employeeId: employee.id,
            date,
            workStart: entry.workStart,
            workEnd: entry.workEnd,
            breakStart: entry.breakStart,
            breakEnd: entry.breakEnd,
            netMinutes: entry.netMinutes,
            comment: entry.comment,
            source: AttendanceEntrySource.MANUAL,
            createdById: user.id,
            updatedById: user.id
          }))
        });
      }
    });

    await this.prisma.auditLog.create({
      data: {
        companyId: user.companyId,
        actorUserId: user.id,
        action: "MANUAL_TIMESHEET_DAY_SAVED",
        entityType: "Employee",
        entityId: employee.id,
        metadata: { date: dateKey(date), entries: normalized.length }
      }
    });
    return { data: await this.monthlyTimesheet(user, employee.id, dateKey(date).slice(0, 7)) };
  }

  @Post("check-in")
  @Roles(UserRole.EMPLOYEE, UserRole.MANAGER, UserRole.HR_ADMIN, UserRole.OWNER)
  async checkIn(@CurrentUser() user: RequestUser, @Body() dto: CheckInOutDto, @Req() request: Request) {
    if (!user.employeeId) throw new BadRequestException("No employee profile is linked to this user.");
    const now = new Date();
    const date = startOfDay(now);
    const company = await this.prisma.company.findUniqueOrThrow({ where: { id: user.companyId! } });
    const employee = await this.prisma.employee.findFirstOrThrow({
      where: { id: user.employeeId, companyId: user.companyId! },
      include: { branch: true }
    });
    const officeValidation = this.attendance.validateOffice(employee, {
      ...dto,
      requestIp: this.requestIp(request),
      userAgent: request.get("user-agent") ?? null
    });
    const existing = await this.prisma.attendanceRecord.findUnique({
      where: { employeeId_date: { employeeId: user.employeeId, date } }
    });
    if (existing?.checkIn) throw new BadRequestException("You have already checked in today.");
    const record = existing
      ? await this.prisma.attendanceRecord.update({
          where: { id: existing.id },
          data: {
            checkIn: now,
            status: calculateAttendanceStatus(company, now, existing.checkOut),
            lateMinutes: this.attendance.lateMinutes(company, now),
            ...officeValidation
          }
        })
      : await this.prisma.attendanceRecord.create({
          data: {
            companyId: user.companyId!,
            employeeId: user.employeeId,
            date,
            checkIn: now,
            status: calculateAttendanceStatus(company, now, null),
            lateMinutes: this.attendance.lateMinutes(company, now),
            ...officeValidation
          }
        });
    return { data: record };
  }

  @Post("check-out")
  @Roles(UserRole.EMPLOYEE, UserRole.MANAGER, UserRole.HR_ADMIN, UserRole.OWNER)
  async checkOut(@CurrentUser() user: RequestUser, @Body() dto: CheckInOutDto, @Req() request: Request) {
    if (!user.employeeId) throw new BadRequestException("No employee profile is linked to this user.");
    const now = new Date();
    const date = startOfDay(now);
    const company = await this.prisma.company.findUniqueOrThrow({ where: { id: user.companyId! } });
    const employee = await this.prisma.employee.findFirstOrThrow({
      where: { id: user.employeeId, companyId: user.companyId! },
      include: { branch: true }
    });
    const officeValidation = this.attendance.validateOffice(employee, {
      ...dto,
      requestIp: this.requestIp(request),
      userAgent: request.get("user-agent") ?? null
    });
    const existing = await this.prisma.attendanceRecord.findUnique({
      where: { employeeId_date: { employeeId: user.employeeId, date } }
    });
    if (!existing?.checkIn) throw new BadRequestException("You must check in before checking out.");
    if (existing.checkOut) throw new BadRequestException("You have already checked out today.");
    const status = calculateAttendanceStatus(company, existing.checkIn, now);
    const record = await this.prisma.attendanceRecord.update({
      where: { id: existing.id },
      data: {
        checkOut: now,
        status,
        workedHours: this.attendance.workedHours(existing.checkIn, now),
        lateMinutes: this.attendance.lateMinutes(company, existing.checkIn),
        ...officeValidation
      }
    });
    return { data: record };
  }

  @Patch("corrections")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async correct(@CurrentUser() user: RequestUser, @Body() dto: CorrectAttendanceDto) {
    if (!dto.attendanceRecordId && (!dto.employeeId || !dto.date)) {
      throw new BadRequestException("Provide either attendanceRecordId or employeeId and date.");
    }
    const company = await this.prisma.company.findUniqueOrThrow({ where: { id: user.companyId! } });
    const date = dto.date ? parseDateOnly(dto.date) : undefined;
    const existing = dto.attendanceRecordId
      ? await this.prisma.attendanceRecord.findFirst({ where: { id: dto.attendanceRecordId, companyId: user.companyId! } })
      : await this.prisma.attendanceRecord.findUnique({ where: { employeeId_date: { employeeId: dto.employeeId!, date: date! } } });
    const employeeId = existing?.employeeId ?? dto.employeeId!;
    await this.ensureEmployeeVisible(user, employeeId, false);
    const checkIn = dto.checkIn ? new Date(dto.checkIn) : existing?.checkIn ?? null;
    const checkOut = dto.checkOut ? new Date(dto.checkOut) : existing?.checkOut ?? null;
    const status = calculateAttendanceStatus(company, checkIn, checkOut);
    const updated = existing
      ? await this.prisma.attendanceRecord.update({
          where: { id: existing.id },
          data: {
            checkIn,
            checkOut,
            status,
            workedHours: this.attendance.workedHours(checkIn, checkOut),
            lateMinutes: this.attendance.lateMinutes(company, checkIn),
            officeExceptionReason: dto.officeExceptionReason,
            manualEditReason: dto.reason,
            editedById: user.id
          }
        })
      : await this.prisma.attendanceRecord.create({
          data: {
            companyId: user.companyId!,
            employeeId,
            date: date!,
            checkIn,
            checkOut,
            status,
            workedHours: this.attendance.workedHours(checkIn, checkOut),
            lateMinutes: this.attendance.lateMinutes(company, checkIn),
            officeExceptionReason: dto.officeExceptionReason,
            manualEditReason: dto.reason,
            editedById: user.id
          }
        });
    await this.prisma.attendanceCorrectionAudit.create({
      data: {
        attendanceRecordId: updated.id,
        editedById: user.id,
        reason: dto.reason,
        beforeJson: existing ?? {},
        afterJson: { ...updated, officeExceptionReason: dto.officeExceptionReason ?? updated.officeExceptionReason }
      }
    });
    return { data: updated };
  }

  private async rowsForDate(
    user: RequestUser,
    date: Date,
    filters: { departmentId?: string; branchId?: string; search?: string }
  ) {
    const company = await this.prisma.company.findUniqueOrThrow({ where: { id: user.companyId! } });
    const employees = await this.prisma.employee.findMany({
      where: {
        companyId: user.companyId!,
        status: EmploymentStatus.ACTIVE,
        ...managerEmployeeScope(user),
        ...(filters.departmentId ? { departmentId: filters.departmentId } : {}),
        ...(filters.branchId ? { branchId: filters.branchId } : {}),
        ...(filters.search ? { name: { contains: filters.search, mode: "insensitive" } } : {})
      },
      include: { department: true, branch: true, account: true },
      orderBy: { name: "asc" }
    });
    const records = await this.prisma.attendanceRecord.findMany({
      where: { companyId: user.companyId!, date },
      include: { corrections: true }
    });
    const entries = await this.prisma.attendanceTimeEntry.findMany({
      where: { companyId: user.companyId!, date }
    });
    const recordByEmployee = new Map(records.map((record) => [record.employeeId, record]));
    const manualMinutesByEmployee = new Map<string, number>();
    for (const entry of entries) {
      manualMinutesByEmployee.set(entry.employeeId, (manualMinutesByEmployee.get(entry.employeeId) ?? 0) + entry.netMinutes);
    }
    const approvedLeaves = await this.attendance.approvedLeaveLookup(this.prisma, user.companyId!, date, date, employees.map((employee) => employee.id));
    const holidayDates = await this.policies.observedHolidayDates(user.companyId!, date, date);
    const rows = [];
    for (const employee of employees) {
      const row = this.attendance.buildRow({
        company,
        date,
        employee,
        record: recordByEmployee.get(employee.id),
        hasApprovedLeave: approvedLeaves.has(employee.id, date),
        isHoliday: holidayDates.has(date.getTime())
      });
      const manualLoggedMinutes = manualMinutesByEmployee.get(employee.id) ?? 0;
      rows.push({
        ...row,
        manualLoggedMinutes,
        manualBalanceMinutes: manualLoggedMinutes - employee.agreedDailyMinutes
      });
    }
    return rows;
  }

  private async historyForEmployee(user: RequestUser, employeeId: string, query: AttendanceRangeQueryDto) {
    const company = await this.prisma.company.findUniqueOrThrow({ where: { id: user.companyId! } });
    const employee = await this.prisma.employee.findFirstOrThrow({
      where: {
        id: employeeId,
        companyId: user.companyId!,
        ...managerOrSelfScope(user, employeeId)
      },
      include: { department: true, branch: true }
    });
    const to = parseDateOnly(query.to);
    const from = query.from ? parseDateOnly(query.from) : startOfDay(new Date(to.getTime() - 29 * 86_400_000));
    const records = await this.prisma.attendanceRecord.findMany({
      where: { companyId: user.companyId!, employeeId, date: { gte: from, lte: to } },
      include: { corrections: true }
    });
    const recordByDate = new Map(records.map((record) => [record.date.getTime(), record]));
    const approvedLeaves = await this.attendance.approvedLeaveLookup(this.prisma, user.companyId!, from, to, [employee.id]);
    const holidayDates = await this.policies.observedHolidayDates(user.companyId!, from, to);
    const rows = [];
    for (const cursor = new Date(from); cursor <= to; cursor.setDate(cursor.getDate() + 1)) {
      const date = new Date(cursor);
      rows.push(this.attendance.buildRow({
        company,
        date,
        employee,
        record: recordByDate.get(date.getTime()),
        hasApprovedLeave: approvedLeaves.has(employee.id, date),
        isHoliday: holidayDates.has(date.getTime())
      }));
    }
    return rows.sort((a, b) => b.date.getTime() - a.date.getTime());
  }

  private async ensureEmployeeVisible(user: RequestUser, employeeId: string, allowManager = true) {
    const employee = await this.prisma.employee.findFirstOrThrow({
      where: {
        id: employeeId,
        companyId: user.companyId!,
        ...(allowManager ? managerOrSelfScope(user, employeeId) : {})
      }
    });
    return employee;
  }

  private async monthlyTimesheet(user: RequestUser, employeeId: string, month?: string) {
    const company = await this.prisma.company.findUniqueOrThrow({ where: { id: user.companyId! } });
    const employee = await this.prisma.employee.findFirstOrThrow({
      where: { id: employeeId, companyId: user.companyId!, ...managerOrSelfScope(user, employeeId) },
      include: { department: true, branch: true, manager: true }
    });
    const range = parseMonth(month);
    const entries = await this.prisma.attendanceTimeEntry.findMany({
      where: { companyId: user.companyId!, employeeId, date: { gte: range.start, lte: range.end } },
      orderBy: [{ date: "asc" }, { workStart: "asc" }]
    });
    const entriesByDate = new Map<string, typeof entries>();
    for (const entry of entries) {
      const key = dateKey(entry.date);
      entriesByDate.set(key, [...(entriesByDate.get(key) ?? []), entry]);
    }
    const approvedLeaves = await this.attendance.approvedLeaveLookup(this.prisma, user.companyId!, range.start, range.end, [employeeId]);
    const holidayDates = await this.policies.observedHolidayDates(user.companyId!, range.start, range.end);

    const rows = [];
    for (const cursor = new Date(range.start); cursor <= range.end; cursor.setDate(cursor.getDate() + 1)) {
      const date = new Date(cursor);
      const key = dateKey(date);
      const dayEntries = entriesByDate.get(key) ?? [];
      const loggedMinutes = dayEntries.reduce((total, entry) => total + entry.netMinutes, 0);
      const hasApprovedLeave = approvedLeaves.has(employeeId, date);
      const isHoliday = holidayDates.has(date.getTime());
      const targetMinutes = company.weekendDays.includes(date.getDay()) || hasApprovedLeave || isHoliday ? 0 : employee.agreedDailyMinutes;
      rows.push({
        date: key,
        dayName: date.toLocaleDateString("en", { weekday: "short" }),
        status: this.attendance.timesheetStatus({ company, date, hasApprovedLeave, isHoliday, loggedMinutes, targetMinutes }),
        targetMinutes,
        loggedMinutes,
        balanceMinutes: loggedMinutes - targetMinutes,
        entries: dayEntries.map((entry) => this.attendance.serializeTimeEntry(entry))
      });
    }

    return {
      month: range.key,
      manualTimesheetEnabled: company.manualTimesheetEnabled,
      employee: {
        id: employee.id,
        name: employee.name,
        email: employee.email,
        jobTitle: employee.jobTitle,
        agreedDailyMinutes: employee.agreedDailyMinutes,
        department: employee.department,
        branch: employee.branch,
        manager: employee.manager ? { id: employee.manager.id, name: employee.manager.name, email: employee.manager.email } : null
      },
      rows
    };
  }

  private requestIp(request: Request) {
    const forwardedFor = request.headers["x-forwarded-for"];
    if (Array.isArray(forwardedFor)) return forwardedFor[0];
    return forwardedFor ?? request.ip ?? request.socket.remoteAddress ?? null;
  }
}
