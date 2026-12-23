import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import ExcelJS from "exceljs";
import {
  EmploymentStatus,
  HolidayType,
  ImplementationStepKey,
  ImplementationStepStatus,
  ImportBatch,
  ImportBatchStatus,
  ImportType,
  OrgUnitStatus,
  Prisma
} from "@prisma/client";
import { RequestUser } from "../../shared/current-user";
import { PrismaService } from "../prisma/prisma.service";

type ImportError = { row: number; field: string; code: string; messageEn: string; messageAr: string };
type PreviewRow = { rowNumber: number; data: Record<string, string>; valid: boolean; errors: ImportError[] };

const stepKeys = Object.values(ImplementationStepKey);
const currentYear = new Date().getFullYear();

const importColumns: Record<ImportType, string[]> = {
  EMPLOYEES: ["name", "email", "phone", "jobTitle", "department", "branch", "managerEmail", "startDate", "salary", "currency", "status", "leaveBalance", "agreedDailyMinutes"],
  DEPARTMENTS: ["name", "status"],
  BRANCHES_OFFICES: ["name", "city", "address", "isPhysicalOffice", "latitude", "longitude", "allowedRadiusMeters", "allowedIpCidrs", "wifiHints", "attendanceValidationEnabled", "status"],
  HOLIDAYS: ["date", "nameEn", "nameAr", "type", "observed", "optional", "active", "sourceNotes"],
  PAYROLL_OPENING_BALANCES: ["email", "salary", "currency", "leaveBalance"]
};

function effectiveStatus(autoStatus: ImplementationStepStatus, manualStatus?: ImplementationStepStatus | null) {
  return manualStatus ?? autoStatus;
}

function normalizeHeader(value: unknown) {
  return String(value ?? "").trim().replace(/[\s-]+/g, "_").replace(/([a-z])([A-Z])/g, "$1_$2").toLowerCase();
}

function normalizeKey(key: unknown) {
  const normalized = normalizeHeader(key);
  const direct: Record<string, string> = {
    job_title: "jobTitle",
    manager_email: "managerEmail",
    start_date: "startDate",
    leave_balance: "leaveBalance",
    agreed_daily_minutes: "agreedDailyMinutes",
    is_physical_office: "isPhysicalOffice",
    allowed_radius_meters: "allowedRadiusMeters",
    allowed_ip_cidrs: "allowedIpCidrs",
    wifi_hints: "wifiHints",
    attendance_validation_enabled: "attendanceValidationEnabled",
    name_en: "nameEn",
    name_ar: "nameAr",
    source_notes: "sourceNotes"
  };
  return direct[normalized] ?? normalized;
}

function rowValue(row: Record<string, string>, key: string) {
  return String(row[key] ?? "").trim();
}

function booleanValue(value: string, fallback = false) {
  if (!value) return fallback;
  return ["true", "1", "yes", "y", "on", "active"].includes(value.toLowerCase());
}

