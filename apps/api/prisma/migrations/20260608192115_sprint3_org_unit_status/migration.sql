-- CreateEnum
CREATE TYPE "OrgUnitStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- AlterTable
ALTER TABLE "Branch" ADD COLUMN     "status" "OrgUnitStatus" NOT NULL DEFAULT 'ACTIVE';

-- AlterTable
ALTER TABLE "Department" ADD COLUMN     "status" "OrgUnitStatus" NOT NULL DEFAULT 'ACTIVE';
