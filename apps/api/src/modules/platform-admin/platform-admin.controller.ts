import { Controller, Get, Patch, Param } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { Roles } from "../../shared/roles.decorator";
import { PrismaService } from "../prisma/prisma.service";

@Controller("platform-admin")
@Roles(UserRole.PLATFORM_ADMIN)
export class PlatformAdminController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("overview")
  async overview() {
    const [companies, users, candidates, jobs] = await Promise.all([
      this.prisma.company.count(),
      this.prisma.user.count(),
      this.prisma.candidate.count(),
      this.prisma.job.count()
    ]);
    return { data: { companies, users, candidates, jobs, aiStatus: "configured" } };
  }

  @Get("companies")
  async companies() {
    const companies = await this.prisma.company.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, status: true, timezone: true, language: true, createdAt: true }
    });
    return { data: companies };
  }

  @Patch("companies/:id/activate")
  async activate(@Param("id") id: string) {
    const company = await this.prisma.company.update({
      where: { id },
      data: { status: "ACTIVE" }
    });
    return { data: company };
  }
}
