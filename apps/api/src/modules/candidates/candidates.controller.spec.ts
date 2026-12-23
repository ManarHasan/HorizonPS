import { BadRequestException } from "@nestjs/common";
import { existsSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CandidatesController, isAllowedCvFile } from "./candidates.controller";

function dto(overrides: Record<string, unknown> = {}) {
  return {
    name: "Candidate",
    email: "candidate@example.com",
    phone: "+970599000000",
    answers: "{}",
    ...overrides
  };
}

function uploadedFile(path: string): Express.Multer.File {
  return {
    path,
    originalname: "cv.pdf",
    mimetype: "application/pdf",
    size: 12
  } as Express.Multer.File;
}

describe("CandidatesController public apply uploads", () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), "horizonps-cv-"));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  function createController(overrides: {
    job?: Record<string, unknown>;
    duplicate?: unknown;
    transactionError?: Error;
    queueError?: Error;
  } = {}) {
    const job = {
      id: "job-1",
      companyId: "company-1",
      screeningQuestions: [],
      department: null,
      ...overrides.job
    };
    const tx = {
      fileObject: {
        create: jest.fn().mockResolvedValue({ id: "file-1" }),
        update: jest.fn().mockResolvedValue({})
      },
      candidate: {
        create: jest.fn().mockImplementation(async () => {
          if (overrides.transactionError) throw overrides.transactionError;
          return { id: "candidate-1" };
        })
      }
    };
    const prisma = {
      job: { findFirstOrThrow: jest.fn().mockResolvedValue(job) },
      candidate: {
        findUnique: jest.fn().mockResolvedValue(overrides.duplicate ?? null),
        findUniqueOrThrow: jest.fn().mockResolvedValue({ id: "candidate-1", job })
      },
      $transaction: jest.fn((callback) => callback(tx))
    };
    const queue = {
      add: jest.fn().mockImplementation(async () => {
        if (overrides.queueError) throw overrides.queueError;
        return {};
      })
    };
    const notifications = { notifyCandidateApplied: jest.fn().mockResolvedValue(undefined) };
    return {
      controller: new CandidatesController(prisma as any, queue as any, notifications as any),
      prisma,
      tx,
      queue
    };
  }

  async function createTempUpload() {
    const path = join(tempDir, "cv.pdf");
    await writeFile(path, "pdf");
    return uploadedFile(path);
  }

  it("rejects unsupported CV file types", () => {
    expect(isAllowedCvFile({ originalname: "cv.exe", mimetype: "application/octet-stream" })).toBe(false);
    expect(isAllowedCvFile({ originalname: "cv.pdf", mimetype: "application/pdf" })).toBe(true);
    expect(isAllowedCvFile({ originalname: "cv.docx", mimetype: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" })).toBe(true);
    expect(isAllowedCvFile({ originalname: "cv.txt", mimetype: "text/plain" })).toBe(true);
  });

  it("deletes an uploaded file when the application is a duplicate", async () => {
    const { controller } = createController({ duplicate: { id: "existing-candidate" } });
    const file = await createTempUpload();

    await expect(controller.apply("job-slug", dto(), file)).rejects.toBeInstanceOf(BadRequestException);

    expect(existsSync(file.path)).toBe(false);
  });

  it("deletes an uploaded file when a required screening answer is missing", async () => {
    const { controller } = createController({
      job: { screeningQuestions: [{ id: "question-1", required: true, label: "Question" }] }
    });
    const file = await createTempUpload();

    await expect(controller.apply("job-slug", dto(), file)).rejects.toBeInstanceOf(BadRequestException);

    expect(existsSync(file.path)).toBe(false);
  });

  it("deletes an uploaded file when persistence fails before candidate attachment", async () => {
    const { controller } = createController({ transactionError: new Error("candidate create failed") });
    const file = await createTempUpload();

    await expect(controller.apply("job-slug", dto(), file)).rejects.toThrow("candidate create failed");

    expect(existsSync(file.path)).toBe(false);
  });

  it("keeps an uploaded file when a later queue failure happens after candidate attachment", async () => {
    const { controller } = createController({ queueError: new Error("queue unavailable") });
    const file = await createTempUpload();

    await expect(controller.apply("job-slug", dto(), file)).rejects.toThrow("queue unavailable");

    expect(existsSync(file.path)).toBe(true);
  });

  it("keeps an uploaded file and creates the file object on successful application", async () => {
    const { controller, tx, queue } = createController();
    const file = await createTempUpload();

    await expect(controller.apply("job-slug", dto(), file)).resolves.toEqual({ data: { id: "candidate-1" } });

    expect(existsSync(file.path)).toBe(true);
    expect(tx.fileObject.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ objectKey: file.path, ownerType: "CANDIDATE" })
    }));
    expect(tx.fileObject.update).toHaveBeenCalledWith({ where: { id: "file-1" }, data: { ownerId: "candidate-1" } });
    expect(queue.add).toHaveBeenCalledWith("review-candidate", { candidateId: "candidate-1" });
  });
});
