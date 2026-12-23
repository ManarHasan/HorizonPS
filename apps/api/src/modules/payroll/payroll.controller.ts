import { Body, Controller, Get, Param, Patch, Post, Res } from "@nestjs/common";
import ExcelJS from "exceljs";
import { Response } from "express";
import { PayrollRunStatus, Prisma, UserRole } from "@prisma/client";
import { CurrentUser, RequestUser } from "../../shared/current-user";
import { Roles } from "../../shared/roles.decorator";
import { PrismaService } from "../prisma/prisma.service";
import { CreatePayrollAdjustmentDto, CreatePayrollRunDto, ReplaceTaxBracketsDto, UpdatePayrollRuleSetDto } from "./dto";
import { PayrollService } from "./payroll.service";

@Controller("payroll")
export class PayrollController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly payroll: PayrollService
  ) {}

  @Get("rules")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async listRuleSets(@CurrentUser() user: RequestUser) {
    return {
      data: await this.prisma.payrollRuleSet.findMany({
        where: { companyId: user.companyId! },
        include: { taxBrackets: { orderBy: { sortOrder: "asc" } } },
        orderBy: { effectiveFrom: "desc" }
      })
    };
  }

  @Post("rules/default")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async ensureDefaultRules(@CurrentUser() user: RequestUser) {
    const ruleSet = await this.payroll.ensureDefaultRuleSet(user.companyId!);
    await this.audit(user, "PAYROLL_RULESET_DEFAULT_ENSURED", "PayrollRuleSet", ruleSet.id, { currency: ruleSet.currency });
    return { data: ruleSet };
  }

  @Patch("rules/:id")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async updateRuleSet(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: UpdatePayrollRuleSetDto) {
    const before = await this.prisma.payrollRuleSet.findFirstOrThrow({ where: { id, companyId: user.companyId! }, include: { taxBrackets: true } });
    const ruleSet = await this.prisma.payrollRuleSet.update({
      where: { id: before.id },
      data: {
        ...dto,
        currency: dto.currency?.toUpperCase(),
        effectiveFrom: dto.effectiveFrom ? new Date(dto.effectiveFrom) : undefined
      },
      include: { taxBrackets: { orderBy: { sortOrder: "asc" } } }
    });
    await this.audit(user, "PAYROLL_RULESET_UPDATED", "PayrollRuleSet", ruleSet.id, { before, after: ruleSet });
    return { data: ruleSet };
  }

  @Post("rules/:id/brackets")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async replaceBrackets(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: ReplaceTaxBracketsDto) {
    const ruleSet = await this.prisma.payrollRuleSet.findFirstOrThrow({ where: { id, companyId: user.companyId! } });
    await this.prisma.payrollTaxBracket.deleteMany({ where: { ruleSetId: ruleSet.id } });
    await this.prisma.payrollTaxBracket.createMany({
      data: dto.brackets.map((bracket, index) => ({
        ruleSetId: ruleSet.id,
        minAnnualIncome: new Prisma.Decimal(bracket.minAnnualIncome),
        maxAnnualIncome: bracket.maxAnnualIncome == null ? null : new Prisma.Decimal(bracket.maxAnnualIncome),
        ratePercent: new Prisma.Decimal(bracket.ratePercent),
        sortOrder: index + 1
      }))
    });
    await this.audit(user, "PAYROLL_TAX_BRACKETS_REPLACED", "PayrollRuleSet", ruleSet.id, { count: dto.brackets.length });
    return { data: await this.payroll.selectedRuleSet(user.companyId!, new Date().toISOString().slice(0, 7), ruleSet.id) };
  }

  @Get("runs")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async listRuns(@CurrentUser() user: RequestUser) {
    return {
      data: await this.prisma.payrollRun.findMany({
        where: { companyId: user.companyId! },
        include: { period: true, ruleSet: true },
        orderBy: { createdAt: "desc" }
      })
    };
  }

  @Post("runs")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async createRun(@CurrentUser() user: RequestUser, @Body() dto: CreatePayrollRunDto) {
    const run = await this.payroll.createRun(user.companyId!, dto.month, dto.ruleSetId);
    await this.audit(user, "PAYROLL_RUN_CREATED", "PayrollRun", run.id, { month: dto.month, ruleSetId: run.ruleSetId });
    return { data: run };
  }

  @Get("runs/:id")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async getRun(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return { data: await this.payroll.getRun(user.companyId!, id) };
  }

  @Post("runs/:id/adjustments")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async addAdjustment(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: CreatePayrollAdjustmentDto) {
    const adjustment = await this.payroll.addAdjustment(user.companyId!, id, user.id, dto);
    await this.audit(user, "PAYROLL_ADJUSTMENT_CREATED", "PayrollAdjustment", adjustment.id, { employeeId: dto.employeeId, type: dto.type, amount: dto.amount });
    return { data: adjustment };
  }

  @Post("runs/:id/calculate")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async calculate(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    const run = await this.payroll.calculateRun(user.companyId!, id, user.id);
    await this.audit(user, "PAYROLL_RUN_CALCULATED", "PayrollRun", run.id, { totals: { gross: run.totalGross, tax: run.totalTax, net: run.totalNet } });
    return { data: run };
  }

  @Patch("runs/:id/review")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async review(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return { data: await this.payroll.transitionRun(user.companyId!, id, user.id, PayrollRunStatus.REVIEWED) };
  }

  @Patch("runs/:id/approve")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async approve(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return { data: await this.payroll.transitionRun(user.companyId!, id, user.id, PayrollRunStatus.APPROVED) };
  }

  @Patch("runs/:id/lock")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async lock(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return { data: await this.payroll.transitionRun(user.companyId!, id, user.id, PayrollRunStatus.LOCKED) };
  }

  @Get("runs/:id/export")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async exportRun(@CurrentUser() user: RequestUser, @Param("id") id: string, @Res() response: Response) {
    const run = await this.payroll.getRun(user.companyId!, id);
    const workbook = new ExcelJS.Workbook();
    const summary = workbook.addWorksheet("Payroll Summary");
    summary.columns = [
      { header: "Employee", key: "employee", width: 24 },
      { header: "Department", key: "department", width: 20 },
      { header: "Branch", key: "branch", width: 18 },
      { header: "Currency", key: "currency", width: 10 },
      { header: "Gross", key: "gross", width: 14 },
      { header: "PIT", key: "pit", width: 14 },
      { header: "Other Deductions", key: "deductions", width: 18 },
      { header: "Net", key: "net", width: 14 }
    ];
    for (const snapshot of run.employeeSnapshots) {
      summary.addRow({
        employee: snapshot.employeeName,
        department: snapshot.departmentName ?? "",
        branch: snapshot.branchName ?? "",
        currency: snapshot.currency,
        gross: Number(snapshot.grossPay),
        pit: Number(snapshot.pitDeduction),
        deductions: Number(snapshot.otherDeductions),
        net: Number(snapshot.netPay)
      });
    }

    const details = workbook.addWorksheet("Payslip Details");
    details.columns = [
      { header: "Employee", key: "employee", width: 24 },
      { header: "Code", key: "code", width: 22 },
      { header: "Type", key: "type", width: 16 },
      { header: "Label", key: "label", width: 30 },
      { header: "Arabic Label", key: "labelAr", width: 30 },
      { header: "Amount", key: "amount", width: 14 }
    ];
    for (const snapshot of run.employeeSnapshots) {
      for (const item of snapshot.lineItems) {
        details.addRow({ employee: snapshot.employeeName, code: item.code, type: item.type, label: item.labelEn, labelAr: item.labelAr ?? "", amount: Number(item.amount) });
      }
    }

    response.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    response.setHeader("Content-Disposition", `attachment; filename="payroll-${run.period.month}.xlsx"`);
    await workbook.xlsx.write(response);
    response.end();
  }

  @Get("payslips/me")
  async myPayslips(@CurrentUser() user: RequestUser) {
    return { data: await this.payroll.ownPayslips(user.companyId!, user.employeeId) };
  }

  private async audit(user: RequestUser, action: string, entityType: string, entityId: string | null, metadata?: Record<string, unknown>) {
    await this.prisma.auditLog.create({
      data: { companyId: user.companyId, actorUserId: user.id, action, entityType, entityId, metadata: metadata as Prisma.InputJsonValue | undefined }
    });
  }
}
