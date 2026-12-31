import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { AttendanceEntrySource, CandidateStage, JobStatus, LeaveRequestStatus, OfficeValidationStatus, Prisma, PrismaClient, SupportCategory, SupportPriority, SupportStatus, UserRole } from "@prisma/client";
import { hash } from "bcryptjs";
import { AttendanceService, calculateAttendanceStatus, dateKey, startOfDay, timeOnDate } from "../src/modules/attendance/attendance.service";

// Fills the dev server with a fictional company. Runs on every deploy but only seeds once.
const prisma = new PrismaClient();
const attendance = new AttendanceService();

const COMPANY_ID = "00000000-0000-0000-0000-000000000001";
const DONE = "COMPANY_SEED_COMPLETED";
const ATTENDANCE_DAYS = 60;

type Person = { key: string; name: string; title: string; dept: string; branch: "Ramallah Office" | "Nablus Office"; manager?: string; role: UserRole; start: string; salary: number };

const { OWNER, HR_ADMIN, MANAGER, EMPLOYEE } = UserRole;
const R = "Ramallah Office";
const N = "Nablus Office";
// The first three are the accounts seed.ts creates. The key is the part of the email before the @.
const people: Person[] = [
  { key: "owner", name: "Samir Khalil", title: "Chief Executive Officer", dept: "Operations", branch: R, role: OWNER, start: "2021-03-01", salary: 18000 },
  { key: "manager", name: "Lina Haddad", title: "Engineering Manager", dept: "Engineering", branch: R, manager: "owner", role: MANAGER, start: "2021-09-05", salary: 13500 },
  { key: "employee", name: "Omar Nasser", title: "Frontend Developer", dept: "Engineering", branch: R, manager: "manager", role: EMPLOYEE, start: "2024-02-04", salary: 7200 },
  { key: "dana.saleh", name: "Dana Saleh", title: "HR Manager", dept: "Human Resources", branch: R, manager: "owner", role: HR_ADMIN, start: "2021-06-01", salary: 11000 },
  { key: "yousef.barakat", name: "Yousef Barakat", title: "HR Specialist", dept: "Human Resources", branch: R, manager: "dana.saleh", role: HR_ADMIN, start: "2023-04-02", salary: 6500 },
  { key: "maha.odeh", name: "Maha Odeh", title: "Recruiter", dept: "Human Resources", branch: N, manager: "dana.saleh", role: EMPLOYEE, start: "2025-01-05", salary: 5600 },
  { key: "tareq.mansour", name: "Tareq Mansour", title: "Senior Backend Developer", dept: "Engineering", branch: R, manager: "manager", role: EMPLOYEE, start: "2022-01-09", salary: 10500 },
  { key: "hala.qasem", name: "Hala Qasem", title: "Backend Developer", dept: "Engineering", branch: N, manager: "manager", role: EMPLOYEE, start: "2023-08-06", salary: 7800 },
  { key: "basel.awad", name: "Basel Awad", title: "QA Engineer", dept: "Engineering", branch: R, manager: "manager", role: EMPLOYEE, start: "2023-11-05", salary: 6400 },
  { key: "noor.jaber", name: "Noor Jaber", title: "UI/UX Designer", dept: "Engineering", branch: R, manager: "manager", role: EMPLOYEE, start: "2024-05-05", salary: 6900 },
  { key: "fadi.hamdan", name: "Fadi Hamdan", title: "DevOps Engineer", dept: "Engineering", branch: N, manager: "manager", role: EMPLOYEE, start: "2022-10-02", salary: 9800 },
  { key: "rami.shaheen", name: "Rami Shaheen", title: "Sales Manager", dept: "Sales", branch: R, manager: "owner", role: MANAGER, start: "2022-02-06", salary: 11500 },
  { key: "salma.taha", name: "Salma Taha", title: "Account Executive", dept: "Sales", branch: R, manager: "rami.shaheen", role: EMPLOYEE, start: "2023-03-05", salary: 6200 },
  { key: "khaled.zidan", name: "Khaled Zidan", title: "Sales Representative", dept: "Sales", branch: N, manager: "rami.shaheen", role: EMPLOYEE, start: "2024-09-01", salary: 5200 },
  { key: "aya.salem", name: "Aya Salem", title: "Marketing Specialist", dept: "Sales", branch: R, manager: "rami.shaheen", role: EMPLOYEE, start: "2024-01-07", salary: 5900 },
  { key: "majd.issa", name: "Majd Issa", title: "Customer Success Associate", dept: "Sales", branch: N, manager: "rami.shaheen", role: EMPLOYEE, start: "2025-06-01", salary: 4900 },
  { key: "reem.farah", name: "Reem Farah", title: "Finance Manager", dept: "Finance", branch: R, manager: "owner", role: MANAGER, start: "2021-11-07", salary: 12000 },
  { key: "anas.darwish", name: "Anas Darwish", title: "Senior Accountant", dept: "Finance", branch: R, manager: "reem.farah", role: EMPLOYEE, start: "2022-07-03", salary: 7600 },
  { key: "layan.hijazi", name: "Layan Hijazi", title: "Payroll Accountant", dept: "Finance", branch: R, manager: "reem.farah", role: EMPLOYEE, start: "2024-03-03", salary: 6100 },
  { key: "ziad.masri", name: "Ziad Masri", title: "Operations Manager", dept: "Operations", branch: N, manager: "owner", role: MANAGER, start: "2022-04-03", salary: 11200 },
  { key: "hiba.yaseen", name: "Hiba Yaseen", title: "Office Coordinator", dept: "Operations", branch: R, manager: "ziad.masri", role: EMPLOYEE, start: "2023-05-07", salary: 4600 },
  { key: "wael.sabri", name: "Wael Sabri", title: "IT Support Technician", dept: "Operations", branch: N, manager: "ziad.masri", role: EMPLOYEE, start: "2024-10-06", salary: 5100 },
  { key: "jana.rashid", name: "Jana Rashid", title: "Procurement Officer", dept: "Operations", branch: N, manager: "ziad.masri", role: EMPLOYEE, start: "2023-09-03", salary: 5400 },
  { key: "adam.karam", name: "Adam Karam", title: "Junior Frontend Developer", dept: "Engineering", branch: R, manager: "manager", role: EMPLOYEE, start: "2026-08-02", salary: 4800 }
];

