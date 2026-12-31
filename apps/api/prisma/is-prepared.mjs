// Exits 0 when every migration is applied and the company seed is done, 1 otherwise.
import { readdirSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient({ log: [] });
let prepared = false;
try {
  const names = readdirSync(new URL("./migrations", import.meta.url), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  const rows = await prisma.$queryRaw`SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`;
  const applied = new Set(rows.map((row) => row.migration_name));
  prepared = names.every((name) => applied.has(name)) && (await prisma.auditLog.count({ where: { action: "COMPANY_SEED_COMPLETED" } })) > 0;
} catch {
  // A new database has no tables yet.
} finally {
  await prisma.$disconnect();
}
console.log(prepared ? "Database is ready." : "Database needs migrating or seeding.");
process.exit(prepared ? 0 : 1);
