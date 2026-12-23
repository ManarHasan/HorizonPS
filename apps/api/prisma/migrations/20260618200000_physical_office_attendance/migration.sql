-- CreateEnum
CREATE TYPE "OfficeValidationStatus" AS ENUM ('NOT_REQUIRED', 'VALID', 'OUTSIDE_RADIUS', 'NO_LOCATION', 'NO_ASSIGNED_OFFICE', 'IP_MISMATCH', 'OFFICE_INACTIVE');

-- AlterTable
ALTER TABLE "Branch"
ADD COLUMN "isPhysicalOffice" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "latitude" DECIMAL(65,30),
ADD COLUMN "longitude" DECIMAL(65,30),
ADD COLUMN "allowedRadiusMeters" INTEGER NOT NULL DEFAULT 150,
ADD COLUMN "allowedIpCidrs" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "wifiHints" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "attendanceValidationEnabled" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "AttendanceRecord"
ADD COLUMN "officeValidationStatus" "OfficeValidationStatus" NOT NULL DEFAULT 'NOT_REQUIRED',
ADD COLUMN "officeDistanceMeters" DECIMAL(65,30),
ADD COLUMN "officeIpMatched" BOOLEAN,
ADD COLUMN "officeCheckContext" JSONB,
ADD COLUMN "officeExceptionReason" TEXT;

-- CreateIndex
CREATE INDEX "AttendanceRecord_companyId_officeValidationStatus_idx" ON "AttendanceRecord"("companyId", "officeValidationStatus");
