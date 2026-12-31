import { BadRequestException, Body, Controller, Get, Optional, Param, Patch, Post, Query, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { InjectQueue } from "@nestjs/bullmq";
import { Throttle } from "@nestjs/throttler";
import { Queue } from "bullmq";
import { mkdirSync } from "node:fs";
import { unlink } from "node:fs/promises";
import { extname } from "node:path";
import { diskStorage } from "multer";
import { IsEmail, IsEnum, IsOptional, IsString } from "class-validator";
import { CandidateStage, FileOwnerType, JobStatus, Prisma, UserRole } from "@prisma/client";
import { managerCandidateScope } from "../../shared/access-control";
import { CurrentUser, RequestUser } from "../../shared/current-user";
import { Public } from "../../shared/public.decorator";
import { Roles } from "../../shared/roles.decorator";
import { NotificationsService } from "../notifications/notifications.service";
import { PrismaService } from "../prisma/prisma.service";

class ApplyDto {
  @IsString()
  name!: string;

  @IsEmail()
  email!: string;

  @IsString()
  phone!: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  availability?: string;

  @IsOptional()
  @IsString()
  linkedinUrl?: string;

  @IsOptional()
  @IsString()
  githubUrl?: string;

  @IsOptional()
  @IsString()
  portfolioUrl?: string;

  @IsOptional()
  @IsString()
  expectedSalary?: string;

  @IsOptional()
  @IsString()
  answers?: string;
}

class CandidateQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  jobId?: string;

  @IsOptional()
  @IsEnum(CandidateStage)
  stage?: CandidateStage;
}

class MoveCandidateDto {
  @IsEnum(CandidateStage)
  stage!: CandidateStage;
}

class CandidateNoteDto {
  @IsString()
  note!: string;
}

class RejectCandidateDto {
  @IsString()
  reason!: string;
}

