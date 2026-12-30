import { ImplementationStepKey, ImplementationStepStatus, ImportBatchStatus, ImportType, PrismaClient, ReportTemplate, SupportCategory, SupportPriority, UserRole, WhatsAppProvider, WhatsAppTemplateCategory } from "@prisma/client";
import { hash } from "bcryptjs";
import { palestinianPayrollRuleDefaults, palestinianPitBracketDefaults } from "../src/modules/payroll/payroll-defaults";
import { palestinianHolidayDefaults, palestinianLaborPolicyDefaults } from "../src/modules/policies/palestinian-defaults";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await hash("Password123!", 12);

  const platformAdmin = await prisma.user.upsert({
    where: { email: "platform@horizonps.local" },
    update: {},
    create: {
      name: "Platform Admin",
      email: "platform@horizonps.local",
      passwordHash,
      role: UserRole.PLATFORM_ADMIN
    }
  });

  const company = await prisma.company.upsert({
    where: { id: "00000000-0000-0000-0000-000000000001" },
    update: { manualTimesheetEnabled: true },
    create: {
      id: "00000000-0000-0000-0000-000000000001",
      name: "Horizon Pilot Company",
      language: "en",
      timezone: "Asia/Jerusalem",
      manualTimesheetEnabled: true,
      status: "PILOT"
    }
  });

  const existingLaborPolicy = await prisma.laborPolicy.findFirst({ where: { companyId: company.id } });
  if (!existingLaborPolicy) {
    await prisma.laborPolicy.create({ data: palestinianLaborPolicyDefaults(company) });
  }

  for (const holiday of [...palestinianHolidayDefaults(2026), ...palestinianHolidayDefaults(2027)]) {
    await prisma.companyHoliday.upsert({
      where: { companyId_date_nameEn: { companyId: company.id, date: holiday.date, nameEn: holiday.nameEn } },
      update: { ...holiday, companyId: company.id },
      create: { ...holiday, companyId: company.id }
    });
  }

  const department = await prisma.department.upsert({
    where: { companyId_name: { companyId: company.id, name: "Engineering" } },
    update: {},
    create: { companyId: company.id, name: "Engineering" }
  });

  const branch = await prisma.branch.upsert({
    where: { companyId_name: { companyId: company.id, name: "Ramallah Office" } },
    update: {
      city: "Ramallah",
      address: "Al-Masyoun, Ramallah",
      isPhysicalOffice: true,
      latitude: 31.9038,
      longitude: 35.2034,
      allowedRadiusMeters: 150,
      allowedIpCidrs: ["127.0.0.1", "10.0.0.0/8"],
      wifiHints: ["HorizonPS-Office"],
      attendanceValidationEnabled: true
    },
    create: {
      companyId: company.id,
      name: "Ramallah Office",
      city: "Ramallah",
      address: "Al-Masyoun, Ramallah",
      isPhysicalOffice: true,
      latitude: 31.9038,
      longitude: 35.2034,
      allowedRadiusMeters: 150,
      allowedIpCidrs: ["127.0.0.1", "10.0.0.0/8"],
      wifiHints: ["HorizonPS-Office"],
      attendanceValidationEnabled: true
    }
  });

  const ownerEmployee = await prisma.employee.upsert({
    where: { companyId_email: { companyId: company.id, email: "owner@horizonps.local" } },
    update: { salaryOptional: 9000, branchId: branch.id },
    create: {
      companyId: company.id,
      name: "Owner User",
      email: "owner@horizonps.local",
      jobTitle: "Owner",
      departmentId: department.id,
      branchId: branch.id,
      startDate: new Date("2026-01-01"),
      salaryOptional: 9000
    }
  });

  await prisma.user.upsert({
    where: { email: "owner@horizonps.local" },
    update: {},
    create: {
      companyId: company.id,
      employeeId: ownerEmployee.id,
      name: "Owner User",
      email: "owner@horizonps.local",
      passwordHash,
      role: UserRole.OWNER
    }
  });

  const managerEmployee = await prisma.employee.upsert({
    where: { companyId_email: { companyId: company.id, email: "manager@horizonps.local" } },
    update: { salaryOptional: 7000, branchId: branch.id },
    create: {
      companyId: company.id,
      name: "Manager User",
      email: "manager@horizonps.local",
      jobTitle: "Engineering Manager",
      departmentId: department.id,
      branchId: branch.id,
      startDate: new Date("2026-01-15"),
      salaryOptional: 7000
    }
  });

  await prisma.user.upsert({
    where: { email: "manager@horizonps.local" },
    update: {},
    create: {
      companyId: company.id,
      employeeId: managerEmployee.id,
      name: "Manager User",
      email: "manager@horizonps.local",
      passwordHash,
      role: UserRole.MANAGER
    }
  });

  const employee = await prisma.employee.upsert({
    where: { companyId_email: { companyId: company.id, email: "employee@horizonps.local" } },
    update: { salaryOptional: 4500, branchId: branch.id },
    create: {
      companyId: company.id,
      name: "Employee User",
      email: "employee@horizonps.local",
      jobTitle: "Frontend Developer",
      departmentId: department.id,
      branchId: branch.id,
      managerId: managerEmployee.id,
      startDate: new Date("2026-02-01"),
      salaryOptional: 4500
    }
  });

  const payrollRuleSet = await prisma.payrollRuleSet.upsert({
    where: { id: "00000000-0000-0000-0000-000000000003" },
    update: palestinianPayrollRuleDefaults(company.id),
    create: { id: "00000000-0000-0000-0000-000000000003", ...palestinianPayrollRuleDefaults(company.id) }
  });
  await prisma.payrollTaxBracket.deleteMany({ where: { ruleSetId: payrollRuleSet.id } });
  await prisma.payrollTaxBracket.createMany({
    data: palestinianPitBracketDefaults().map((bracket) => ({ ...bracket, ruleSetId: payrollRuleSet.id }))
  });
  await prisma.payrollPeriod.upsert({
    where: { companyId_month: { companyId: company.id, month: "2026-06" } },
    update: { periodStart: new Date("2026-06-01"), periodEnd: new Date("2026-06-30") },
    create: { companyId: company.id, month: "2026-06", periodStart: new Date("2026-06-01"), periodEnd: new Date("2026-06-30") }
  });

  await prisma.user.upsert({
    where: { email: "employee@horizonps.local" },
    update: {},
    create: {
      companyId: company.id,
      employeeId: employee.id,
      name: "Employee User",
      email: "employee@horizonps.local",
      passwordHash,
      role: UserRole.EMPLOYEE
    }
  });

  const leaveType = await prisma.leaveType.upsert({
    where: { companyId_name: { companyId: company.id, name: "Annual Leave" } },
    update: {},
    create: { companyId: company.id, name: "Annual Leave", affectsBalance: true, defaultAnnualDays: 14 }
  });

  await prisma.leaveType.upsert({
    where: { companyId_name: { companyId: company.id, name: "Sick Leave" } },
    update: {},
    create: { companyId: company.id, name: "Sick Leave", affectsBalance: false, requiresAttachment: false }
  });

  const existingDemoLeave = await prisma.leaveRequest.findFirst({
    where: { companyId: company.id, employeeId: employee.id, leaveTypeId: leaveType.id, startDate: new Date("2026-06-15") }
  });
  if (!existingDemoLeave) {
    await prisma.leaveRequest.create({
      data: {
      companyId: company.id,
      employeeId: employee.id,
      leaveTypeId: leaveType.id,
      startDate: new Date("2026-06-15"),
      endDate: new Date("2026-06-16"),
      numberOfDays: 2,
      reason: "Family appointment"
      }
    });
  }

  const job = await prisma.job.upsert({
    where: { publicSlug: "frontend-developer-demo" },
    update: {},
    create: {
      companyId: company.id,
      departmentId: department.id,
      title: "Frontend Developer",
      location: "Ramallah",
      jobType: "Full-time",
      description: "Build polished HR and ATS workflows for SMEs.",
      requirements: "React, TypeScript, API integration, strong communication.",
      status: "PUBLISHED",
      publicSlug: "frontend-developer-demo"
    }
  });

  const existingQuestions = await prisma.screeningQuestion.count({ where: { jobId: job.id } });
  if (existingQuestions === 0) {
    await prisma.screeningQuestion.createMany({
      data: [
        { jobId: job.id, label: "What React project are you most proud of?", type: "TEXT", required: true, sortOrder: 0 },
        { jobId: job.id, label: "When could you start?", type: "TEXT", required: false, sortOrder: 1 }
      ]
    });
  }

  await prisma.candidate.upsert({
    where: { jobId_email: { jobId: job.id, email: "candidate@example.com" } },
    update: {},
    create: {
      companyId: company.id,
      jobId: job.id,
      name: "Sample Candidate",
      email: "candidate@example.com",
      phone: "+970599000000",
      city: "Ramallah",
      availability: "Two weeks"
    }
  });

  const reportDefinitions = [
    {
      id: "00000000-0000-0000-0000-000000000501",
      name: "Attendance Exceptions",
      description: "Late, absent, missing checkout, and office-validation exceptions.",
      template: ReportTemplate.LATENESS_ABSENCE,
      filters: { month: "2026-06" },
      columns: ["date", "employee", "department", "branch", "status", "officeValidationStatus", "lateMinutes", "correctionReason"],
      language: "en"
    },
    {
      id: "00000000-0000-0000-0000-000000000502",
      name: "Payroll Summary",
      description: "Payroll snapshot totals by employee.",
      template: ReportTemplate.PAYROLL_SUMMARY,
      filters: { month: "2026-06" },
      columns: ["month", "employee", "department", "branch", "currency", "grossPay", "pitDeduction", "otherDeductions", "netPay", "status"],
      language: "en"
    },
    {
      id: "00000000-0000-0000-0000-000000000503",
      name: "Employee Directory",
      description: "Current employee directory with departments and offices.",
      template: ReportTemplate.EMPLOYEE_DIRECTORY,
      filters: {},
      columns: ["employee", "email", "phone", "jobTitle", "department", "branch", "manager", "status", "agreedDailyMinutes"],
      language: "en"
    }
  ];
  for (const definition of reportDefinitions) {
    await prisma.reportDefinition.upsert({
      where: { id: definition.id },
      update: {
        name: definition.name,
        description: definition.description,
        template: definition.template,
        filters: definition.filters,
        columns: definition.columns,
        language: definition.language,
        archivedAt: null,
        updatedById: platformAdmin.id
      },
      create: {
        ...definition,
        companyId: company.id,
        createdById: platformAdmin.id
      }
    });
  }

  await prisma.whatsAppProviderConfig.upsert({
    where: { companyId_provider: { companyId: company.id, provider: WhatsAppProvider.SANDBOX } },
    update: { enabled: true, sandbox: true, senderId: "sandbox", webhookVerifyToken: "sandbox-token", defaultLanguage: "en" },
    create: { companyId: company.id, provider: WhatsAppProvider.SANDBOX, enabled: true, sandbox: true, senderId: "sandbox", webhookVerifyToken: "sandbox-token", defaultLanguage: "en" }
  });
  const whatsappTemplates = [
    ["support_update", WhatsAppTemplateCategory.SUPPORT, "en", "Hello {name}, your support ticket has an update in HorizonPS.", ["name"]],
    ["support_update", WhatsAppTemplateCategory.SUPPORT, "ar", "مرحبا {name}، توجد متابعة على تذكرة الدعم في HorizonPS.", ["name"]],
    ["candidate_followup", WhatsAppTemplateCategory.CANDIDATE, "en", "Hello {name}, thank you for applying for {role}.", ["name", "role"]],
    ["interview_invite", WhatsAppTemplateCategory.INTERVIEW, "en", "Hello {name}, please reply with your availability for {role}.", ["name", "role"]],
    ["leave_reminder", WhatsAppTemplateCategory.LEAVE, "en", "Hello {name}, please review your leave request status.", ["name"]],
    ["payroll_ready", WhatsAppTemplateCategory.PAYROLL, "en", "Hello {name}, your payslip is ready in HorizonPS.", ["name"]],
    ["attendance_missing_checkout", WhatsAppTemplateCategory.ATTENDANCE, "en", "Hello {name}, your attendance is missing checkout.", ["name"]]
  ] as const;
  for (const [key, category, language, bodyPreview, variables] of whatsappTemplates) {
    await prisma.whatsAppTemplate.upsert({
      where: { companyId_key_language: { companyId: company.id, key, language } },
      update: { category, providerTemplateName: key, bodyPreview, variables: [...variables], approved: true, active: true },
      create: { companyId: company.id, key, category, language, providerTemplateName: key, bodyPreview, variables: [...variables], approved: true, active: true }
    });
  }
  await prisma.whatsAppConsent.upsert({
    where: { companyId_phone: { companyId: company.id, phone: "970599000000" } },
    update: { optedIn: true, optedInAt: new Date(), source: "seed", notes: "Demo candidate consent" },
    create: { companyId: company.id, phone: "970599000000", optedIn: true, optedInAt: new Date(), source: "seed", notes: "Demo candidate consent" }
  });
  await prisma.supportTicket.upsert({
    where: { id: "00000000-0000-0000-0000-000000000601" },
    update: { category: SupportCategory.IMPLEMENTATION, priority: SupportPriority.NORMAL, subject: "Pilot onboarding help", description: "Need help reviewing the Palestinian pilot setup." },
    create: {
      id: "00000000-0000-0000-0000-000000000601",
      companyId: company.id,
      requesterUserId: platformAdmin.id,
      category: SupportCategory.IMPLEMENTATION,
      priority: SupportPriority.NORMAL,
      subject: "Pilot onboarding help",
      description: "Need help reviewing the Palestinian pilot setup."
    }
  });

  const implementationSteps = [
    ImplementationStepKey.COMPANY_PROFILE,
    ImplementationStepKey.DEPARTMENTS,
    ImplementationStepKey.BRANCHES_OFFICES,
    ImplementationStepKey.EMPLOYEES,
    ImplementationStepKey.SCHEDULES,
    ImplementationStepKey.HOLIDAYS,
    ImplementationStepKey.REPORTS,
    ImplementationStepKey.SUPPORT
  ];
  for (const stepKey of implementationSteps) {
    await prisma.implementationStep.upsert({
      where: { companyId_stepKey: { companyId: company.id, stepKey } },
      update: { autoStatus: ImplementationStepStatus.COMPLETE, effectiveStatus: ImplementationStepStatus.COMPLETE },
      create: { companyId: company.id, stepKey, autoStatus: ImplementationStepStatus.COMPLETE, effectiveStatus: ImplementationStepStatus.COMPLETE, completedAt: new Date(), completedById: platformAdmin.id }
    });
  }
  for (const stepKey of [ImplementationStepKey.LEAVE_POLICY, ImplementationStepKey.PAYROLL_RULES, ImplementationStepKey.WHATSAPP_CONFIG]) {
    await prisma.implementationStep.upsert({
      where: { companyId_stepKey: { companyId: company.id, stepKey } },
      update: { autoStatus: ImplementationStepStatus.NEEDS_REVIEW, effectiveStatus: ImplementationStepStatus.NEEDS_REVIEW, notes: "Demo defaults require HR/legal review before production reliance." },
      create: { companyId: company.id, stepKey, autoStatus: ImplementationStepStatus.NEEDS_REVIEW, effectiveStatus: ImplementationStepStatus.NEEDS_REVIEW, notes: "Demo defaults require HR/legal review before production reliance." }
    });
  }
  await prisma.importBatch.upsert({
    where: { id: "00000000-0000-0000-0000-000000000701" },
    update: {
      type: ImportType.EMPLOYEES,
      status: ImportBatchStatus.COMMITTED,
      sourceFileName: "demo-employees.xlsx",
      validRowCount: 3,
      errorRowCount: 0,
      committedById: platformAdmin.id,
      committedAt: new Date()
    },
    create: {
      id: "00000000-0000-0000-0000-000000000701",
      companyId: company.id,
      type: ImportType.EMPLOYEES,
      status: ImportBatchStatus.COMMITTED,
      sourceFileName: "demo-employees.xlsx",
      language: "en",
      previewRows: [],
      errorRows: [],
      validRowCount: 3,
      errorRowCount: 0,
      createdById: platformAdmin.id,
      committedById: platformAdmin.id,
      committedAt: new Date()
    }
  });

  await prisma.auditLog.create({
    data: {
      actorUserId: platformAdmin.id,
      action: "SEED_COMPLETED",
      entityType: "System",
      metadata: { demoPassword: "Password123!" }
    }
  });
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
