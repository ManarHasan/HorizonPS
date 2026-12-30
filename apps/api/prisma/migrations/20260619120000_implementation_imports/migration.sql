-- CreateEnum
CREATE TYPE "ImplementationStepKey" AS ENUM ('COMPANY_PROFILE', 'DEPARTMENTS', 'BRANCHES_OFFICES', 'EMPLOYEES', 'SCHEDULES', 'HOLIDAYS', 'LEAVE_POLICY', 'PAYROLL_RULES', 'WHATSAPP_CONFIG', 'REPORTS', 'SUPPORT');

-- CreateEnum
CREATE TYPE "ImplementationStepStatus" AS ENUM ('NOT_STARTED', 'NEEDS_REVIEW', 'COMPLETE', 'BLOCKED');

-- CreateEnum
CREATE TYPE "ImportType" AS ENUM ('EMPLOYEES', 'DEPARTMENTS', 'BRANCHES_OFFICES', 'HOLIDAYS', 'PAYROLL_OPENING_BALANCES');

-- CreateEnum
CREATE TYPE "ImportBatchStatus" AS ENUM ('DRAFT', 'VALIDATED', 'COMMITTED', 'FAILED', 'CANCELLED');

-- CreateTable
CREATE TABLE "ImplementationStep" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "stepKey" "ImplementationStepKey" NOT NULL,
    "autoStatus" "ImplementationStepStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "manualStatus" "ImplementationStepStatus",
    "effectiveStatus" "ImplementationStepStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "notes" TEXT,
    "metadata" JSONB,
    "completedAt" TIMESTAMP(3),
    "completedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ImplementationStep_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImportBatch" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "type" "ImportType" NOT NULL,
    "status" "ImportBatchStatus" NOT NULL DEFAULT 'DRAFT',
    "sourceFileName" TEXT,
    "language" TEXT NOT NULL DEFAULT 'en',
    "previewRows" JSONB,
    "errorRows" JSONB,
    "validRowCount" INTEGER NOT NULL DEFAULT 0,
    "errorRowCount" INTEGER NOT NULL DEFAULT 0,
    "createdById" TEXT NOT NULL,
    "committedById" TEXT,
    "committedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ImportBatch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ImplementationStep_companyId_effectiveStatus_idx" ON "ImplementationStep"("companyId", "effectiveStatus");

-- CreateIndex
CREATE UNIQUE INDEX "ImplementationStep_companyId_stepKey_key" ON "ImplementationStep"("companyId", "stepKey");

-- CreateIndex
CREATE INDEX "ImportBatch_companyId_type_idx" ON "ImportBatch"("companyId", "type");

-- CreateIndex
CREATE INDEX "ImportBatch_companyId_status_idx" ON "ImportBatch"("companyId", "status");

-- AddForeignKey
ALTER TABLE "ImplementationStep" ADD CONSTRAINT "ImplementationStep_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImportBatch" ADD CONSTRAINT "ImportBatch_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

