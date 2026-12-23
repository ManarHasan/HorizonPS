-- CreateEnum
CREATE TYPE "ReportTemplate" AS ENUM ('ATTENDANCE', 'LATENESS_ABSENCE', 'LEAVE_BALANCE', 'PAYROLL_SUMMARY', 'EMPLOYEE_DIRECTORY', 'HOLIDAY_IMPACT');

-- CreateTable
CREATE TABLE "ReportDefinition" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "template" "ReportTemplate" NOT NULL,
    "filters" JSONB,
    "columns" JSONB,
    "sort" JSONB,
    "language" TEXT NOT NULL DEFAULT 'en',
    "createdById" TEXT NOT NULL,
    "updatedById" TEXT,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReportDefinition_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ReportDefinition_companyId_template_idx" ON "ReportDefinition"("companyId", "template");
CREATE INDEX "ReportDefinition_companyId_archivedAt_idx" ON "ReportDefinition"("companyId", "archivedAt");

-- AddForeignKey
ALTER TABLE "ReportDefinition" ADD CONSTRAINT "ReportDefinition_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
