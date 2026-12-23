import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import {
  AttendanceStatus,
  EmploymentStatus,
  LeaveRequestStatus,
  PayrollAdjustmentType,
  PayrollLineItemType,
  PayrollRunStatus,
  Prisma
} from "@prisma/client";
import { dateKey, parseMonth, startOfDay } from "../attendance/attendance.service";
import { PrismaService } from "../prisma/prisma.service";
import { palestinianPayrollRuleDefaults, palestinianPitBracketDefaults } from "./payroll-defaults";

type Decimalish = Prisma.Decimal | number | string | null | undefined;

function money(value: number) {
  return new Prisma.Decimal(Math.round(value * 100) / 100);
}

function numberValue(value: Decimalish) {
  return value == null ? 0 : Number(value);
}

function eachDay(start: Date, end: Date) {
  const days: Date[] = [];
  for (const cursor = startOfDay(start); cursor <= startOfDay(end); cursor.setDate(cursor.getDate() + 1)) {
    days.push(new Date(cursor));
  }
  return days;
}

@Injectable()
export class PayrollService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureDefaultRuleSet(companyId: string) {
    const existing = await this.prisma.payrollRuleSet.findFirst({
      where: { companyId },
      include: { taxBrackets: { orderBy: { sortOrder: "asc" } } },
      orderBy: { effectiveFrom: "desc" }
    });
    if (existing) return existing;

