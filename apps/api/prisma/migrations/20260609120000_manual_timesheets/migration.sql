-- CreateEnum
CREATE TYPE "AttendanceEntrySource" AS ENUM ('MANUAL', 'CLOCK');

-- AlterTable
ALTER TABLE "Company" ADD COLUMN "manualTimesheetEnabled" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Employee" ADD COLUMN "agreedDailyMinutes" INTEGER NOT NULL DEFAULT 480;

-- CreateTable
CREATE TABLE "AttendanceTimeEntry" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "workStart" TIMESTAMP(3) NOT NULL,
    "workEnd" TIMESTAMP(3) NOT NULL,
    "breakStart" TIMESTAMP(3),
    "breakEnd" TIMESTAMP(3),
    "netMinutes" INTEGER NOT NULL,
    "comment" TEXT,
    "source" "AttendanceEntrySource" NOT NULL DEFAULT 'MANUAL',
    "createdById" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AttendanceTimeEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AttendanceTimeEntry_companyId_date_idx" ON "AttendanceTimeEntry"("companyId", "date");

-- CreateIndex
CREATE INDEX "AttendanceTimeEntry_employeeId_date_idx" ON "AttendanceTimeEntry"("employeeId", "date");

-- AddForeignKey
ALTER TABLE "AttendanceTimeEntry" ADD CONSTRAINT "AttendanceTimeEntry_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceTimeEntry" ADD CONSTRAINT "AttendanceTimeEntry_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
