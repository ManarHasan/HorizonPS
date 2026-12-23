import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const requiredUsers = [
  "platform@horizonps.local",
  "owner@horizonps.local",
  "manager@horizonps.local",
  "employee@horizonps.local"
];

async function main() {
  const users = await prisma.user.findMany({
    where: { email: { in: requiredUsers } },
    select: { email: true }
  });
  const foundUsers = new Set(users.map((user) => user.email));
  const missingUsers = requiredUsers.filter((email) => !foundUsers.has(email));

  const company = await prisma.company.findFirst({ where: { name: "Horizon Pilot Company" } });
  const job = await prisma.job.findUnique({ where: { publicSlug: "frontend-developer-demo" } });
  const candidate = await prisma.candidate.findFirst({ where: { email: "candidate@example.com" } });

  const missing = [
    ...missingUsers.map((email) => `user:${email}`),
    ...(company ? [] : ["company:Horizon Pilot Company"]),
    ...(job ? [] : ["job:frontend-developer-demo"]),
    ...(candidate ? [] : ["candidate:candidate@example.com"])
  ];

  if (missing.length > 0) {
    throw new Error(`Seed verification failed. Missing ${missing.join(", ")}`);
  }

  console.log("Seed verification passed.");
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
