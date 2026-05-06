require('dotenv').config();
const { Client } = require('pg');

const sql = `
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "department" TEXT NOT NULL DEFAULT 'Teaching';
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "staffCategory" TEXT NOT NULL DEFAULT 'teacher';

CREATE TABLE IF NOT EXISTS "Department" (
  "id" TEXT NOT NULL,
  "schoolId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "category" TEXT NOT NULL DEFAULT 'support',
  "description" TEXT NOT NULL DEFAULT '',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "Department_schoolId_isActive_idx" ON "Department"("schoolId", "isActive");
CREATE UNIQUE INDEX IF NOT EXISTS "Department_schoolId_name_key" ON "Department"("schoolId", "name");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE constraint_name = 'Department_schoolId_fkey'
      AND table_name = 'Department'
  ) THEN
    ALTER TABLE "Department"
      ADD CONSTRAINT "Department_schoolId_fkey"
      FOREIGN KEY ("schoolId") REFERENCES "School"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

INSERT INTO "Department" ("id", "schoolId", "name", "category", "description", "updatedAt")
SELECT concat('dept_', substr(md5("id" || '-teaching'), 1, 20)), "id", 'Teaching', 'teacher', 'Teaching staff and subject departments', CURRENT_TIMESTAMP
FROM "School"
ON CONFLICT DO NOTHING;

INSERT INTO "Department" ("id", "schoolId", "name", "category", "description", "updatedAt")
SELECT concat('dept_', substr(md5("id" || '-admin'), 1, 20)), "id", 'Administration', 'administrator', 'Administrative and school office staff', CURRENT_TIMESTAMP
FROM "School"
ON CONFLICT DO NOTHING;

INSERT INTO "Department" ("id", "schoolId", "name", "category", "description", "updatedAt")
SELECT concat('dept_', substr(md5("id" || '-bursary'), 1, 20)), "id", 'Bursary', 'accountant', 'Finance, billing, and payments staff', CURRENT_TIMESTAMP
FROM "School"
ON CONFLICT DO NOTHING;
`;

async function main() {
  const connectionString = process.env.USE_DATABASE_URL === 'true'
    ? process.env.DATABASE_URL
    : process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DIRECT_URL or DATABASE_URL is required');

  const client = new Client({ connectionString });
  await client.connect();
  await client.query(sql);
  await client.end();
  console.log('staff-academic-migration-ok');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
