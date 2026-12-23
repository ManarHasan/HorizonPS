import { Injectable } from "@nestjs/common";
import { AttendanceRecord, AttendanceStatus, AttendanceTimeEntry, Branch, Company, Employee, LeaveRequestStatus, OfficeValidationStatus, OrgUnitStatus, Prisma } from "@prisma/client";

type ApprovedLeaveLookup = {
  has: (employeeId: string, date: Date) => boolean;
};

type LeaveRequestReader = {
  leaveRequest: {
    findMany: (args: {
      where: {
        companyId: string;
        status: LeaveRequestStatus;
        employeeId?: { in: string[] };
        startDate: { lte: Date };
        endDate: { gte: Date };
      };
      select: { employeeId: true; startDate: true; endDate: true };
    }) => Promise<Array<{ employeeId: string; startDate: Date; endDate: Date }>>;
  };
};

export function startOfDay(value: Date) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function parseDateOnly(value?: string) {
  if (!value) return startOfDay(new Date());
  const [year, month, day] = value.split("-").map(Number);
  return startOfDay(new Date(year, month - 1, day));
}

export function dateKey(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseMonth(value?: string) {
  const raw = value && /^\d{4}-\d{2}$/.test(value) ? value : dateKey(new Date()).slice(0, 7);
  const [year, month] = raw.split("-").map(Number);
  return { key: raw, start: startOfDay(new Date(year, month - 1, 1)), end: startOfDay(new Date(year, month, 0)) };
}

function minDate(left: Date, right: Date) {
  return left < right ? left : right;
}

function maxDate(left: Date, right: Date) {
  return left > right ? left : right;
}

export function timeOnDate(date: Date, time: string) {
  const [hour, minute] = time.split(":").map(Number);
  const value = new Date(date);
  value.setHours(hour, minute, 0, 0);
  return value;
}

export function timeKey(value: Date | null | undefined) {
  if (!value) return null;
  return `${String(value.getHours()).padStart(2, "0")}:${String(value.getMinutes()).padStart(2, "0")}`;
}

export function calculateAttendanceStatus(company: Pick<Company, "startTime" | "gracePeriodMin">, checkIn?: Date | null, checkOut?: Date | null): AttendanceStatus {
  if (!checkIn) return AttendanceStatus.ABSENT;
  if (!checkOut) return AttendanceStatus.MISSING_CHECKOUT;

  const [hour, minute] = company.startTime.split(":").map(Number);
  const expected = new Date(checkIn);
  expected.setHours(hour, minute + company.gracePeriodMin, 0, 0);
  return checkIn > expected ? AttendanceStatus.LATE : AttendanceStatus.PRESENT;
}

export type OfficeCheckInput = {
  latitude?: number;
  longitude?: number;
  accuracyMeters?: number;
  clientRecordedAt?: string;
  requestIp?: string | null;
  userAgent?: string | null;
};

export type OfficeValidationResult = {
  officeValidationStatus: OfficeValidationStatus;
  officeDistanceMeters: Prisma.Decimal | null;
  officeIpMatched: boolean | null;
  officeCheckContext: Prisma.InputJsonValue;
};

function toNumber(value: Prisma.Decimal | number | string | null | undefined) {
  if (value == null) return null;
  return Number(value);
}

function radians(value: number) {
  return value * Math.PI / 180;
}

export function distanceMeters(from: { latitude: number; longitude: number }, to: { latitude: number; longitude: number }) {
  const earthRadius = 6_371_000;
  const dLat = radians(to.latitude - from.latitude);
  const dLon = radians(to.longitude - from.longitude);
  const lat1 = radians(from.latitude);
  const lat2 = radians(to.latitude);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function normalizeIp(value?: string | null) {
  if (!value) return null;
  const first = value.split(",")[0]?.trim();
  return first?.replace(/^::ffff:/, "") || null;
}

function ipv4ToInt(ip: string) {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part) || part < 0 || part > 255)) return null;
  return ((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3];
}

export function ipMatchesHints(ip: string | null, hints: string[]) {
  if (!hints.length) return null;
  const normalized = normalizeIp(ip);
  if (!normalized) return false;
  const valueInt = ipv4ToInt(normalized);
  return hints.some((rawHint) => {
    const hint = rawHint.trim();
    if (!hint) return false;
    if (!hint.includes("/")) return hint === normalized;
    const [base, rawPrefix] = hint.split("/");
    const prefix = Number(rawPrefix);
    const baseInt = ipv4ToInt(base);
    if (baseInt == null || valueInt == null || Number.isNaN(prefix) || prefix < 0 || prefix > 32) return false;
    const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    return (valueInt & mask) === (baseInt & mask);
  });
}

@Injectable()
export class AttendanceService {
  minutesBetween(start: Date, end: Date) {
    return Math.floor((end.getTime() - start.getTime()) / 60_000);
  }

  workedHours(checkIn?: Date | null, checkOut?: Date | null) {
    if (!checkIn || !checkOut) return null;
    return Math.max(0, (checkOut.getTime() - checkIn.getTime()) / 3_600_000).toFixed(2);
  }