const departmentManagers: Record<string, string> = { Engineering: "manager", "Human Resources": "dana.saleh", Sales: "rami.shaheen", Finance: "reem.farah", Operations: "ziad.masri" };

// Fixed seed, so every fresh database gets the same history.
let state = 20260101;
function random() {
  state = (state * 1103515245 + 12345) % 2147483648;
  return state / 2147483648;
}
const between = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
const email = (key: string) => `${key}@horizonps.local`;
const today = startOfDay(new Date());
function day(offset: number) {
  const date = new Date(today);
  date.setDate(date.getDate() + offset);
  return date;
}

async function seed(tx: Prisma.TransactionClient, passwordHash: string) {
  const company = await tx.company.findUniqueOrThrow({ where: { id: COMPANY_ID } });
  const companyId = company.id;

  const branches = new Map<string, string>();
  const ramallah = await tx.branch.findUniqueOrThrow({ where: { companyId_name: { companyId, name: R } } });
  const nablus = await tx.branch.create({ data: { companyId, name: N, city: "Nablus", address: "Rafidia Street, Nablus", isPhysicalOffice: true } });
  branches.set(R, ramallah.id).set(N, nablus.id);

  const departments = new Map<string, string>();
  for (const name of Object.keys(departmentManagers)) {
    const department = await tx.department.upsert({ where: { companyId_name: { companyId, name } }, update: {}, create: { companyId, name } });
    departments.set(name, department.id);
  }

  // Managers come before their reports in the list, so managerId always resolves.
  const employeeIds = new Map<string, string>();
  const userIds = new Map<string, string>();
  for (const [index, person] of people.entries()) {
    const details = {
      name: person.name,
      jobTitle: person.title,
      phone: `+97059900${String(1000 + index)}`,
      departmentId: departments.get(person.dept)!,
      branchId: branches.get(person.branch)!,
      managerId: person.manager ? employeeIds.get(person.manager)! : null,
      startDate: startOfDay(new Date(`${person.start}T00:00:00`)),
      salaryOptional: person.salary
    };
    const employee = await tx.employee.upsert({
      where: { companyId_email: { companyId, email: email(person.key) } },
      update: details,
      create: { companyId, email: email(person.key), ...details }
    });
    const user = await tx.user.upsert({
      where: { email: email(person.key) },
      update: { name: person.name },
      create: { companyId, employeeId: employee.id, name: person.name, email: email(person.key), passwordHash, role: person.role }
    });
    employeeIds.set(person.key, employee.id);
    userIds.set(person.key, user.id);
  }
  for (const [name, manager] of Object.entries(departmentManagers)) {
    await tx.department.update({ where: { id: departments.get(name)! }, data: { managerId: employeeIds.get(manager)! } });
  }

  const holidays = new Set((await tx.companyHoliday.findMany({ where: { companyId } })).map((holiday) => dateKey(holiday.date)));
  const isWorkday = (date: Date) => !company.weekendDays.includes(date.getDay()) && !holidays.has(dateKey(date));

  const leaveTypes = new Map((await tx.leaveType.findMany({ where: { companyId } })).map((type) => [type.name, type]));
  const { APPROVED, PENDING, REJECTED } = LeaveRequestStatus;
  const leaves: Array<[string, string, number, number, LeaveRequestStatus, string]> = [
    ["employee", "Annual Leave", -40, -38, APPROVED, "Family trip"],
    ["hala.qasem", "Sick Leave", -25, -24, APPROVED, "Flu"],
    ["salma.taha", "Annual Leave", -33, -29, APPROVED, "Wedding in the family"],
    ["wael.sabri", "Sick Leave", -12, -11, APPROVED, "Dental surgery"],
    ["reem.farah", "Annual Leave", -18, -15, APPROVED, "Vacation"],
    ["tareq.mansour", "Annual Leave", 6, 10, APPROVED, "Travel"],
    ["basel.awad", "Annual Leave", 8, 9, PENDING, "Moving to a new apartment"],
    ["noor.jaber", "Annual Leave", 13, 17, PENDING, "Vacation"],
    ["khaled.zidan", "Annual Leave", 5, 6, PENDING, "Personal errands"],
    ["layan.hijazi", "Annual Leave", 3, 7, REJECTED, "Short break"],
    ["jana.rashid", "Sick Leave", -1, -1, PENDING, "Migraine"]
  ];
  const onLeave = new Set<string>();
  for (const [key, typeName, from, to, status, reason] of leaves) {
    const type = leaveTypes.get(typeName)!;
    const workdays: Date[] = [];
    for (let offset = from; offset <= to; offset += 1) if (isWorkday(day(offset))) workdays.push(day(offset));
    if (workdays.length === 0) continue;
    const approver = people.find((person) => person.key === key)!.manager!;
    await tx.leaveRequest.create({
      data: {
        companyId,
        employeeId: employeeIds.get(key)!,
        leaveTypeId: type.id,
        startDate: workdays[0],
        endDate: workdays[workdays.length - 1],
        numberOfDays: workdays.length,
        reason,
        status,
        approvedById: status === PENDING ? null : userIds.get(approver)!,
        rejectionReason: status === REJECTED ? "Falls in the payroll closing week" : null
      }
    });
    if (status !== APPROVED) continue;
    for (const date of workdays) onLeave.add(`${key}:${dateKey(date)}`);
    if (type.affectsBalance) await tx.employee.update({ where: { id: employeeIds.get(key)! }, data: { leaveBalance: { decrement: workdays.length } } });
  }

  // Stops at yesterday, so everyone can still check in on the day of the deploy.
  const records: Prisma.AttendanceRecordCreateManyInput[] = [];
  const entries: Prisma.AttendanceTimeEntryCreateManyInput[] = [];
  for (const person of people) {
    const employeeId = employeeIds.get(person.key)!;
    for (let offset = -ATTENDANCE_DAYS; offset < 0; offset += 1) {
      const date = day(offset);
      if (!isWorkday(date) || date < new Date(`${person.start}T00:00:00`) || onLeave.has(`${person.key}:${dateKey(date)}`)) continue;
      const roll = random();
      if (roll < 0.02) continue; // absent
      const checkIn = timeOnDate(date, "07:45");
      checkIn.setMinutes(checkIn.getMinutes() + (roll < 0.12 ? between(30, 75) : between(0, 24)));
      const checkOut = timeOnDate(date, "16:00");
      checkOut.setMinutes(checkOut.getMinutes() + between(0, 45));
      const missedCheckout = roll > 0.985;
      const validated = person.branch === R;
      records.push({
        companyId,
        employeeId,
        date,
        checkIn,
        checkOut: missedCheckout ? null : checkOut,
        status: calculateAttendanceStatus(company, checkIn, missedCheckout ? null : checkOut),
        workedHours: attendance.workedHours(checkIn, missedCheckout ? null : checkOut),
        lateMinutes: attendance.lateMinutes(company, checkIn),
        officeValidationStatus: !validated ? OfficeValidationStatus.NOT_REQUIRED : random() < 0.04 ? OfficeValidationStatus.OUTSIDE_RADIUS : OfficeValidationStatus.VALID
      });
      if (missedCheckout) continue;
      const breakStart = timeOnDate(date, "12:30");
      const breakEnd = timeOnDate(date, "13:00");
      entries.push({
        companyId,
        employeeId,
        date,
        workStart: checkIn,
        workEnd: checkOut,
        breakStart,
        breakEnd,
        netMinutes: attendance.minutesBetween(checkIn, checkOut) - 30,
        source: AttendanceEntrySource.CLOCK
      });
    }
  }
  await tx.attendanceRecord.createMany({ data: records });
  await tx.attendanceTimeEntry.createMany({ data: entries });

  const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const month = dateKey(lastMonth).slice(0, 7);
  await tx.payrollPeriod.upsert({
    where: { companyId_month: { companyId, month } },
    update: {},
    create: { companyId, month, periodStart: lastMonth, periodEnd: new Date(today.getFullYear(), today.getMonth(), 0) }
  });

  const jobs = new Map<string, string>();
  jobs.set("frontend", (await tx.job.findUniqueOrThrow({ where: { publicSlug: "frontend-developer-demo" } })).id);
  const newJobs: Array<[string, string, string, string, JobStatus, string, string]> = [
    ["sales", "Sales Executive", "Sales", "Nablus", JobStatus.PUBLISHED, "Grow our customer base across the northern West Bank.", "Two years in B2B sales, fluent Arabic and English, driving licence."],
    ["accountant", "Accountant", "Finance", "Ramallah", JobStatus.PUBLISHED, "Own monthly closing, invoices and supplier payments.", "Accounting degree, Excel, experience with local tax filing."],
    ["support", "IT Support Technician", "Operations", "Nablus", JobStatus.CLOSED, "Support staff laptops, network and accounts.", "Windows, networking basics, good communication."],
    ["product", "Product Manager", "Engineering", "Ramallah", JobStatus.DRAFT, "Lead the HR product roadmap.", "Three years in product management, SaaS experience."]
  ];
  for (const [key, title, dept, location, status, description, requirements] of newJobs) {
    const job = await tx.job.create({
      data: {
        companyId, departmentId: departments.get(dept)!, title, location, jobType: "Full-time", description, requirements, status, publicSlug: `${key}-dev`,
        screeningQuestions: { create: [{ label: "Why are you interested in this role?", type: "TEXT", required: true }] }
      }
    });
    jobs.set(key, job.id);
  }

  const S = CandidateStage;
  const candidates: Array<[string, string, CandidateStage, number, string?]> = [
    ["Mira Sayegh", "frontend", S.APPLIED, 2],
    ["Karim Abed", "frontend", S.APPLIED, 4],
    ["Sara Najjar", "frontend", S.SHORTLISTED, 9, "Strong portfolio, book a call this week."],
    ["Ibrahim Atallah", "frontend", S.TECHNICAL_INTERVIEW, 16, "Good React knowledge. Needs a deeper look at testing."],
    ["Yara Bishara", "frontend", S.OFFER, 27, "Everyone on the panel recommends an offer."],
    ["Hasan Omari", "frontend", S.REJECTED, 20, "Looking for a remote-only role."],
    ["Dima Ghanem", "sales", S.APPLIED, 1],
    ["Nabil Asfour", "sales", S.PHONE_SCREEN, 8, "Has existing customer contacts in Nablus and Jenin."],
    ["Ruba Tamimi", "sales", S.FINAL_INTERVIEW, 21, "Excellent references."],
    ["Suhail Diab", "accountant", S.APPLIED, 3],
    ["Amal Nimer", "accountant", S.SHORTLISTED, 11],
    ["Jamal Hourani", "accountant", S.REJECTED, 18, "Not enough experience with monthly closing."],
    ["Wael Sabri", "support", S.HIRED, 58, "Hired. Started in the Nablus office."]
  ];
  for (const [index, [name, jobKey, stage, daysAgo, note]] of candidates.entries()) {
    const question = await tx.screeningQuestion.findFirstOrThrow({ where: { jobId: jobs.get(jobKey)!, required: true } });
    const createdAt = timeOnDate(day(-daysAgo), "10:00");
    const reviewer = userIds.get("dana.saleh")!;
    await tx.candidate.create({
      data: {
        companyId,
        jobId: jobs.get(jobKey)!,
        name,
        email: `${name.toLowerCase().replace(" ", ".")}@example.com`,
        phone: `+97059800${1000 + index}`,
        city: ["Ramallah", "Nablus", "Hebron", "Bethlehem"][index % 4],
        availability: ["Immediately", "Two weeks", "One month"][index % 3],
        expectedSalary: 4500 + (index % 5) * 600,
        stage,
        rejectionReason: stage === S.REJECTED ? note : null,
        hiredEmployeeId: stage === S.HIRED ? employeeIds.get("wael.sabri")! : null,
        createdAt,
        answers: { create: [{ questionId: question.id, answer: "I have worked on similar tasks and would like to grow with your team." }] },
        ...(note ? { notes: { create: [{ authorId: reviewer, note }] } } : {}),
        ...(stage === S.APPLIED ? {} : { stageHistory: { create: [{ fromStage: S.APPLIED, toStage: stage, changedById: reviewer }] } })
      }
    });
  }

  const tickets: Array<[string, SupportCategory, SupportPriority, SupportStatus, string, string]> = [
    ["hiba.yaseen", SupportCategory.GENERAL, SupportPriority.NORMAL, SupportStatus.OPEN, "Update my emergency contact", "Please replace the old phone number on my profile."],
    ["khaled.zidan", SupportCategory.GENERAL, SupportPriority.HIGH, SupportStatus.OPEN, "Attendance missing for Monday", "I checked in from the Nablus office but the day shows as absent."]
  ];
  for (const [key, category, priority, status, subject, description] of tickets) {
    await tx.supportTicket.create({ data: { companyId, requesterUserId: userIds.get(key)!, requesterEmployeeId: employeeIds.get(key)!, category, priority, status, subject, description } });
  }

  await tx.notification.createMany({
    data: ["owner", "dana.saleh"].flatMap((key) => [
      { companyId, userId: userIds.get(key)!, title: "Leave requests waiting", body: "Several leave requests need a decision." },
      { companyId, userId: userIds.get(key)!, title: "New candidate", body: "Dima Ghanem applied for Sales Executive." }
    ])
  });

  await tx.auditLog.create({ data: { id: randomUUID(), companyId, action: DONE, entityType: "System" } });
  return { employees: people.length, attendance: records.length, candidates: candidates.length };
}

async function main() {
  if (await prisma.auditLog.findFirst({ where: { action: DONE } })) {
    console.log("Company data already seeded, nothing to do.");
    return;
  }
  const password = process.env.SEED_PASSWORD ?? "";
  if (!password) throw new Error("SEED_PASSWORD is missing or empty. Set it to a private password of at least 12 characters.");
  if (password === "Password123!") throw new Error("SEED_PASSWORD is the public default password. Choose a different one.");
  if (password.length < 12) throw new Error(`SEED_PASSWORD has ${password.length} characters. It needs at least 12.`);
  execFileSync(process.execPath, ["--import", "tsx", join(__dirname, "seed.ts")], { stdio: "inherit" });
  const passwordHash = await hash(password, 12);
  const counts = await prisma.$transaction((tx) => seed(tx, passwordHash), { timeout: 120_000, maxWait: 20_000 });
  console.log("Company data seeded:", counts);
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
