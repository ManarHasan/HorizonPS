import { Body, Controller, Get, Param, Patch, Post } from "@nestjs/common";
import { IsArray, IsBoolean, IsEnum, IsNotEmpty, IsOptional, IsString, ValidateNested } from "class-validator";
import { Type } from "class-transformer";
import { JobStatus, Prisma, UserRole } from "@prisma/client";
import { CurrentUser, RequestUser } from "../../shared/current-user";
import { Public } from "../../shared/public.decorator";
import { Roles } from "../../shared/roles.decorator";
import { PrismaService } from "../prisma/prisma.service";

class ScreeningQuestionDto {
  @IsString()
  @IsNotEmpty()
  label!: string;

  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsBoolean()
  required?: boolean;
}

class CreateJobDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsOptional()
  @IsString()
  departmentId?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsString()
  @IsNotEmpty()
  jobType!: string;

  @IsString()
  @IsNotEmpty()
  description!: string;

  @IsString()
  @IsNotEmpty()
  requirements!: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ScreeningQuestionDto)
  screeningQuestions?: ScreeningQuestionDto[];
}

class UpdateJobDto extends CreateJobDto {
  @IsOptional()
  @IsEnum(JobStatus)
  status?: JobStatus;
}

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "job";
}

@Controller("jobs")
export class JobsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN, UserRole.MANAGER)
  async list(@CurrentUser() user: RequestUser) {
    const where = user.role === UserRole.MANAGER
      ? { companyId: user.companyId!, department: { managerId: user.employeeId ?? "__none__" } }
      : { companyId: user.companyId! };
    return {
      data: await this.prisma.job.findMany({
        where,
        include: { department: true, screeningQuestions: { orderBy: { sortOrder: "asc" } }, _count: { select: { candidates: true } } },
        orderBy: { createdAt: "desc" }
      })
    };
  }

  @Public()
  @Get("public")
  async publicJobs() {
    return {
      data: await this.prisma.job.findMany({
        where: { status: JobStatus.PUBLISHED },
        select: { id: true, title: true, location: true, jobType: true, publicSlug: true, company: { select: { name: true } } },
        orderBy: { createdAt: "desc" }
      })
    };
  }

  @Public()
  @Get("public/:slug")
  async publicJob(@Param("slug") publicSlug: string) {
    const job = await this.prisma.job.findFirstOrThrow({
      where: { publicSlug, status: JobStatus.PUBLISHED },
      include: { screeningQuestions: { orderBy: { sortOrder: "asc" } }, company: true }
    });
    return { data: job };
  }

  @Get(":id")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN, UserRole.MANAGER)
  async get(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return {
      data: await this.prisma.job.findFirstOrThrow({
        where: { id, companyId: user.companyId!, ...(user.role === UserRole.MANAGER ? { department: { managerId: user.employeeId ?? "__none__" } } : {}) },
        include: { department: true, screeningQuestions: { orderBy: { sortOrder: "asc" } }, _count: { select: { candidates: true } } }
      })
    };
  }

  @Post()
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async create(@CurrentUser() user: RequestUser, @Body() dto: CreateJobDto) {
    const job = await this.prisma.job.create({
      data: {
        title: dto.title,
        departmentId: dto.departmentId || undefined,
        location: dto.location,
        jobType: dto.jobType,
        description: dto.description,
        requirements: dto.requirements,
        companyId: user.companyId!,
        publicSlug: `${slugify(dto.title)}-${Date.now().toString(36)}`,
        screeningQuestions: this.questionWrites(dto.screeningQuestions)
      },
      include: { screeningQuestions: true }
    });
    await this.audit(user, "JOB_CREATED", "Job", job.id, { after: job });
    return { data: job };
  }

  @Patch(":id")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async update(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: UpdateJobDto) {
    const before = await this.prisma.job.findFirstOrThrow({ where: { id, companyId: user.companyId! }, include: { screeningQuestions: true } });
    const job = await this.prisma.$transaction(async (tx) => {
      if (dto.screeningQuestions) {
        await tx.screeningQuestion.deleteMany({ where: { jobId: before.id } });
      }
      return tx.job.update({
        where: { id: before.id },
        data: {
          title: dto.title,
          departmentId: dto.departmentId || null,
          location: dto.location,
          jobType: dto.jobType,
          description: dto.description,
          requirements: dto.requirements,
          status: dto.status,
          ...(dto.screeningQuestions ? { screeningQuestions: this.questionWrites(dto.screeningQuestions) } : {})
        },
        include: { screeningQuestions: { orderBy: { sortOrder: "asc" } } }
      });
    });
    await this.audit(user, "JOB_UPDATED", "Job", job.id, { before, after: job });
    return { data: job };
  }

  @Patch(":id/publish")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async publish(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return { data: await this.setStatus(user, id, JobStatus.PUBLISHED, "JOB_PUBLISHED") };
  }

  @Patch(":id/close")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async close(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return { data: await this.setStatus(user, id, JobStatus.CLOSED, "JOB_CLOSED") };
  }

  @Post(":id/duplicate")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async duplicate(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    const source = await this.prisma.job.findFirstOrThrow({
      where: { id, companyId: user.companyId! },
      include: { screeningQuestions: { orderBy: { sortOrder: "asc" } } }
    });
    const job = await this.prisma.job.create({
      data: {
        companyId: user.companyId!,
        departmentId: source.departmentId,
        title: `${source.title} Copy`,
        location: source.location,
        jobType: source.jobType,
        description: source.description,
        requirements: source.requirements,
        status: JobStatus.DRAFT,
        publicSlug: `${slugify(source.title)}-copy-${Date.now().toString(36)}`,
        screeningQuestions: this.questionWrites(source.screeningQuestions.map((question) => ({
          label: question.label,
          type: question.type,
          required: question.required
        })))
      },
      include: { screeningQuestions: true }
    });
    await this.audit(user, "JOB_DUPLICATED", "Job", job.id, { sourceJobId: source.id, after: job });
    return { data: job };
  }

  private questionWrites(questions?: ScreeningQuestionDto[]) {
    return questions?.length
      ? {
          create: questions.map((question, index) => ({
            label: question.label,
            type: question.type ?? "TEXT",
            required: question.required ?? false,
            sortOrder: index
          }))
        }
      : undefined;
  }

  private async setStatus(user: RequestUser, id: string, status: JobStatus, action: string) {
    const existing = await this.prisma.job.findFirstOrThrow({ where: { id, companyId: user.companyId! } });
    const job = await this.prisma.job.update({ where: { id: existing.id }, data: { status } });
    await this.audit(user, action, "Job", id, { before: existing, after: job });
    return job;
  }

  private async audit(user: RequestUser, action: string, entityType: string, entityId: string, metadata?: Record<string, unknown>) {
    await this.prisma.auditLog.create({
      data: { companyId: user.companyId, actorUserId: user.id, action, entityType, entityId, metadata: metadata as Prisma.InputJsonValue | undefined }
    });
  }
}