  lateMinutes(company: Pick<Company, "startTime" | "gracePeriodMin">, checkIn?: Date | null) {
    if (!checkIn) return 0;
    const [hour, minute] = company.startTime.split(":").map(Number);
    const expected = new Date(checkIn);
    expected.setHours(hour, minute + company.gracePeriodMin, 0, 0);
    return Math.max(0, Math.floor((checkIn.getTime() - expected.getTime()) / 60_000));
  }

  statusForVirtualDay(
    company: Pick<Company, "weekendDays">,
    date: Date,
    hasApprovedLeave: boolean,
    isHoliday = false
  ) {
    if (isHoliday) return AttendanceStatus.HOLIDAY;
    if (company.weekendDays.includes(date.getDay())) return AttendanceStatus.WEEKEND;
    if (hasApprovedLeave) return AttendanceStatus.ON_LEAVE;
    return AttendanceStatus.ABSENT;
  }

  buildRow(input: {
    company: Pick<Company, "weekendDays">;
    date: Date;
    employee: Employee & { department?: unknown; branch?: unknown };
    record?: AttendanceRecord & { corrections?: unknown[] };
    hasApprovedLeave: boolean;
    isHoliday?: boolean;
  }) {
    const { company, date, employee, record, hasApprovedLeave, isHoliday = false } = input;
    const status = record?.status ?? this.statusForVirtualDay(company, date, hasApprovedLeave, isHoliday);
    return {
      id: record?.id ?? `virtual-${employee.id}-${dateKey(date)}`,
      virtual: !record,
      companyId: employee.companyId,
      employeeId: employee.id,
      date,
      checkIn: record?.checkIn ?? null,
      checkOut: record?.checkOut ?? null,
      status,
      workedHours: record?.workedHours ?? null,
      lateMinutes: record?.lateMinutes ?? 0,
      manualEditReason: record?.manualEditReason ?? null,
      editedById: record?.editedById ?? null,
      officeValidationStatus: record?.officeValidationStatus ?? OfficeValidationStatus.NOT_REQUIRED,
      officeDistanceMeters: record?.officeDistanceMeters ?? null,
      officeIpMatched: record?.officeIpMatched ?? null,
      officeCheckContext: record?.officeCheckContext ?? null,
      officeExceptionReason: record?.officeExceptionReason ?? null,
      hasCorrection: !!record?.manualEditReason || !!record?.corrections?.length,
      employee
    };
  }

  validateOffice(
    employee: Employee & { branch?: Branch | null },
    input: OfficeCheckInput
  ): OfficeValidationResult {
    const branch = employee.branch;
    const requestIp = normalizeIp(input.requestIp);
    const context = {
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      accuracyMeters: input.accuracyMeters ?? null,
      clientRecordedAt: input.clientRecordedAt ?? null,
      requestIp,
      userAgent: input.userAgent ?? null,
      branchId: branch?.id ?? null,
      branchName: branch?.name ?? null
    };

    if (!branch) {
      return { officeValidationStatus: OfficeValidationStatus.NO_ASSIGNED_OFFICE, officeDistanceMeters: null, officeIpMatched: null, officeCheckContext: context };
    }
    if (branch.status !== OrgUnitStatus.ACTIVE || !branch.isPhysicalOffice) {
      return { officeValidationStatus: branch.attendanceValidationEnabled ? OfficeValidationStatus.OFFICE_INACTIVE : OfficeValidationStatus.NOT_REQUIRED, officeDistanceMeters: null, officeIpMatched: null, officeCheckContext: context };
    }
    if (!branch.attendanceValidationEnabled) {
      return { officeValidationStatus: OfficeValidationStatus.NOT_REQUIRED, officeDistanceMeters: null, officeIpMatched: null, officeCheckContext: context };
    }

    const ipMatched = ipMatchesHints(requestIp, branch.allowedIpCidrs);
    const officeLat = toNumber(branch.latitude);
    const officeLon = toNumber(branch.longitude);
    if (input.latitude == null || input.longitude == null || officeLat == null || officeLon == null) {
      return { officeValidationStatus: OfficeValidationStatus.NO_LOCATION, officeDistanceMeters: null, officeIpMatched: ipMatched, officeCheckContext: context };
    }

    const distance = distanceMeters({ latitude: input.latitude, longitude: input.longitude }, { latitude: officeLat, longitude: officeLon });
    const distanceDecimal = new Prisma.Decimal(Math.round(distance * 100) / 100);
    const outside = distance > branch.allowedRadiusMeters;
    const ipMismatch = ipMatched === false;
    return {
      officeValidationStatus: outside ? OfficeValidationStatus.OUTSIDE_RADIUS : ipMismatch ? OfficeValidationStatus.IP_MISMATCH : OfficeValidationStatus.VALID,
      officeDistanceMeters: distanceDecimal,
      officeIpMatched: ipMatched,
      officeCheckContext: context
    };
  }

