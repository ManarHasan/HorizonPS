import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";
import { Candidate, Job } from "@prisma/client";

export const protectedTraitTopics = [
  "gender",
  "religion",
  "family name",
  "politics",
  "political",
  "marital",
  "pregnancy",
  "disability",
  "age",
  "address",
  "nationality"
];

export type CandidateAiPayload = {
  score: number;
  summary: string;
  skills: string[];
  explanation: string;
  interviewQuestions: string[];
  redFlags: string[];
};

const candidateAiSchema = {
  type: "object",
  additionalProperties: false,
  required: ["score", "summary", "skills", "explanation", "interviewQuestions", "redFlags"],
  properties: {
    score: { type: "number", minimum: 0, maximum: 100 },
    summary: { type: "string" },
    skills: {
      type: "array",
      maxItems: 20,
      items: { type: "string" }
    },
    explanation: { type: "string" },
    interviewQuestions: {
      type: "array",
      maxItems: 12,
      items: { type: "string" }
    },
    redFlags: {
      type: "array",
      maxItems: 10,
      items: { type: "string" }
    }
  }
};

@Injectable()
export class AiService {
  constructor(private readonly config: ConfigService) {}

  async extractText(file?: { objectKey: string; fileName: string; contentType: string } | null) {
    if (!file) return "";
    const extension = extname(file.fileName || file.objectKey).toLowerCase();
    if (extension === ".pdf" || file.contentType === "application/pdf") {
      const buffer = await readFile(file.objectKey);
      const parser = new PDFParse({ data: buffer });
      const result = await parser.getText();
      return this.cleanText(result.text);
    }
    if (extension === ".docx" || file.contentType.includes("wordprocessingml")) {
      const result = await mammoth.extractRawText({ path: file.objectKey });
      return this.cleanText(result.value);
    }
    if (extension === ".txt" || file.contentType.startsWith("text/")) {
      return this.cleanText(await readFile(file.objectKey, "utf8"));
    }
    return "";
  }

  async reviewCandidate(candidate: Candidate & { job: Job }, cvText: string, answersText: string) {
    const model = this.config.getOrThrow<string>("AI_MODEL");
    const prompt = this.buildPrompt(candidate, cvText, answersText);
    const result = await this.callOllama(model, prompt);
    return this.sanitizePayload(result);
  }

  buildPrompt(candidate: Candidate & { job: Job }, cvText: string, answersText: string) {
    return [
      "You are an HR screening assistant. Return JSON only.",
      "The output is advisory. Do not reject, hire, or make final decisions.",
      "Do not use or infer protected traits: gender, religion, family name, politics, marital status, pregnancy, disability, non-relevant age, non-relevant address, or nationality.",
      "Score 0-100 using skills, experience, relevant projects, education/certifications, language/communication, salary fit, and availability.",
      `Job title: ${candidate.job.title}`,
      `Job description: ${candidate.job.description}`,
      `Requirements: ${candidate.job.requirements}`,
      `Candidate availability: ${candidate.availability ?? "Unknown"}`,
      `Expected salary: ${candidate.expectedSalary ?? "Unknown"}`,
      `Screening answers: ${answersText || "None"}`,
      `CV text: ${cvText || "No CV text available"}`,
      "JSON schema: {\"score\":number,\"summary\":string,\"skills\":string[],\"explanation\":string,\"interviewQuestions\":string[],\"redFlags\":string[]}"
    ].join("\n\n");
  }

  sanitizePayload(input: Partial<CandidateAiPayload>) {
    const score = Number.isFinite(input.score) ? Math.max(0, Math.min(100, Math.round(input.score!))) : 0;
    return {
      score,
      summary: this.stripProtectedTraits(input.summary || "No summary generated."),
      skills: (input.skills || []).slice(0, 20).map((item) => this.stripProtectedTraits(String(item))).filter(Boolean),
      explanation: this.stripProtectedTraits(input.explanation || "No explanation generated."),
      interviewQuestions: (input.interviewQuestions || []).slice(0, 12).map((item) => this.stripProtectedTraits(String(item))).filter(Boolean),
      redFlags: (input.redFlags || []).slice(0, 10).map((item) => this.stripProtectedTraits(String(item))).filter(Boolean)
    };
  }

  fallbackReview(candidate: Candidate & { job: Job }, cvText: string, answersText: string, reason: string): CandidateAiPayload {
    const text = `${cvText}\n${answersText}`.toLowerCase();
    const requirements = candidate.job.requirements.split(/[,.\n]/).map((item) => item.trim()).filter(Boolean);
    const matched = requirements.filter((requirement) => text.includes(requirement.toLowerCase()));
    const score = Math.min(75, 35 + matched.length * 8 + (cvText ? 16 : 0) + (answersText ? 8 : 0));
    return this.sanitizePayload({
      score,
      summary: `Local AI was unavailable, so this draft review used keyword matching for ${candidate.job.title}.`,
      skills: matched.slice(0, 10),
      explanation: `Fallback review only. Configure Ollama to replace this with a model-generated assessment. Reason: ${reason}`,
      interviewQuestions: [
        `Walk through your most relevant experience for ${candidate.job.title}.`,
        "Which project best matches this role's requirements?",
        "What would you want to learn in the first month if hired?"
      ],
      redFlags: cvText ? [] : ["No CV text was available for review."]
    });
  }

  stripProtectedTraits(value: string) {
    let output = value;
    for (const topic of protectedTraitTopics) {
      output = output.replace(new RegExp(topic, "gi"), "[excluded trait]");
    }
    return output.trim();
  }

  protectedTraitHits(value: string) {
    const lower = value.toLowerCase();
    return protectedTraitTopics.filter((topic) => lower.includes(topic));
  }

  private async callOllama(model: string, prompt: string) {
    const baseUrl = this.config.getOrThrow<string>("AI_BASE_URL").replace(/\/$/, "");
    const response = await fetch(`${baseUrl}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        prompt,
        stream: false,
        think: false,
        format: candidateAiSchema,
        options: { temperature: 0.1, num_predict: 900 }
      })
    });
    if (!response.ok) {
      const detail = await response.text();
      const modelHint = response.status === 404 ? ` Check AI_MODEL=${model} is installed in Ollama.` : "";
      throw new Error(`AI endpoint returned ${response.status}.${modelHint}${detail ? ` ${detail}` : ""}`);
    }
    const body = await response.json() as { response?: string };
    if (!body.response) {
      throw new Error("AI endpoint returned an empty response.");
    }
    return JSON.parse(body.response) as Partial<CandidateAiPayload>;
  }

  private cleanText(value: string) {
    return value.replace(/\s+/g, " ").trim().slice(0, 25_000);
  }
}
