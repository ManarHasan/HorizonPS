import { ConfigService } from "@nestjs/config";
import { AiService } from "./ai.service";

describe("AiService", () => {
  const service = new AiService({
    getOrThrow(key: string) {
      if (key === "AI_BASE_URL") return "http://localhost:11434";
      if (key === "AI_MODEL") return "llama3.1";
      throw new Error(key);
    }
  } as ConfigService);

  const candidate: any = {
    availability: "Two weeks",
    expectedSalary: null,
    job: {
      title: "Frontend Developer",
      description: "Build React interfaces.",
      requirements: "React, TypeScript, API integration"
    }
  };

  it("builds a prompt that excludes protected traits", () => {
    const prompt = service.buildPrompt(candidate, "React CV", "Answer text");
    expect(prompt).toContain("Do not use or infer protected traits");
    expect(prompt).toContain("The output is advisory");
  });

  it("sanitizes protected trait mentions from model output", () => {
    const payload = service.sanitizePayload({
      score: 120,
      summary: "Strong candidate. Gender and nationality should not matter.",
      skills: ["React", "political background"],
      explanation: "Do not evaluate age.",
      interviewQuestions: ["Tell us about React."],
      redFlags: ["Address is not relevant."]
    });
    expect(payload.score).toBe(100);
    expect(payload.summary).not.toMatch(/gender|nationality/i);
    expect(payload.skills.join(" ")).not.toMatch(/political/i);
    expect(payload.explanation).not.toMatch(/age/i);
    expect(payload.redFlags.join(" ")).not.toMatch(/address/i);
  });

  it("creates a non-decision fallback review when AI is unavailable", () => {
    const payload = service.fallbackReview(candidate, "React TypeScript API", "Available soon", "connection refused");
    expect(payload.score).toBeGreaterThan(0);
    expect(payload.summary).toContain("Local AI was unavailable");
    expect(payload.explanation).toContain("Fallback review only");
  });
});
