-- CreateEnum
CREATE TYPE "LegalReviewStatus" AS ENUM ('DRAFT', 'NEEDS_REVIEW', 'REVIEWED');

-- CreateEnum
CREATE TYPE "HolidayType" AS ENUM ('PUBLIC', 'RELIGIOUS', 'COMPANY', 'BANK');

-- AlterEnum
ALTER TYPE "AttendanceStatus" ADD VALUE 'HOLIDAY';

-- CreateTable
CREATE TABLE "LaborPolicy" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "effectiveFrom" TIMESTAMP(3) NOT NULL,
    "weeklyHours" INTEGER NOT NULL DEFAULT 45,
    "defaultDailyMinutes" INTEGER NOT NULL DEFAULT 480,
    "weekendDays" INTEGER[] DEFAULT ARRAY[6, 0]::INTEGER[],
    "annualLeaveDays" DECIMAL(65,30) NOT NULL DEFAULT 14,
    "sickLeavePaidDays" DECIMAL(65,30) NOT NULL DEFAULT 14,
    "sickLeaveHalfPaidDays" DECIMAL(65,30) NOT NULL DEFAULT 14,
    "holidaysPaid" BOOLEAN NOT NULL DEFAULT true,
    "excludeHolidaysFromLeave" BOOLEAN NOT NULL DEFAULT true,
    "ramadanNotes" TEXT,
    "seasonalNotes" TEXT,
    "legalReviewStatus" "LegalReviewStatus" NOT NULL DEFAULT 'NEEDS_REVIEW',
    "legalReviewNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LaborPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyHoliday" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "year" INTEGER NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameAr" TEXT NOT NULL,
    "type" "HolidayType" NOT NULL DEFAULT 'PUBLIC',
    "observed" BOOLEAN NOT NULL DEFAULT true,
    "optional" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sourceNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyHoliday_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LaborPolicy_companyId_effectiveFrom_idx" ON "LaborPolicy"("companyId", "effectiveFrom");

-- CreateIndex
CREATE INDEX "CompanyHoliday_companyId_date_idx" ON "CompanyHoliday"("companyId", "date");

-- CreateIndex
CREATE INDEX "CompanyHoliday_companyId_year_idx" ON "CompanyHoliday"("companyId", "year");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyHoliday_companyId_date_nameEn_key" ON "CompanyHoliday"("companyId", "date", "nameEn");

-- AddForeignKey
ALTER TABLE "LaborPolicy" ADD CONSTRAINT "LaborPolicy_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyHoliday" ADD CONSTRAINT "CompanyHoliday_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
