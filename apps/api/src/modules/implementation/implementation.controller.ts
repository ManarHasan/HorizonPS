import { Body, Controller, Get, Param, Patch, Post, Res, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { Response } from "express";
import ExcelJS from "exceljs";
import { ImportType, Prisma, UserRole } from "@prisma/client";
import { CurrentUser, RequestUser } from "../../shared/current-user";
import { Roles } from "../../shared/roles.decorator";
import { PrismaService } from "../prisma/prisma.service";
import { ImplementationStepParamDto, ImportPreviewDto, ImportTypeParamDto, UpdateImplementationStepDto } from "./dto";
import { ImplementationService } from "./implementation.service";

@Controller("implementation")
export class ImplementationController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly implementation: ImplementationService
  ) {}

  @Get("steps")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async steps(@CurrentUser() user: RequestUser) {
    return { data: await this.implementation.steps(user.companyId!) };
  }

  @Post("steps/recompute")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async recompute(@CurrentUser() user: RequestUser) {
    const steps = await this.implementation.recompute(user.companyId!);
    await this.audit(user, "IMPLEMENTATION_STEPS_RECOMPUTED", "Company", user.companyId!);
    return { data: steps };
  }

  @Patch("steps/:stepKey")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async updateStep(@CurrentUser() user: RequestUser, @Param() params: ImplementationStepParamDto, @Body() dto: UpdateImplementationStepDto) {
    return { data: await this.implementation.updateStep(user, params.stepKey, dto.manualStatus, dto.notes) };
  }

  @Get("imports")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async imports(@CurrentUser() user: RequestUser) {
    return {
      data: await this.prisma.importBatch.findMany({
        where: { companyId: user.companyId! },
        orderBy: { updatedAt: "desc" },
        take: 100
      })
    };
  }

  @Get("imports/:type/template.csv")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async templateCsv(@Param() params: ImportTypeParamDto, @Res() response: Response) {
    const columns = this.implementation.template(params.type);
    response.setHeader("Content-Type", "text/csv; charset=utf-8");
    response.setHeader("Content-Disposition", `attachment; filename="${params.type.toLowerCase()}-template.csv"`);
    response.end(`${columns.join(",")}\n`);
  }

  @Get("imports/:type/template.xlsx")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async templateXlsx(@Param() params: ImportTypeParamDto, @Res() response: Response) {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(params.type.slice(0, 31));
    sheet.columns = this.implementation.template(params.type).map((column) => ({ header: column, key: column, width: Math.max(14, column.length + 4) }));
    response.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    response.setHeader("Content-Disposition", `attachment; filename="${params.type.toLowerCase()}-template.xlsx"`);
    await workbook.xlsx.write(response);
    response.end();
  }

  @Post("imports/:type/preview")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  @UseInterceptors(FileInterceptor("file"))
  async preview(
    @CurrentUser() user: RequestUser,
    @Param() params: ImportTypeParamDto,
    @Body() dto: ImportPreviewDto,
    @UploadedFile() file?: Express.Multer.File
  ) {
    return { data: await this.implementation.preview(user, params.type, file, dto.language) };
  }

  @Post("imports/:id/commit")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async commit(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return { data: await this.implementation.commit(user, id) };
  }

  @Patch("imports/:id/cancel")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async cancel(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return { data: await this.implementation.cancel(user, id) };
  }

  @Get("platform/companies")
  @Roles(UserRole.PLATFORM_ADMIN)
  async platformCompanies() {
    return { data: await this.implementation.platformCompanies() };
  }

  private async audit(user: RequestUser, action: string, entityType: string, entityId: string, metadata?: Record<string, unknown>) {
    await this.prisma.auditLog.create({ data: { companyId: user.companyId, actorUserId: user.id, action, entityType, entityId, metadata: metadata as Prisma.InputJsonValue | undefined } });
  }
}