function dateOnly(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function numberOrNull(value: string) {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function error(row: number, field: string, code: string, messageEn: string, messageAr: string): ImportError {
  return { row, field, code, messageEn, messageAr };
}

@Injectable()
export class ImplementationService {
  constructor(private readonly prisma: PrismaService) {}

  async steps(companyId: string) {
    await this.ensureSteps(companyId);
    return this.prisma.implementationStep.findMany({ where: { companyId }, orderBy: { stepKey: "asc" } });
  }

  async recompute(companyId: string) {
    const statuses = await this.detectStatuses(companyId);
    await this.ensureSteps(companyId);
    for (const [stepKey, autoStatus] of Object.entries(statuses) as [ImplementationStepKey, ImplementationStepStatus][]) {
      const existing = await this.prisma.implementationStep.findUnique({ where: { companyId_stepKey: { companyId, stepKey } } });
      await this.prisma.implementationStep.update({
        where: { companyId_stepKey: { companyId, stepKey } },
        data: {
          autoStatus,
          effectiveStatus: effectiveStatus(autoStatus, existing?.manualStatus),
          completedAt: effectiveStatus(autoStatus, existing?.manualStatus) === ImplementationStepStatus.COMPLETE ? existing?.completedAt ?? new Date() : null
        }
      });
    }
    return this.steps(companyId);
  }

  async updateStep(user: RequestUser, stepKey: ImplementationStepKey, manualStatus?: ImplementationStepStatus, notes?: string) {
    await this.ensureSteps(user.companyId!);
    const before = await this.prisma.implementationStep.findUniqueOrThrow({ where: { companyId_stepKey: { companyId: user.companyId!, stepKey } } });
    const nextEffective = effectiveStatus(before.autoStatus, manualStatus ?? before.manualStatus);
    const step = await this.prisma.implementationStep.update({
      where: { id: before.id },
      data: {
        manualStatus,
        notes,
        effectiveStatus: nextEffective,
        completedAt: nextEffective === ImplementationStepStatus.COMPLETE ? before.completedAt ?? new Date() : null,
        completedById: nextEffective === ImplementationStepStatus.COMPLETE ? user.id : null
      }
    });
    await this.audit(user, "IMPLEMENTATION_STEP_UPDATED", "ImplementationStep", step.id, { before, after: step });
    return step;
  }

  async platformCompanies() {
    const companies = await this.prisma.company.findMany({
      include: {
        implementationSteps: true,
        importBatches: { orderBy: { updatedAt: "desc" }, take: 1 },
        laborPolicies: { orderBy: { effectiveFrom: "desc" }, take: 1 },
        payrollRuleSets: { orderBy: { effectiveFrom: "desc" }, take: 1 }
      },
      orderBy: { name: "asc" }
    });
    return companies.map((company) => {
      const steps = company.implementationSteps;
      const complete = steps.filter((step) => step.effectiveStatus === ImplementationStepStatus.COMPLETE).length;
      const blocked = steps.filter((step) => step.effectiveStatus === ImplementationStepStatus.BLOCKED).length;
      const needsReview = steps.filter((step) => step.effectiveStatus === ImplementationStepStatus.NEEDS_REVIEW).length;
      return {
        id: company.id,
        name: company.name,
        status: company.status,
        language: company.language,
        readinessPercent: steps.length ? Math.round((complete / steps.length) * 100) : 0,
        complete,
        blocked,
        needsReview,
        totalSteps: steps.length,
        lastImport: company.importBatches[0] ?? null,
        legalReviewFlags: {
          laborPolicy: company.laborPolicies[0]?.legalReviewStatus ?? "NO_POLICY",
          payrollRules: company.payrollRuleSets[0]?.legalReviewStatus ?? "NO_RULES"
        }
      };
    });
  }

  template(type: ImportType) {
    return importColumns[type];
  }

  async preview(user: RequestUser, type: ImportType, file: Express.Multer.File | undefined, language = "en") {
    if (!file) throw new BadRequestException("Import file is required.");
    const rows = file.originalname.toLowerCase().endsWith(".xlsx")
      ? await this.parseXlsx(file.buffer)
      : this.parseCsv(file.buffer.toString("utf8"));
    const previewRows = await this.validateRows(user.companyId!, type, rows);
    const errors = previewRows.flatMap((row) => row.errors);
    const batch = await this.prisma.importBatch.create({
      data: {
        companyId: user.companyId!,
        type,
        status: errors.length ? ImportBatchStatus.FAILED : ImportBatchStatus.VALIDATED,
        sourceFileName: file.originalname,
        language: language === "ar" ? "ar" : "en",
        previewRows: previewRows as unknown as Prisma.InputJsonValue,
        errorRows: errors as unknown as Prisma.InputJsonValue,
        validRowCount: previewRows.filter((row) => row.valid).length,
        errorRowCount: errors.length,
        createdById: user.id
      }
    });
    await this.audit(user, "IMPORT_BATCH_PREVIEWED", "ImportBatch", batch.id, { type, validRowCount: batch.validRowCount, errorRowCount: batch.errorRowCount });
    return batch;
  }

  async commit(user: RequestUser, id: string) {
    const batch = await this.prisma.importBatch.findFirstOrThrow({ where: { id, companyId: user.companyId! } });
    if (batch.status !== ImportBatchStatus.VALIDATED) throw new BadRequestException("Only validated import batches can be committed.");
    const rows = ((batch.previewRows ?? []) as unknown as PreviewRow[]).filter((row) => row.valid);
    await this.prisma.$transaction(async (tx) => {
      for (const row of rows) await this.commitRow(tx, user.companyId!, batch.type, row.data);
      await tx.importBatch.update({ where: { id: batch.id }, data: { status: ImportBatchStatus.COMMITTED, committedById: user.id, committedAt: new Date() } });
    });
    await this.audit(user, "IMPORT_BATCH_COMMITTED", "ImportBatch", batch.id, { type: batch.type, rows: rows.length });
    await this.recompute(user.companyId!);
    return this.prisma.importBatch.findUniqueOrThrow({ where: { id: batch.id } });
  }

  async cancel(user: RequestUser, id: string) {
    const batch = await this.prisma.importBatch.findFirstOrThrow({ where: { id, companyId: user.companyId! } });
    if (batch.status === ImportBatchStatus.COMMITTED) throw new BadRequestException("Committed import batches cannot be cancelled.");
    const next = await this.prisma.importBatch.update({ where: { id: batch.id }, data: { status: ImportBatchStatus.CANCELLED } });
    await this.audit(user, "IMPORT_BATCH_CANCELLED", "ImportBatch", batch.id, { type: batch.type });
    return next;
  }

  private async ensureSteps(companyId: string) {
    for (const stepKey of stepKeys) {
      await this.prisma.implementationStep.upsert({
        where: { companyId_stepKey: { companyId, stepKey } },
        update: {},
        create: { companyId, stepKey, autoStatus: ImplementationStepStatus.NOT_STARTED, effectiveStatus: ImplementationStepStatus.NOT_STARTED }
      });
    }
  }

  private async detectStatuses(companyId: string): Promise<Record<ImplementationStepKey, ImplementationStepStatus>> {
    const [company, departments, branches, physicalBranches, employees, holidays, leaveTypes, laborPolicy, payrollRuleSet, whatsAppConfig, whatsAppTemplates, reports, supportTickets] = await Promise.all([
      this.prisma.company.findUniqueOrThrow({ where: { id: companyId } }),
      this.prisma.department.count({ where: { companyId, status: OrgUnitStatus.ACTIVE } }),
      this.prisma.branch.count({ where: { companyId, status: OrgUnitStatus.ACTIVE } }),
      this.prisma.branch.count({ where: { companyId, status: OrgUnitStatus.ACTIVE, isPhysicalOffice: true } }),
      this.prisma.employee.count({ where: { companyId, status: EmploymentStatus.ACTIVE } }),
      this.prisma.companyHoliday.count({ where: { companyId, year: currentYear, active: true, observed: true } }),
      this.prisma.leaveType.count({ where: { companyId } }),
      this.prisma.laborPolicy.findFirst({ where: { companyId }, orderBy: { effectiveFrom: "desc" } }),
      this.prisma.payrollRuleSet.findFirst({ where: { companyId }, orderBy: { effectiveFrom: "desc" }, include: { taxBrackets: true } }),
      this.prisma.whatsAppProviderConfig.findFirst({ where: { companyId, enabled: true } }),
      this.prisma.whatsAppTemplate.count({ where: { companyId, approved: true, active: true } }),
      this.prisma.reportDefinition.count({ where: { companyId, archivedAt: null } }),
      this.prisma.supportTicket.count({ where: { companyId } })
    ]);
    return {
      COMPANY_PROFILE: company.name && company.language && company.timezone ? ImplementationStepStatus.COMPLETE : ImplementationStepStatus.NOT_STARTED,
      DEPARTMENTS: departments > 0 ? ImplementationStepStatus.COMPLETE : ImplementationStepStatus.NOT_STARTED,
      BRANCHES_OFFICES: physicalBranches > 0 ? ImplementationStepStatus.COMPLETE : branches > 0 ? ImplementationStepStatus.NEEDS_REVIEW : ImplementationStepStatus.NOT_STARTED,
      EMPLOYEES: employees > 0 ? ImplementationStepStatus.COMPLETE : ImplementationStepStatus.NOT_STARTED,
      SCHEDULES: company.workingDays.length && company.startTime && company.endTime ? ImplementationStepStatus.COMPLETE : ImplementationStepStatus.NOT_STARTED,
      HOLIDAYS: holidays > 0 ? ImplementationStepStatus.COMPLETE : ImplementationStepStatus.NOT_STARTED,
      LEAVE_POLICY: leaveTypes > 0 && laborPolicy?.legalReviewStatus === "REVIEWED" ? ImplementationStepStatus.COMPLETE : leaveTypes > 0 || laborPolicy ? ImplementationStepStatus.NEEDS_REVIEW : ImplementationStepStatus.NOT_STARTED,
      PAYROLL_RULES: payrollRuleSet?.taxBrackets.length && payrollRuleSet.legalReviewStatus === "REVIEWED" ? ImplementationStepStatus.COMPLETE : payrollRuleSet ? ImplementationStepStatus.NEEDS_REVIEW : ImplementationStepStatus.NOT_STARTED,
      WHATSAPP_CONFIG: whatsAppConfig && whatsAppTemplates > 0 ? ImplementationStepStatus.COMPLETE : whatsAppConfig || whatsAppTemplates > 0 ? ImplementationStepStatus.NEEDS_REVIEW : ImplementationStepStatus.NOT_STARTED,
      REPORTS: reports > 0 ? ImplementationStepStatus.COMPLETE : ImplementationStepStatus.NOT_STARTED,
      SUPPORT: supportTickets > 0 ? ImplementationStepStatus.COMPLETE : ImplementationStepStatus.NEEDS_REVIEW
    };
  }

  private parseCsv(input: string) {
    const lines = input.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
    if (lines.length < 2) return [];
    const headers = this.splitCsvLine(lines[0]).map(normalizeKey);
    return lines.slice(1).map((line) => Object.fromEntries(this.splitCsvLine(line).map((value, index) => [headers[index] ?? `column${index}`, value.trim()])));
  }

  private splitCsvLine(line: string) {
    const result: string[] = [];
    let current = "";
    let quoted = false;
    for (let index = 0; index < line.length; index += 1) {
      const char = line[index];
      if (char === "\"" && line[index + 1] === "\"") {
        current += "\"";
        index += 1;
      } else if (char === "\"") {
        quoted = !quoted;
      } else if (char === "," && !quoted) {
        result.push(current);
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current);
    return result;
  }

  private async parseXlsx(buffer: Buffer) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
    const sheet = workbook.worksheets[0];
    if (!sheet) return [];
    const headers = (sheet.getRow(1).values as unknown[]).slice(1).map(normalizeKey);
    const rows: Record<string, string>[] = [];
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const values = (row.values as unknown[]).slice(1);
      if (values.every((value) => value == null || String(value).trim() === "")) return;
      rows.push(Object.fromEntries(values.map((value, index) => [headers[index] ?? `column${index}`, String(value ?? "").trim()])));
    });
    return rows;
  }

  private async validateRows(companyId: string, type: ImportType, rows: Record<string, string>[]) {
    const seen = new Set<string>();
    const [departments, branches, employees] = await Promise.all([
      this.prisma.department.findMany({ where: { companyId } }),
      this.prisma.branch.findMany({ where: { companyId } }),
      this.prisma.employee.findMany({ where: { companyId } })
    ]);
    const departmentNames = new Set(departments.map((item) => item.name.toLowerCase()));
    const branchNames = new Set(branches.map((item) => item.name.toLowerCase()));
    const employeeEmails = new Set(employees.map((item) => item.email.toLowerCase()));
    return rows.map((data, index) => {
      const rowNumber = index + 2;
      const errors: ImportError[] = [];
      this.validateRow(type, rowNumber, data, seen, departmentNames, branchNames, employeeEmails, errors);
      return { rowNumber, data, valid: errors.length === 0, errors };
    });
  }

  private validateRow(type: ImportType, rowNumber: number, data: Record<string, string>, seen: Set<string>, departmentNames: Set<string>, branchNames: Set<string>, employeeEmails: Set<string>, errors: ImportError[]) {
    const required = (field: string) => {
      if (!rowValue(data, field)) errors.push(error(rowNumber, field, "REQUIRED", `${field} is required.`, `الحقل ${field} مطلوب.`));
    };
    if (type === ImportType.DEPARTMENTS) {
      required("name");
      const key = rowValue(data, "name").toLowerCase();
      if (seen.has(key)) errors.push(error(rowNumber, "name", "DUPLICATE_ROW", "Duplicate department in this file.", "القسم مكرر في الملف."));
      seen.add(key);
    }
    if (type === ImportType.BRANCHES_OFFICES) {
      required("name");
      const key = rowValue(data, "name").toLowerCase();
      if (seen.has(key)) errors.push(error(rowNumber, "name", "DUPLICATE_ROW", "Duplicate branch in this file.", "الفرع مكرر في الملف."));
      seen.add(key);
      for (const field of ["latitude", "longitude", "allowedRadiusMeters"]) {
        if (rowValue(data, field) && numberOrNull(rowValue(data, field)) == null) errors.push(error(rowNumber, field, "INVALID_NUMBER", `${field} must be numeric.`, `الحقل ${field} يجب أن يكون رقميا.`));
      }
    }
    if (type === ImportType.HOLIDAYS) {
      for (const field of ["date", "nameEn", "nameAr"]) required(field);
      if (rowValue(data, "date") && !dateOnly(rowValue(data, "date"))) errors.push(error(rowNumber, "date", "INVALID_DATE", "Date must use YYYY-MM-DD.", "يجب أن يكون التاريخ بصيغة YYYY-MM-DD."));
      if (rowValue(data, "type") && !Object.values(HolidayType).includes(rowValue(data, "type") as HolidayType)) errors.push(error(rowNumber, "type", "INVALID_ENUM", "Holiday type is invalid.", "نوع العطلة غير صالح."));
    }
    if (type === ImportType.EMPLOYEES) {
      for (const field of ["name", "email", "jobTitle", "startDate"]) required(field);
      const emailValue = rowValue(data, "email").toLowerCase();
      if (emailValue && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) errors.push(error(rowNumber, "email", "INVALID_EMAIL", "Email is invalid.", "البريد الإلكتروني غير صالح."));
      if (seen.has(emailValue)) errors.push(error(rowNumber, "email", "DUPLICATE_ROW", "Duplicate employee email in this file.", "البريد الإلكتروني مكرر في الملف."));
      seen.add(emailValue);
      if (rowValue(data, "department") && !departmentNames.has(rowValue(data, "department").toLowerCase())) errors.push(error(rowNumber, "department", "UNKNOWN_DEPARTMENT", "Department does not exist.", "القسم غير موجود."));
      if (rowValue(data, "branch") && !branchNames.has(rowValue(data, "branch").toLowerCase())) errors.push(error(rowNumber, "branch", "UNKNOWN_BRANCH", "Branch does not exist.", "الفرع غير موجود."));
      if (rowValue(data, "managerEmail") && !employeeEmails.has(rowValue(data, "managerEmail").toLowerCase())) errors.push(error(rowNumber, "managerEmail", "UNKNOWN_MANAGER", "Manager email does not exist.", "بريد المدير غير موجود."));
      if (rowValue(data, "startDate") && !dateOnly(rowValue(data, "startDate"))) errors.push(error(rowNumber, "startDate", "INVALID_DATE", "Start date must use YYYY-MM-DD.", "يجب أن يكون تاريخ البداية بصيغة YYYY-MM-DD."));
      for (const field of ["salary", "leaveBalance", "agreedDailyMinutes"]) {
        if (rowValue(data, field) && numberOrNull(rowValue(data, field)) == null) errors.push(error(rowNumber, field, "INVALID_NUMBER", `${field} must be numeric.`, `الحقل ${field} يجب أن يكون رقميا.`));
      }
    }
    if (type === ImportType.PAYROLL_OPENING_BALANCES) {
      for (const field of ["email", "salary"]) required(field);
      const emailValue = rowValue(data, "email").toLowerCase();
      if (emailValue && !employeeEmails.has(emailValue)) errors.push(error(rowNumber, "email", "UNKNOWN_EMPLOYEE", "Employee email does not exist.", "بريد الموظف غير موجود."));
      if (rowValue(data, "salary") && numberOrNull(rowValue(data, "salary")) == null) errors.push(error(rowNumber, "salary", "INVALID_NUMBER", "Salary must be numeric.", "يجب أن يكون الراتب رقميا."));
      if (rowValue(data, "leaveBalance") && numberOrNull(rowValue(data, "leaveBalance")) == null) errors.push(error(rowNumber, "leaveBalance", "INVALID_NUMBER", "Leave balance must be numeric.", "يجب أن يكون رصيد الإجازة رقميا."));
    }
  }

  private async commitRow(tx: Prisma.TransactionClient, companyId: string, type: ImportType, data: Record<string, string>) {
    if (type === ImportType.DEPARTMENTS) {
      await tx.department.upsert({
        where: { companyId_name: { companyId, name: rowValue(data, "name") } },
        update: { status: (rowValue(data, "status") as OrgUnitStatus) || OrgUnitStatus.ACTIVE },
        create: { companyId, name: rowValue(data, "name"), status: (rowValue(data, "status") as OrgUnitStatus) || OrgUnitStatus.ACTIVE }
      });
    }
    if (type === ImportType.BRANCHES_OFFICES) {
      const payload = {
        city: rowValue(data, "city") || undefined,
        address: rowValue(data, "address") || undefined,
        isPhysicalOffice: booleanValue(rowValue(data, "isPhysicalOffice")),
        latitude: numberOrNull(rowValue(data, "latitude")),
        longitude: numberOrNull(rowValue(data, "longitude")),
        allowedRadiusMeters: numberOrNull(rowValue(data, "allowedRadiusMeters")) ?? 150,
        allowedIpCidrs: rowValue(data, "allowedIpCidrs").split(/[;,]/).map((item) => item.trim()).filter(Boolean),
        wifiHints: rowValue(data, "wifiHints").split(/[;,]/).map((item) => item.trim()).filter(Boolean),
        attendanceValidationEnabled: booleanValue(rowValue(data, "attendanceValidationEnabled")),
        status: (rowValue(data, "status") as OrgUnitStatus) || OrgUnitStatus.ACTIVE
      };
      await tx.branch.upsert({ where: { companyId_name: { companyId, name: rowValue(data, "name") } }, update: payload, create: { companyId, name: rowValue(data, "name"), ...payload } });
    }
    if (type === ImportType.HOLIDAYS) {
      const date = dateOnly(rowValue(data, "date"))!;
      await tx.companyHoliday.upsert({
        where: { companyId_date_nameEn: { companyId, date, nameEn: rowValue(data, "nameEn") } },
        update: {
          nameAr: rowValue(data, "nameAr"),
          type: (rowValue(data, "type") as HolidayType) || HolidayType.PUBLIC,
          observed: booleanValue(rowValue(data, "observed"), true),
          optional: booleanValue(rowValue(data, "optional")),
          active: booleanValue(rowValue(data, "active"), true),
          sourceNotes: rowValue(data, "sourceNotes") || undefined
        },
        create: {
          companyId,
          date,
          year: date.getUTCFullYear(),
          nameEn: rowValue(data, "nameEn"),
          nameAr: rowValue(data, "nameAr"),
          type: (rowValue(data, "type") as HolidayType) || HolidayType.PUBLIC,
          observed: booleanValue(rowValue(data, "observed"), true),
          optional: booleanValue(rowValue(data, "optional")),
          active: booleanValue(rowValue(data, "active"), true),
          sourceNotes: rowValue(data, "sourceNotes") || undefined
        }
      });
    }
    if (type === ImportType.EMPLOYEES) {
      const department = rowValue(data, "department") ? await tx.department.findFirst({ where: { companyId, name: rowValue(data, "department") } }) : null;
      const branch = rowValue(data, "branch") ? await tx.branch.findFirst({ where: { companyId, name: rowValue(data, "branch") } }) : null;
      const manager = rowValue(data, "managerEmail") ? await tx.employee.findFirst({ where: { companyId, email: rowValue(data, "managerEmail") } }) : null;
      const payload = {
        name: rowValue(data, "name"),
        phone: rowValue(data, "phone") || undefined,
        jobTitle: rowValue(data, "jobTitle"),
        departmentId: department?.id,
        branchId: branch?.id,
        managerId: manager?.id,
        startDate: dateOnly(rowValue(data, "startDate"))!,
        salaryOptional: numberOrNull(rowValue(data, "salary")),
        leaveBalance: numberOrNull(rowValue(data, "leaveBalance")) ?? 14,
        agreedDailyMinutes: numberOrNull(rowValue(data, "agreedDailyMinutes")) ?? 480,
        status: (rowValue(data, "status") as EmploymentStatus) || EmploymentStatus.ACTIVE
      };
      await tx.employee.upsert({ where: { companyId_email: { companyId, email: rowValue(data, "email").toLowerCase() } }, update: payload, create: { companyId, email: rowValue(data, "email").toLowerCase(), ...payload } });
    }
    if (type === ImportType.PAYROLL_OPENING_BALANCES) {
      await tx.employee.update({
        where: { companyId_email: { companyId, email: rowValue(data, "email").toLowerCase() } },
        data: {
          salaryOptional: numberOrNull(rowValue(data, "salary")),
          ...(rowValue(data, "leaveBalance") ? { leaveBalance: numberOrNull(rowValue(data, "leaveBalance")) ?? undefined } : {})
        }
      });
    }
  }

  private async audit(user: RequestUser, action: string, entityType: string, entityId: string, metadata?: Record<string, unknown>) {
    await this.prisma.auditLog.create({ data: { companyId: user.companyId, actorUserId: user.id, action, entityType, entityId, metadata: metadata as Prisma.InputJsonValue | undefined } });
  }
}
