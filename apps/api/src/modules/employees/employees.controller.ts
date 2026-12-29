import { Body, Controller, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";
import { managerEmployeeScope } from "../../shared/access-control";
import { CurrentUser, RequestUser } from "../../shared/current-user";
import { paginated } from "../../shared/pagination";
import { Roles } from "../../shared/roles.decorator";
import { AuthService } from "../auth/auth.service";
import { PrismaService } from "../prisma/prisma.service";
import { CreateEmployeeDto, EmployeeQueryDto, InviteEmployeeDto, UpdateEmployeeDto } from "./dto";

@Controller("employees")
@Roles(UserRole.OWNER, UserRole.HR_ADMIN, UserRole.MANAGER)
export class EmployeesController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService
  ) {}

  @Get()
  async list(@CurrentUser() user: RequestUser, @Query() query: EmployeeQueryDto) {
    const managerScope = managerEmployeeScope(user);
    const where = {
      companyId: user.companyId!,
      ...managerScope,
      ...(query.departmentId ? { departmentId: query.departmentId } : {}),
      ...(query.branchId ? { branchId: query.branchId } : {}),
      ...(query.managerId ? { managerId: query.managerId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? { name: { contains: query.search, mode: "insensitive" as const } }
        : {})
    };
    const [data, total] = await Promise.all([
      this.prisma.employee.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        // `id` breaks ties so employees sharing a name cannot shift between pages.
        orderBy: [{ name: "asc" }, { id: "asc" }],
        include: { department: true, manager: true, branch: true, account: true }
      }),
      this.prisma.employee.count({ where })
    ]);
    return paginated(data, total, query);
  }

  @Post()
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async create(@CurrentUser() user: RequestUser, @Body() dto: CreateEmployeeDto) {
    const employee = await this.prisma.employee.create({
      data: {
        ...dto,
        companyId: user.companyId!,
        email: dto.email.toLowerCase(),
        startDate: new Date(dto.startDate)
      }
    });
    await this.audit(user, "EMPLOYEE_CREATED", "Employee", employee.id, { after: employee });
    return { data: employee };
  }

  @Get("me")
  @Roles(UserRole.EMPLOYEE, UserRole.MANAGER, UserRole.HR_ADMIN, UserRole.OWNER)
  async me(@CurrentUser() user: RequestUser) {
    if (!user.employeeId) return { data: null };
    return {
      data: await this.prisma.employee.findUnique({
        where: { id: user.employeeId },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          jobTitle: true,
          startDate: true,
          status: true,
          agreedDailyMinutes: true,
          emergencyName: true,
          emergencyPhone: true,
          leaveBalance: true,
          department: true,
          manager: { select: { id: true, name: true, email: true } },
          branch: true
        }
      })
    };
  }

  @Get(":id")
  async get(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    const employee = await this.prisma.employee.findFirstOrThrow({
      where: { id, companyId: user.companyId!, ...managerEmployeeScope(user) },
      include: { department: true, manager: true, branch: true, account: true }
    });
    return { data: employee };
  }

  @Patch(":id")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async update(@Param("id") id: string, @CurrentUser() user: RequestUser, @Body() dto: UpdateEmployeeDto) {
    const before = await this.prisma.employee.findFirstOrThrow({ where: { id, companyId: user.companyId! } });
    const employee = await this.prisma.employee.update({
      where: { id: before.id },
      data: {
        ...dto,
        email: dto.email?.toLowerCase(),
        startDate: dto.startDate ? new Date(dto.startDate) : undefined
      }
    });
    await this.audit(user, "EMPLOYEE_UPDATED", "Employee", employee.id, { before, after: employee });
    return { data: employee };
  }

  @Patch(":id/deactivate")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async deactivate(@Param("id") id: string, @CurrentUser() user: RequestUser) {
    const before = await this.prisma.employee.findFirstOrThrow({ where: { id, companyId: user.companyId! } });
    const employee = await this.prisma.employee.update({
      where: { id: before.id },
      data: { status: "INACTIVE" }
    });
    await this.audit(user, "EMPLOYEE_DEACTIVATED", "Employee", employee.id, { before, after: employee });
    return { data: employee };
  }

  @Post(":id/invite")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async invite(@Param("id") id: string, @CurrentUser() user: RequestUser, @Body() dto: InviteEmployeeDto) {
    const employee = await this.prisma.employee.findFirstOrThrow({ where: { id, companyId: user.companyId! } });
    const result = await this.auth.createInvite(user, {
      email: employee.email,
      name: employee.name,
      role: dto.role ?? UserRole.EMPLOYEE,
      employeeId: employee.id
    });
    await this.audit(user, "EMPLOYEE_INVITED", "Employee", employee.id, { invitedUserId: result.invitedUserId });
    return { data: result };
  }

  private async audit(user: RequestUser, action: string, entityType: string, entityId: string, metadata?: Record<string, unknown>) {
    await this.prisma.auditLog.create({
      data: { companyId: user.companyId, actorUserId: user.id, action, entityType, entityId, metadata: metadata as Prisma.InputJsonValue | undefined }
    });
  }
}
