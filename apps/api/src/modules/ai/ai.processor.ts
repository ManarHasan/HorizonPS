import { Processor, WorkerHost } from "@nestjs/bullmq";
import { ConfigService } from "@nestjs/config";
import { Job } from "bullmq";
import { CandidateStage } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AiService } from "./ai.service";

@Processor("ai-candidate-review")
export class AiProcessor extends WorkerHost {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly ai: AiService
  ) {
    super();
  }

  async process(job: Job<{ candidateId: string }>) {
    const candidate = await this.prisma.candidate.findUnique({
      where: { id: job.data.candidateId },
      include: {
        job: true,
        answers: { include: { question: true } }
      }
    });
    if (!candidate) return;

    const model = this.config.getOrThrow<string>("AI_MODEL");
    const review = await this.prisma.aiCandidateReview.create({
      data: {
        candidateId: candidate.id,
        model,
        status: "PROCESSING"
      }
    });

    try {
      const file = candidate.cvFileId
        ? await this.prisma.fileObject.findFirst({ where: { id: candidate.cvFileId, companyId: candidate.companyId } })
        : null;
      const extractedText = candidate.cvText || await this.ai.extractText(file);
      const answersText = candidate.answers.map((answer) => `${answer.question.label}: ${answer.answer}`).join("\n");
      let payload;
      let status = "COMPLETED";
      let errorMessage: string | undefined;
      try {
        payload = await this.ai.reviewCandidate(candidate, extractedText, answersText);
      } catch (error) {
        errorMessage = error instanceof Error ? error.message : "AI review failed.";
        payload = this.ai.fallbackReview(candidate, extractedText, answersText, errorMessage);
        status = "COMPLETED_WITH_FALLBACK";
      }

      await this.prisma.aiCandidateReview.update({
        where: { id: review.id },
        data: {
          status,
          score: payload.score,
          summary: payload.summary,
          skills: payload.skills,
          explanation: payload.explanation,
          interviewQuestions: payload.interviewQuestions,
          redFlags: payload.redFlags,
          errorMessage
        }
      });
      await this.prisma.candidate.update({
        where: { id: candidate.id },
        data: {
          cvText: extractedText || candidate.cvText,
          ...(candidate.stage === CandidateStage.APPLIED ? { stage: CandidateStage.AI_REVIEWED } : {})
        }
      });
    } catch (error) {
      await this.prisma.aiCandidateReview.update({
        where: { id: review.id },
        data: {
          status: "FAILED",
          errorMessage: error instanceof Error ? error.message : "AI review failed."
        }
      });
      throw error;
    }
  }
}
