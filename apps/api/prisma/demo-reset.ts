import { execFileSync } from "node:child_process";
import { readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient, UserStatus } from "@prisma/client";

// Wipes every table and uploaded file, then re-seeds. Only for the public demo (infra/demo).
const prisma = new PrismaClient();

async function main() {
  if (process.env.DEMO_RESET_ALLOWED !== "true") {
    throw new Error("Refusing to wipe the database: DEMO_RESET_ALLOWED is not \"true\".");
  }

  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tables.length === 0) throw new Error("No tables found. Run the migrations first.");
  const names = tables.map(({ tablename }) => `"public"."${tablename}"`).join(", ");
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${names} RESTART IDENTITY CASCADE`);

  const uploads = process.env.DEMO_UPLOADS_DIR;
  if (uploads) {
    for (const entry of readdirSync(uploads)) rmSync(join(uploads, entry), { recursive: true, force: true });
  }

  execFileSync(process.execPath, ["--import", "tsx", join(__dirname, "seed.ts")], { stdio: "inherit" });

  // The seeded password is public, so nobody may sign in as platform admin.
  await prisma.user.update({
    where: { email: "platform@horizonps.local" },
    data: { status: UserStatus.DISABLED }
  });

  console.log(`Demo data reset at ${new Date().toISOString()}.`);
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