const cvStorage = diskStorage({
  destination: (_request, _file, callback) => {
    const destination = "uploads/cvs";
    mkdirSync(destination, { recursive: true });
    callback(null, destination);
  },
  filename: (_request, file, callback) => {
    callback(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${extname(file.originalname)}`);
  }
});

const allowedCvTypes = new Map([
  [".pdf", new Set(["application/pdf"])],
  [".docx", new Set(["application/vnd.openxmlformats-officedocument.wordprocessingml.document"])],
  [".txt", new Set(["text/plain"])]
]);

export function isAllowedCvFile(file: Pick<Express.Multer.File, "originalname" | "mimetype">) {
  const extension = extname(file.originalname).toLowerCase();
  const allowedMimeTypes = allowedCvTypes.get(extension);
  return !!allowedMimeTypes?.has(file.mimetype);
}

export function cvFileFilter(_request: unknown, file: Express.Multer.File, callback: (error: Error | null, acceptFile: boolean) => void) {
  if (!isAllowedCvFile(file)) {
    callback(new BadRequestException("CV must be a PDF, DOCX, or TXT file."), false);
    return;
  }
  callback(null, true);
}

async function cleanupUploadedFile(file?: Pick<Express.Multer.File, "path">) {
  if (!file?.path) return;
  try {
    await unlink(file.path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

@Controller("candidates")
export class CandidatesController {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() @InjectQueue("ai-candidate-review") private readonly aiQueue: Queue | undefined,
    private readonly notifications: NotificationsService
  ) {}

  @Get()
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN, UserRole.MANAGER)
  async list(@CurrentUser() user: RequestUser, @Query() query: CandidateQueryDto) {
    return {
      data: await this.prisma.candidate.findMany({
        where: {
          companyId: user.companyId!,
          ...managerCandidateScope(user),
          ...(query.stage ? { stage: query.stage } : {}),
          ...(query.jobId ? { jobId: query.jobId } : {}),
          ...(query.search ? { OR: [
            { name: { contains: query.search, mode: "insensitive" } },
            { email: { contains: query.search, mode: "insensitive" } }
          ] } : {})
        },
        include: { job: true, aiReviews: { orderBy: { createdAt: "desc" }, take: 1 }, _count: { select: { notes: true } } },
        orderBy: { createdAt: "desc" }
      })
    };
  }

  @Get(":id")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN, UserRole.MANAGER)
  async get(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    const candidate = await this.prisma.candidate.findFirstOrThrow({
      where: { id, companyId: user.companyId!, ...managerCandidateScope(user) },
      include: {
        job: { include: { screeningQuestions: { orderBy: { sortOrder: "asc" } } } },
        answers: { include: { question: true } },
        notes: { include: { author: true }, orderBy: { createdAt: "desc" } },
        aiReviews: { orderBy: { createdAt: "desc" } },
        stageHistory: { orderBy: { createdAt: "desc" } }
      }
    });
    const cvFile = candidate.cvFileId
      ? await this.prisma.fileObject.findFirst({
          where: { id: candidate.cvFileId, companyId: user.companyId! },
          select: { id: true, fileName: true, contentType: true, sizeBytes: true }
        })
      : null;
    return { data: { ...candidate, cvFile } };
  }

  @Public()
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @Post("public/:jobSlug/apply")
  @UseInterceptors(FileInterceptor("cv", { storage: cvStorage, fileFilter: cvFileFilter, limits: { fileSize: 5 * 1024 * 1024 } }))
  async apply(@Param("jobSlug") publicSlug: string, @Body() dto: ApplyDto, @UploadedFile() file?: Express.Multer.File) {
    let fileAttachedToCandidate = false;
    try {
      const job = await this.prisma.job.findFirstOrThrow({
        where: { publicSlug, status: JobStatus.PUBLISHED },
        include: { screeningQuestions: true, department: { include: { manager: { include: { account: true } } } } }
      });
      const email = dto.email.toLowerCase();
      const duplicate = await this.prisma.candidate.findUnique({ where: { jobId_email: { jobId: job.id, email } } });
      if (duplicate) throw new BadRequestException("You have already applied to this job with this email.");
      const answerMap = this.parseAnswers(dto.answers);
      const missingRequired = job.screeningQuestions.find((question) => question.required && !String(answerMap[question.id] ?? "").trim());
      if (missingRequired) throw new BadRequestException(`Screening question is required: ${missingRequired.label}`);
      const candidate = await this.prisma.$transaction(async (tx) => {
        let fileObjectId: string | undefined;
        if (file) {
          const fileObject = await tx.fileObject.create({
            data: {
              companyId: job.companyId,
              ownerType: FileOwnerType.CANDIDATE,
              bucket: "local-private",
              objectKey: file.path,
              fileName: file.originalname,
              contentType: file.mimetype,
              sizeBytes: file.size
            }
          });
          fileObjectId = fileObject.id;
        }
        const created = await tx.candidate.create({
          data: {
            name: dto.name,
            email,
            phone: dto.phone,
            city: dto.city,
            availability: dto.availability,
            linkedinUrl: dto.linkedinUrl,
            githubUrl: dto.githubUrl,
            portfolioUrl: dto.portfolioUrl,
            expectedSalary: dto.expectedSalary ? new Prisma.Decimal(dto.expectedSalary) : undefined,
            cvFileId: fileObjectId,
            companyId: job.companyId,
            jobId: job.id,
            answers: {
              create: job.screeningQuestions
                .filter((question) => answerMap[question.id] != null)
                .map((question) => ({
                  questionId: question.id,
                  answer: String(answerMap[question.id] ?? "")
                }))
            }
          }
        });
        if (fileObjectId) {
          await tx.fileObject.update({ where: { id: fileObjectId }, data: { ownerId: created.id } });
          fileAttachedToCandidate = true;
        }
        return created;
      });
      const notificationCandidate = await this.prisma.candidate.findUniqueOrThrow({
        where: { id: candidate.id },
        include: { job: { include: { department: { include: { manager: { include: { account: true } } } } } } }
      });
      await this.notifications.notifyCandidateApplied(notificationCandidate);
      await this.aiQueue?.add("review-candidate", { candidateId: candidate.id });
      return { data: candidate };
    } catch (error) {
      if (!fileAttachedToCandidate) await cleanupUploadedFile(file);
      throw error;
    }
  }

  @Patch(":id/move")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN, UserRole.MANAGER)
  async move(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: MoveCandidateDto) {
    const existing = await this.prisma.candidate.findFirstOrThrow({ where: { id, companyId: user.companyId!, ...managerCandidateScope(user) } });
    const candidate = await this.prisma.candidate.update({ where: { id }, data: { stage: dto.stage, rejectionReason: dto.stage === CandidateStage.REJECTED ? existing.rejectionReason : null } });
    await this.prisma.candidateStageHistory.create({
      data: { candidateId: id, fromStage: existing.stage, toStage: dto.stage, changedById: user.id }
    });
    await this.notifications.notifyCandidateUpdated(candidate, user.id);
    return { data: candidate };
  }

  @Post(":id/notes")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN, UserRole.MANAGER)
  async addNote(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: CandidateNoteDto) {
    const candidate = await this.prisma.candidate.findFirstOrThrow({ where: { id, companyId: user.companyId!, ...managerCandidateScope(user) } });
    const note = await this.prisma.candidateNote.create({
      data: { candidateId: candidate.id, authorId: user.id, note: dto.note }
    });
    return { data: note };
  }

  @Patch(":id/reject")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN, UserRole.MANAGER)
  async reject(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: RejectCandidateDto) {
    const existing = await this.prisma.candidate.findFirstOrThrow({ where: { id, companyId: user.companyId!, ...managerCandidateScope(user) } });
    const candidate = await this.prisma.candidate.update({ where: { id }, data: { stage: CandidateStage.REJECTED, rejectionReason: dto.reason } });
    await this.prisma.candidateStageHistory.create({
      data: { candidateId: id, fromStage: existing.stage, toStage: CandidateStage.REJECTED, changedById: user.id }
    });
    await this.notifications.notifyCandidateUpdated(candidate, user.id);
    return { data: candidate };
  }

  @Patch(":id/hire")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async hire(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    const candidate = await this.prisma.candidate.findFirstOrThrow({
      where: { id, companyId: user.companyId! },
      include: { job: true }
    });
    if (candidate.hiredEmployeeId || candidate.stage === CandidateStage.HIRED) {
      throw new BadRequestException("Candidate has already been hired.");
    }
    const employee = await this.prisma.employee.upsert({
      where: { companyId_email: { companyId: user.companyId!, email: candidate.email } },
      update: {
        name: candidate.name,
        phone: candidate.phone,
        jobTitle: candidate.job.title,
        departmentId: candidate.job.departmentId
      },
      create: {
        companyId: user.companyId!,
        name: candidate.name,
        email: candidate.email,
        phone: candidate.phone,
        jobTitle: candidate.job.title,
        departmentId: candidate.job.departmentId,
        startDate: new Date()
      }
    });
    const updated = await this.prisma.candidate.update({ where: { id }, data: { stage: CandidateStage.HIRED, hiredEmployeeId: employee.id } });
    await this.prisma.candidateStageHistory.create({ data: { candidateId: id, fromStage: candidate.stage, toStage: CandidateStage.HIRED, changedById: user.id } });
    await this.prisma.auditLog.create({
      data: { companyId: user.companyId, actorUserId: user.id, action: "CANDIDATE_HIRED", entityType: "Candidate", entityId: id }
    });
    await this.notifications.notifyCandidateUpdated(updated, user.id);
    return { data: { candidateId: id, employee } };
  }

  private parseAnswers(raw?: string) {
    if (!raw) return {};
    try {
      const parsed = JSON.parse(raw);
      return typeof parsed === "object" && parsed ? parsed as Record<string, string> : {};
    } catch {
      throw new BadRequestException("Screening answers must be valid JSON.");
    }
  }
}