    return this.prisma.payrollRuleSet.create({
      data: {
        ...palestinianPayrollRuleDefaults(companyId),
        taxBrackets: { create: palestinianPitBracketDefaults() }
      },
      include: { taxBrackets: { orderBy: { sortOrder: "asc" } } }
    });
  }

  async selectedRuleSet(companyId: string, month: string, ruleSetId?: string) {
    if (ruleSetId) {
      return this.prisma.payrollRuleSet.findFirstOrThrow({
        where: { id: ruleSetId, companyId },
        include: { taxBrackets: { orderBy: { sortOrder: "asc" } } }
      });
    }

    const range = parseMonth(month);
    const ruleSet = await this.prisma.payrollRuleSet.findFirst({
      where: { companyId, effectiveFrom: { lte: range.end } },
      include: { taxBrackets: { orderBy: { sortOrder: "asc" } } },
      orderBy: { effectiveFrom: "desc" }
    });
    return ruleSet ?? this.ensureDefaultRuleSet(companyId);
  }

  async createRun(companyId: string, month: string, ruleSetId?: string) {
    const range = parseMonth(month);
    const ruleSet = await this.selectedRuleSet(companyId, range.key, ruleSetId);
    const period = await this.prisma.payrollPeriod.upsert({
      where: { companyId_month: { companyId, month: range.key } },
      update: { periodStart: range.start, periodEnd: range.end },
      create: { companyId, month: range.key, periodStart: range.start, periodEnd: range.end }
    });

    return this.prisma.payrollRun.create({
      data: { companyId, periodId: period.id, ruleSetId: ruleSet.id, currency: ruleSet.currency },
      include: this.runInclude()
    });
  }

  async getRun(companyId: string, runId: string) {
    const run = await this.prisma.payrollRun.findFirst({ where: { id: runId, companyId }, include: this.runInclude() });
    if (!run) throw new NotFoundException("Payroll run not found.");
    return run;
  }

  async addAdjustment(companyId: string, runId: string, actorUserId: string, input: { employeeId: string; type: PayrollAdjustmentType; amount: number; reason: string }) {
    const run = await this.getRun(companyId, runId);
    this.assertMutable(run.status);
    const employee = await this.prisma.employee.findFirst({ where: { id: input.employeeId, companyId } });
    if (!employee) throw new NotFoundException("Employee not found.");
    return this.prisma.payrollAdjustment.create({
      data: {
        companyId,
        runId,
        periodId: run.periodId,
        employeeId: employee.id,
        type: input.type,
        amount: money(input.amount),
        reason: input.reason,
        createdById: actorUserId
      }
    });
  }

  async calculateRun(companyId: string, runId: string, actorUserId: string) {
    const run = await this.getRun(companyId, runId);
    this.assertMutable(run.status);

    await this.prisma.payrollLineItem.deleteMany({ where: { snapshot: { runId: run.id } } });
    await this.prisma.payslip.deleteMany({ where: { runId: run.id } });
    await this.prisma.payrollEmployeeSnapshot.deleteMany({ where: { runId: run.id } });

    const [company, employees, records, manualEntries, holidays, leaves, adjustments, ruleSet] = await Promise.all([
      this.prisma.company.findUniqueOrThrow({ where: { id: companyId } }),
      this.prisma.employee.findMany({
        where: { companyId, status: EmploymentStatus.ACTIVE },
        include: { department: true, branch: true },
        orderBy: { name: "asc" }
      }),
      this.prisma.attendanceRecord.findMany({ where: { companyId, date: { gte: run.period.periodStart, lte: run.period.periodEnd } } }),
      this.prisma.attendanceTimeEntry.groupBy({
        by: ["employeeId", "date"],
        where: { companyId, date: { gte: run.period.periodStart, lte: run.period.periodEnd } },
        _sum: { netMinutes: true }
      }),
      this.prisma.companyHoliday.findMany({ where: { companyId, active: true, observed: true, date: { gte: run.period.periodStart, lte: run.period.periodEnd } } }),
      this.prisma.leaveRequest.findMany({
        where: {
          companyId,
          status: LeaveRequestStatus.APPROVED,
          startDate: { lte: run.period.periodEnd },
          endDate: { gte: run.period.periodStart }
        },
        include: { leaveType: true }
      }),
      this.prisma.payrollAdjustment.findMany({ where: { companyId, runId: run.id } }),
      this.prisma.payrollRuleSet.findUniqueOrThrow({ where: { id: run.ruleSetId }, include: { taxBrackets: { orderBy: { sortOrder: "asc" } } } })
    ]);

    const days = eachDay(run.period.periodStart, run.period.periodEnd);
    const holidayKeys = new Set(holidays.map((holiday) => dateKey(holiday.date)));
    const workingDays = days.filter((day) => !company.weekendDays.includes(day.getDay()) && !holidayKeys.has(dateKey(day)));
    const attendanceByEmployeeDate = new Map(records.map((record) => [`${record.employeeId}:${dateKey(record.date)}`, record]));
    const manualByEmployeeDate = new Map(manualEntries.map((entry) => [`${entry.employeeId}:${dateKey(entry.date)}`, entry._sum.netMinutes ?? 0]));
    const leavesByEmployee = new Map<string, Set<string>>();
    for (const leave of leaves) {
      for (const day of days) {
        if (day < startOfDay(leave.startDate) || day > startOfDay(leave.endDate)) continue;
        if (company.weekendDays.includes(day.getDay()) || holidayKeys.has(dateKey(day))) continue;
        const key = leave.employeeId;
        if (!leavesByEmployee.has(key)) leavesByEmployee.set(key, new Set());
        leavesByEmployee.get(key)!.add(dateKey(day));
      }
    }

    let totalGross = 0;
    let totalTax = 0;
    let totalDeductions = 0;
    let totalNet = 0;

    for (const employee of employees) {
      const monthlySalary = numberValue(employee.salaryOptional);
      const dailyRate = monthlySalary / Math.max(workingDays.length, 1);
      const minuteRate = dailyRate / Math.max(employee.agreedDailyMinutes, 1);
      const employeeAdjustments = adjustments.filter((adjustment) => adjustment.employeeId === employee.id);
      const manualAdditions = employeeAdjustments.filter((adjustment) => adjustment.type === PayrollAdjustmentType.ADDITION).reduce((sum, adjustment) => sum + numberValue(adjustment.amount), 0);
      const manualDeductions = employeeAdjustments.filter((adjustment) => adjustment.type === PayrollAdjustmentType.DEDUCTION).reduce((sum, adjustment) => sum + numberValue(adjustment.amount), 0);
      const leaveDays = leavesByEmployee.get(employee.id) ?? new Set<string>();
      let absenceDays = 0;
      let lateMinutes = 0;
      let manualLoggedMinutes = 0;

      for (const day of workingDays) {
        const key = `${employee.id}:${dateKey(day)}`;
        const record = attendanceByEmployeeDate.get(key);
        const manualMinutes = manualByEmployeeDate.get(key) ?? 0;
        manualLoggedMinutes += manualMinutes;
        if (record) {
          lateMinutes += record.lateMinutes;
          if (record.status === AttendanceStatus.ABSENT) absenceDays += 1;
          continue;
        }
        if (leaveDays.has(dateKey(day)) || manualMinutes > 0) continue;
        absenceDays += 1;
      }

      const absenceDeduction = ruleSet.absenceDeductionEnabled ? absenceDays * dailyRate : 0;
      const lateDeduction = ruleSet.lateDeductionEnabled ? lateMinutes * minuteRate : 0;
      const grossPay = monthlySalary + manualAdditions;
      const taxableGross = Math.max(0, grossPay - absenceDeduction - lateDeduction - manualDeductions);
      const pitDeduction = this.monthlyPit(taxableGross, ruleSet.taxBrackets);
      const otherDeductions = absenceDeduction + lateDeduction + manualDeductions;
      const netPay = Math.max(0, grossPay - pitDeduction - otherDeductions);

      totalGross += grossPay;
      totalTax += pitDeduction;
      totalDeductions += otherDeductions;
      totalNet += netPay;

      await this.prisma.payrollEmployeeSnapshot.create({
        data: {
          runId: run.id,
          companyId,
          employeeId: employee.id,
          employeeName: employee.name,
          employeeEmail: employee.email,
          departmentName: employee.department?.name,
          branchName: employee.branch?.name,
          jobTitle: employee.jobTitle,
          monthlySalary: money(monthlySalary),
          currency: run.currency,
          workingDays: workingDays.length,
          paidLeaveDays: money(leaveDays.size),
          holidayDays: holidayKeys.size,
          absenceDays: money(absenceDays),
          lateMinutes,
          grossPay: money(grossPay),
          taxableGross: money(taxableGross),
          pitDeduction: money(pitDeduction),
          otherDeductions: money(otherDeductions),
          manualAdditions: money(manualAdditions),
          netPay: money(netPay),
          sourceSnapshot: {
            salaryEmployeeValue: monthlySalary,
            workingDayKeys: workingDays.map(dateKey),
            holidayKeys: [...holidayKeys],
            paidLeaveKeys: [...leaveDays],
            manualLoggedMinutes,
            ruleSetId: ruleSet.id,
            legalReviewStatus: ruleSet.legalReviewStatus
          },
          lineItems: {
            create: this.lineItems({
              monthlySalary,
              absenceDeduction,
              absenceDays,
              lateDeduction,
              lateMinutes,
              manualAdditions,
              manualDeductions,
              pitDeduction,
              netPay
            })
          }
        }
      });
    }

    return this.prisma.payrollRun.update({
      where: { id: run.id },
      data: {
        status: PayrollRunStatus.CALCULATED,
        calculatedAt: new Date(),
        calculatedById: actorUserId,
        totalGross: money(totalGross),
        totalTax: money(totalTax),
        totalDeductions: money(totalDeductions),
        totalNet: money(totalNet)
      },
      include: this.runInclude()
    });
  }

  monthlyPit(monthlyTaxableGross: number, brackets: Array<{ minAnnualIncome: Decimalish; maxAnnualIncome: Decimalish; ratePercent: Decimalish }>) {
    const annualGross = monthlyTaxableGross * 12;
    let annualTax = 0;
    for (const bracket of brackets) {
      const min = numberValue(bracket.minAnnualIncome);
      const max = bracket.maxAnnualIncome == null ? Number.POSITIVE_INFINITY : numberValue(bracket.maxAnnualIncome);
      if (annualGross <= min) continue;
      const taxableInBracket = Math.min(annualGross, max) - min;
      annualTax += taxableInBracket * (numberValue(bracket.ratePercent) / 100);
    }
    return Math.round((annualTax / 12) * 100) / 100;
  }

  async transitionRun(companyId: string, runId: string, actorUserId: string, status: PayrollRunStatus) {
    const run = await this.getRun(companyId, runId);
    if (run.status === PayrollRunStatus.LOCKED) throw new BadRequestException("Locked payroll runs cannot be changed.");
    if (status === PayrollRunStatus.REVIEWED && run.status !== PayrollRunStatus.CALCULATED) throw new BadRequestException("Only calculated runs can be reviewed.");
    if (status === PayrollRunStatus.APPROVED && run.status !== PayrollRunStatus.CALCULATED && run.status !== PayrollRunStatus.REVIEWED) throw new BadRequestException("Only calculated or reviewed runs can be approved.");
    if (status === PayrollRunStatus.LOCKED && run.status !== PayrollRunStatus.APPROVED) throw new BadRequestException("Only approved runs can be locked.");

    if (status === PayrollRunStatus.LOCKED) {
      for (const snapshot of run.employeeSnapshots) {
        await this.prisma.payslip.upsert({
          where: { snapshotId: snapshot.id },
          update: { grossPay: snapshot.grossPay, netPay: snapshot.netPay, currency: snapshot.currency },
          create: {
            companyId,
            runId: run.id,
            snapshotId: snapshot.id,
            employeeId: snapshot.employeeId,
            currency: snapshot.currency,
            grossPay: snapshot.grossPay,
            netPay: snapshot.netPay
          }
        });
      }
    }

    const stamp =
      status === PayrollRunStatus.REVIEWED ? { reviewedAt: new Date(), reviewedById: actorUserId } :
      status === PayrollRunStatus.APPROVED ? { approvedAt: new Date(), approvedById: actorUserId } :
      { lockedAt: new Date(), lockedById: actorUserId };
    return this.prisma.payrollRun.update({ where: { id: run.id }, data: { status, ...stamp }, include: this.runInclude() });
  }

  async ownPayslips(companyId: string, employeeId: string | null) {
    if (!employeeId) throw new ForbiddenException("No employee profile is linked to this user.");
    return this.prisma.payslip.findMany({
      where: { companyId, employeeId },
      include: {
        snapshot: { include: { lineItems: { orderBy: { createdAt: "asc" } }, run: { include: { period: true } } } }
      },
      orderBy: { issuedAt: "desc" }
    });
  }

  assertMutable(status: PayrollRunStatus) {
    if (status === PayrollRunStatus.LOCKED || status === PayrollRunStatus.APPROVED) {
      throw new BadRequestException("Approved or locked payroll runs cannot be mutated.");
    }
  }

  runInclude() {
    return {
      period: true,
      ruleSet: { include: { taxBrackets: { orderBy: { sortOrder: "asc" } } } },
      adjustments: true,
      employeeSnapshots: { include: { lineItems: true, payslip: true }, orderBy: { employeeName: "asc" } }
    } satisfies Prisma.PayrollRunInclude;
  }

  private lineItems(input: Record<string, number>) {
    const items = [
      { type: PayrollLineItemType.EARNING, code: "BASE_SALARY", labelEn: "Base salary", labelAr: "الراتب الأساسي", amount: input.monthlySalary },
      { type: PayrollLineItemType.DEDUCTION, code: "ABSENCE_DEDUCTION", labelEn: `Absence deduction (${input.absenceDays} days)`, labelAr: "خصم الغياب", amount: input.absenceDeduction },
      { type: PayrollLineItemType.DEDUCTION, code: "LATE_DEDUCTION", labelEn: `Late deduction (${input.lateMinutes} minutes)`, labelAr: "خصم التأخير", amount: input.lateDeduction },
      { type: PayrollLineItemType.ADJUSTMENT, code: "MANUAL_ADDITION", labelEn: "Manual additions", labelAr: "إضافات يدوية", amount: input.manualAdditions },
      { type: PayrollLineItemType.ADJUSTMENT, code: "MANUAL_DEDUCTION", labelEn: "Manual deductions", labelAr: "خصومات يدوية", amount: input.manualDeductions },
      { type: PayrollLineItemType.TAX, code: "PIT", labelEn: "Personal income tax", labelAr: "ضريبة الدخل", amount: input.pitDeduction },
      { type: PayrollLineItemType.INFO, code: "NET_PAY", labelEn: "Net pay", labelAr: "صافي الراتب", amount: input.netPay }
    ];
    return items.filter((item) => item.amount > 0).map((item) => ({ ...item, amount: money(item.amount) }));
  }
}
