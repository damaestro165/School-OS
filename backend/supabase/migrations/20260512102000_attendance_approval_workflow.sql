ALTER TABLE "Attendance" ADD COLUMN IF NOT EXISTS "isApproved" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Attendance" ADD COLUMN IF NOT EXISTS "approvedById" TEXT;
ALTER TABLE "Attendance" ADD COLUMN IF NOT EXISTS "reviewStatus" TEXT NOT NULL DEFAULT 'approved';
ALTER TABLE "Attendance" ADD COLUMN IF NOT EXISTS "reviewNote" TEXT NOT NULL DEFAULT '';

UPDATE "Attendance"
SET "isApproved" = true,
    "reviewStatus" = 'approved'
WHERE "isApproved" IS DISTINCT FROM true
   OR "reviewStatus" IS DISTINCT FROM 'approved';

ALTER TABLE "Attendance" ALTER COLUMN "isApproved" SET DEFAULT false;
ALTER TABLE "Attendance" ALTER COLUMN "reviewStatus" SET DEFAULT 'pending';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE constraint_name = 'Attendance_approvedById_fkey'
      AND table_name = 'Attendance'
  ) THEN
    ALTER TABLE "Attendance"
      ADD CONSTRAINT "Attendance_approvedById_fkey"
      FOREIGN KEY ("approvedById") REFERENCES "User"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "Attendance_schoolId_classId_reviewStatus_idx" ON "Attendance"("schoolId", "classId", "reviewStatus");
