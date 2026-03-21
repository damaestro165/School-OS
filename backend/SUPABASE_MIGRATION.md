# Supabase/PostgreSQL Migration

This backend is being migrated from MongoDB/Mongoose to Supabase Postgres with Prisma.

## Recommended architecture

- Keep the current Express backend as the API and business-logic layer.
- Use Supabase as the hosted PostgreSQL database and storage provider.
- Keep JWT auth in the backend during the migration.
- Use Supabase Storage for logos, profile photos, and uploaded documents.

## Why this direction

The app already behaves like a relational system:

- schools own users, students, classes, sessions, subjects, fees, payments, attendance, and results
- most queries are tenant-scoped by school
- reporting and finance features benefit from stronger relational constraints

The Prisma schema in `backend/prisma/schema.prisma` mirrors the current Mongo entities in relational form.

## Environment variables

Use the Supabase connection strings from Project Settings -> Database:

```env
DATABASE_URL="postgresql://postgres.<project-ref>:[PASSWORD]@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres:[PASSWORD]@db.<project-ref>.supabase.co:5432/postgres"
```

Notes:

- `DATABASE_URL` should use the pooled connection string for the running app.
- `DIRECT_URL` should use the direct connection string for Prisma migrations.
- Prisma 7 uses `DIRECT_URL` through `prisma.config.ts` for migrations and `DATABASE_URL` through the runtime adapter in `db/prisma.js`.

## First-time setup

From `backend`:

```bash
npm run prisma:generate
npm run prisma:migrate:dev -- --name init_supabase
```

For deployed environments:

```bash
npm run prisma:migrate:deploy
```

## Migration strategy

Do the rewrite in slices instead of switching every controller at once.

Suggested order:

1. auth + school setup
2. settings, sessions, classes, subjects
3. students + teachers
4. fees + payments
5. attendance
6. results + report cards
7. announcements + dashboards

## Important implementation notes

- Keep `schoolId` on every tenant-owned table.
- Preserve current uniqueness rules with database constraints.
- Replace Mongoose embedded arrays with relational child tables:
  - `employmentHistory`
  - `documents`
  - `attendance.records`
  - `result.scores`
- Prefer explicit join tables for teacher-class and teacher-subject assignments.

## Current status

- Prisma packages are installed in `backend`.
- A Supabase-ready relational schema has been added.
- Core backend workflows now run through Prisma:
  - auth + school setup
  - settings, sessions, classes, subjects
  - students + teachers
  - fees + payments
  - attendance
  - results + report cards
  - announcements
- The main remaining cleanup is operational:
  - refresh `package-lock.json` and installed modules with a local `npm install` / prune pass
  - keep or remove the fallback Mongo connect path in `config/db.js` depending on how strict you want the backend to be
