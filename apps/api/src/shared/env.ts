import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(3000),
  WEB_ORIGIN: z.string().url(),
  DATABASE_URL: z.string().min(1),
  AI_ENABLED: z.enum(["true", "false"]).default("true"),
  REDIS_URL: z.string().min(1).optional(),
  JWT_ACCESS_SECRET: z.string().min(12),
  JWT_REFRESH_SECRET: z.string().min(12),
  JWT_ACCESS_TTL: z.string().default("15m"),
  JWT_REFRESH_TTL: z.string().default("7d"),
  WEB_DIST_DIR: z.string().min(1).optional(),
  // Not read anywhere yet: files are stored on local disk.
  MINIO_ENDPOINT: z.string().min(1).optional(),
  MINIO_PORT: z.coerce.number().default(9000),
  MINIO_ACCESS_KEY: z.string().min(1).optional(),
  MINIO_SECRET_KEY: z.string().min(1).optional(),
  MINIO_BUCKET: z.string().min(1).optional(),
  AI_BASE_URL: z.string().url().optional(),
  AI_MODEL: z.string().min(1).optional()
}).superRefine((env, context) => {
  if (env.AI_ENABLED === "false") return;
  for (const key of ["REDIS_URL", "AI_BASE_URL", "AI_MODEL"] as const) {
    if (!env[key]) context.addIssue({ code: "custom", path: [key], message: "Required unless AI_ENABLED is false." });
  }
});

export function validateEnv(config: Record<string, unknown>) {
  return envSchema.parse(config);
}
