import { Body, Controller, Get, Param, Patch, Post } from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";
import { CurrentUser, RequestUser } from "../../shared/current-user";
import { Roles } from "../../shared/roles.decorator";
import { PrismaService } from "../prisma/prisma.service";
import { CreateBranchDto, CreateDepartmentDto, UpdateBranchDto, UpdateCompanyDto, UpdateDepartmentDto } from "./dto";

@Controller("company")
export class CompaniesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async get(@CurrentUser() user: RequestUser) {
    if (!user.companyId) return { data: null };
    const company = await this.prisma.company.findUnique({ where: { id: user.companyId } });
    return { data: company };
  }

  @Patch()
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async update(@CurrentUser() user: RequestUser, @Body() dto: UpdateCompanyDto) {
    const before = await this.prisma.company.findUniqueOrThrow({ where: { id: user.companyId! } });
    const company = await this.prisma.company.update({
      where: { id: user.companyId! },
      data: dto
    });
    await this.audit(user, "COMPANY_SETTINGS_UPDATED", "Company", company.id, { before, after: company });
    return { data: company };
  }

  @Get("departments")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN, UserRole.MANAGER)
  async departments(@CurrentUser() user: RequestUser) {
    return {
      data: await this.prisma.department.findMany({
        where: { companyId: user.companyId! },
        include: { manager: true },
        orderBy: { name: "asc" }
      })
    };
  }

  @Post("departments")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async createDepartment(@CurrentUser() user: RequestUser, @Body() dto: CreateDepartmentDto) {
    const department = await this.prisma.department.create({
      data: { companyId: user.companyId!, name: dto.name, managerId: dto.managerId }
    });
    await this.audit(user, "DEPARTMENT_CREATED", "Department", department.id, { after: department });
    return { data: department };
  }

  @Patch("departments/:id")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async updateDepartment(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: UpdateDepartmentDto) {
    const before = await this.prisma.department.findFirstOrThrow({ where: { id, companyId: user.companyId! } });
    const department = await this.prisma.department.update({
      where: { id: before.id },
      data: { name: dto.name, managerId: dto.managerId }
    });
    await this.audit(user, "DEPARTMENT_UPDATED", "Department", department.id, { before, after: department });
    return { data: department };
  }

  @Patch("departments/:id/archive")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async archiveDepartment(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    const before = await this.prisma.department.findFirstOrThrow({ where: { id, companyId: user.companyId! } });
    const department = await this.prisma.department.update({
      where: { id: before.id },
      data: { status: "INACTIVE" }
    });
    await this.audit(user, "DEPARTMENT_ARCHIVED", "Department", department.id, { before, after: department });
    return { data: department };
  }

  @Get("branches")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN, UserRole.MANAGER)
  async branches(@CurrentUser() user: RequestUser) {
    return {
      data: await this.prisma.branch.findMany({
        where: { companyId: user.companyId! },
        orderBy: { name: "asc" }
      })
    };
  }

  @Post("branches")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async createBranch(@CurrentUser() user: RequestUser, @Body() dto: CreateBranchDto) {
    const branch = await this.prisma.branch.create({
      data: {
        companyId: user.companyId!,
        name: dto.name,
        city: dto.city,
        address: dto.address,
        isPhysicalOffice: dto.isPhysicalOffice,
        latitude: dto.latitude,
        longitude: dto.longitude,
        allowedRadiusMeters: dto.allowedRadiusMeters,
        allowedIpCidrs: dto.allowedIpCidrs,
        wifiHints: dto.wifiHints,
        attendanceValidationEnabled: dto.attendanceValidationEnabled
      }
    });
    await this.audit(user, "BRANCH_CREATED", "Branch", branch.id, { after: branch });
    return { data: branch };
  }

  @Patch("branches/:id")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async updateBranch(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: UpdateBranchDto) {
    const before = await this.prisma.branch.findFirstOrThrow({ where: { id, companyId: user.companyId! } });
    const branch = await this.prisma.branch.update({
      where: { id: before.id },
      data: dto
    });
    await this.audit(user, "BRANCH_UPDATED", "Branch", branch.id, { before, after: branch });
    return { data: branch };
  }

  @Patch("branches/:id/archive")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async archiveBranch(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    const before = await this.prisma.branch.findFirstOrThrow({ where: { id, companyId: user.companyId! } });
    const branch = await this.prisma.branch.update({
      where: { id: before.id },
      data: { status: "INACTIVE" }
    });
    await this.audit(user, "BRANCH_ARCHIVED", "Branch", branch.id, { before, after: branch });
    return { data: branch };
  }

  private async audit(user: RequestUser, action: string, entityType: string, entityId: string, metadata?: Record<string, unknown>) {
    await this.prisma.auditLog.create({
      data: { companyId: user.companyId, actorUserId: user.id, action, entityType, entityId, metadata: metadata as Prisma.InputJsonValue | undefined }
    });
  }
}
