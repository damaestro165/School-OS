CREATE TABLE "Department" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'support',
    "description" TEXT NOT NULL DEFAULT '',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Department_schoolId_isActive_idx" ON "Department"("schoolId", "isActive");
CREATE UNIQUE INDEX "Department_schoolId_name_key" ON "Department"("schoolId", "name");

ALTER TABLE "Department" ADD CONSTRAINT "Department_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "Department" ("id", "schoolId", "name", "category", "description", "updatedAt")
SELECT concat('dept_', substr(md5("id" || '-teaching'), 1, 20)), "id", 'Teaching', 'teacher', 'Teaching staff and subject departments', CURRENT_TIMESTAMP FROM "School"
ON CONFLICT DO NOTHING;

INSERT INTO "Department" ("id", "schoolId", "name", "category", "description", "updatedAt")
SELECT concat('dept_', substr(md5("id" || '-admin'), 1, 20)), "id", 'Administration', 'administrator', 'Administrative and school office staff', CURRENT_TIMESTAMP FROM "School"
ON CONFLICT DO NOTHING;

INSERT INTO "Department" ("id", "schoolId", "name", "category", "description", "updatedAt")
SELECT concat('dept_', substr(md5("id" || '-bursary'), 1, 20)), "id", 'Bursary', 'accountant', 'Finance, billing, and payments staff', CURRENT_TIMESTAMP FROM "School"
ON CONFLICT DO NOTHING;