  validateManualEntries(date: Date, entries: Array<{ workStart: string; workEnd: string; breakStart?: string; breakEnd?: string; comment?: string }>) {
    const normalized = entries.map((entry, index) => {
      const workStart = timeOnDate(date, entry.workStart);
      const workEnd = timeOnDate(date, entry.workEnd);
      if (workStart >= workEnd) {
        throw new Error(`Entry ${index + 1}: work start must be before work end.`);
      }

      let breakStart: Date | null = null;
      let breakEnd: Date | null = null;
      if (entry.breakStart || entry.breakEnd) {
        if (!entry.breakStart || !entry.breakEnd) {
          throw new Error(`Entry ${index + 1}: break start and break end are both required.`);
        }
        breakStart = timeOnDate(date, entry.breakStart);
        breakEnd = timeOnDate(date, entry.breakEnd);
        if (breakStart >= breakEnd) {
          throw new Error(`Entry ${index + 1}: break start must be before break end.`);
        }
        if (breakStart < workStart || breakEnd > workEnd) {
          throw new Error(`Entry ${index + 1}: break must be inside the work period.`);
        }
      }

      const breakMinutes = breakStart && breakEnd ? this.minutesBetween(breakStart, breakEnd) : 0;
      const netMinutes = this.minutesBetween(workStart, workEnd) - breakMinutes;
      if (netMinutes <= 0) {
        throw new Error(`Entry ${index + 1}: net logged time must be positive.`);
      }

      return {
        workStart,
        workEnd,
        breakStart,
        breakEnd,
        netMinutes,
        comment: entry.comment?.trim() || null
      };
    }).sort((a, b) => a.workStart.getTime() - b.workStart.getTime());

    for (let index = 1; index < normalized.length; index += 1) {
      if (normalized[index - 1].workEnd > normalized[index].workStart) {
        throw new Error("Manual work periods cannot overlap.");
      }
    }

    return normalized;
  }

  serializeTimeEntry(entry: AttendanceTimeEntry) {
    return {
      id: entry.id,
      date: entry.date,
      workStart: timeKey(entry.workStart),
      workEnd: timeKey(entry.workEnd),
      breakStart: timeKey(entry.breakStart),
      breakEnd: timeKey(entry.breakEnd),
      netMinutes: entry.netMinutes,
      comment: entry.comment,
      source: entry.source
    };
  }

  timesheetStatus(input: {
    company: Pick<Company, "weekendDays">;
    date: Date;
    hasApprovedLeave: boolean;
    isHoliday?: boolean;
    loggedMinutes: number;
    targetMinutes: number;
  }) {
    if (input.isHoliday) return AttendanceStatus.HOLIDAY;
    if (input.company.weekendDays.includes(input.date.getDay())) return AttendanceStatus.WEEKEND;
    if (input.hasApprovedLeave) return AttendanceStatus.ON_LEAVE;
    if (input.loggedMinutes <= 0) return AttendanceStatus.ABSENT;
    return AttendanceStatus.PRESENT;
  }

  async approvedLeaveLookup(
    prisma: LeaveRequestReader,
    companyId: string,
    from: Date,
    to: Date,
    employeeIds?: string[]
  ): Promise<ApprovedLeaveLookup> {
    const uniqueEmployeeIds = employeeIds ? [...new Set(employeeIds)].filter(Boolean) : undefined;
    if (uniqueEmployeeIds?.length === 0) return { has: () => false };

    const rangeStart = startOfDay(from);
    const rangeEnd = startOfDay(to);
    const leaves = await prisma.leaveRequest.findMany({
      where: {
        companyId,
        status: LeaveRequestStatus.APPROVED,
        ...(uniqueEmployeeIds ? { employeeId: { in: uniqueEmployeeIds } } : {}),
        startDate: { lte: rangeEnd },
        endDate: { gte: rangeStart }
      },
      select: { employeeId: true, startDate: true, endDate: true }
    });

    const approvedDays = new Set<string>();
    for (const leave of leaves) {
      const leaveStart = startOfDay(maxDate(leave.startDate, rangeStart));
      const leaveEnd = startOfDay(minDate(leave.endDate, rangeEnd));
      for (const cursor = new Date(leaveStart); cursor <= leaveEnd; cursor.setDate(cursor.getDate() + 1)) {
        approvedDays.add(`${leave.employeeId}:${dateKey(cursor)}`);
      }
    }

    return {
      has: (employeeId: string, date: Date) => approvedDays.has(`${employeeId}:${dateKey(date)}`)
    };
  }

  async hasApprovedLeave(prisma: { leaveRequest: { findFirst: (args: any) => Promise<unknown> } }, companyId: string, employeeId: string, date: Date) {
    const leave = await prisma.leaveRequest.findFirst({
      where: {
        companyId,
        employeeId,
        status: LeaveRequestStatus.APPROVED,
        startDate: { lte: date },
        endDate: { gte: date }
      }
    });
    return !!leave;
  }
}
