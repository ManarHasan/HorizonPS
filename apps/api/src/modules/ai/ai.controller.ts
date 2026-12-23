import { Body, Controller, Get, Param, Patch, Post } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { UserRole } from "@prisma/client";
import { IsBoolean, IsOptional, IsString } from "class-validator";
import { CurrentUser, RequestUser } from "../../shared/current-user";
import { Roles } from "../../shared/roles.decorator";
import { PrismaService } from "../prisma/prisma.service";

class UpdateAiReviewDto {
  @IsOptional()
  @IsBoolean()
  hiddenByHr?: boolean;

  @IsOptional()
  @IsString()
  summary?: string;
}

@Controller("ai")
@Roles(UserRole.OWNER, UserRole.HR_ADMIN, UserRole.MANAGER)
export class AiController {
  constructor(
    @InjectQueue("ai-candidate-review") private readonly queue: Queue,
    private readonly prisma: PrismaService
  ) {}

  @Get("health")
  async health() {
    const counts = await this.queue.getJobCounts("waiting", "active", "completed", "failed", "delayed");
    return { data: { queue: counts } };
  }

  @Post("candidates/:id/review")
  async review(@CurrentUser() user: RequestUser, @Param("id") candidateId: string) {
    await this.prisma.candidate.findFirstOrThrow({
      where: {
        id: candidateId,
        companyId: user.companyId!,
        ...(user.role === UserRole.MANAGER ? { job: { department: { managerId: user.employeeId ?? "__none__" } } } : {})
      }
    });
    const job = await this.queue.add("review-candidate", { candidateId });
    return { data: { queued: true, jobId: job.id } };
  }

  @Patch("reviews/:id")
  @Roles(UserRole.OWNER, UserRole.HR_ADMIN)
  async updateReview(@CurrentUser() user: RequestUser, @Param("id") id: string, @Body() dto: UpdateAiReviewDto) {
    const existing = await this.prisma.aiCandidateReview.findFirstOrThrow({
      where: { id, candidate: { companyId: user.companyId! } }
    });
    const review = await this.prisma.aiCandidateReview.update({
      where: { id: existing.id },
      data: { hiddenByHr: dto.hiddenByHr, summary: dto.summary }
    });
    await this.prisma.auditLog.create({
      data: {
        companyId: user.companyId,
        actorUserId: user.id,
        action: "AI_REVIEW_UPDATED",
        entityType: "AiCandidateReview",
        entityId: review.id,
        metadata: { before: existing, after: review }
      }
    });
    return { data: review };
  }
}
