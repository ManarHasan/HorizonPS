import { Controller, Get, NotFoundException, Param, Res } from "@nestjs/common";
import { Response } from "express";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { UserRole } from "@prisma/client";
import { managerCandidateScope, managerEmployeeScope } from "../../shared/access-control";
import { CurrentUser, RequestUser } from "../../shared/current-user";
import { Roles } from "../../shared/roles.decorator";
import { PrismaService } from "../prisma/prisma.service";

@Controller("files")
@Roles(UserRole.OWNER, UserRole.HR_ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE)
export class FilesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get(":id/download")
  async download(@CurrentUser() user: RequestUser, @Param("id") id: string, @Res() response: Response) {
    const file = await this.prisma.fileObject.findFirstOrThrow({ where: { id, companyId: user.companyId! } });
    if (file.ownerType === "EMPLOYEE") {
      if (user.role === UserRole.EMPLOYEE && file.ownerId !== user.employeeId) throw new NotFoundException();
      if (user.role === UserRole.MANAGER) {
        await this.prisma.employee.findFirstOrThrow({ where: { id: file.ownerId ?? "__none__", companyId: user.companyId!, ...managerEmployeeScope(user) } });
      }
    }
    if (file.ownerType === "CANDIDATE" && user.role === UserRole.MANAGER) {
      await this.prisma.candidate.findFirstOrThrow({ where: { id: file.ownerId ?? "__none__", companyId: user.companyId!, ...managerCandidateScope(user) } });
    }
    const path = resolve(file.objectKey);
    if (!existsSync(path)) throw new NotFoundException("File was not found on storage.");
    response.setHeader("Content-Type", file.contentType);
    response.download(path, file.fileName);
  }
}
