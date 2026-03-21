# Project Handoff

This document is for any new AI agent or developer joining the `School OS` project.

It explains:

- what the project is
- what has already been implemented
- important rules to follow
- what is still left to build

## Project Summary

`School OS` is a multi-school management platform for administrators, teachers, and students.

Architecture:

- Frontend: React + Vite in `admin-app`
- Backend: Express + Prisma + PostgreSQL (Supabase-ready) in `backend`

Main product goals:

- schools can onboard themselves
- schools are tenant-scoped
- schools can use platform subdomains
- schools can later use custom domains
- admins manage students, staff, academics, finances, reports, settings, announcements, and results approval

## Core Working Rules

1. Do not add placeholders, dummy data, fake schedules, or invented metrics unless explicitly requested.
2. Prefer real backend-connected flows over static UI.
3. Preserve multi-school tenant isolation.
4. Preserve existing onboarding flow from landing page to setup to login to dashboard.
5. Use toast feedback instead of `window.alert`.
6. Do not break subdomain support while extending custom-domain logic.
7. If a backend endpoint is missing, add it properly instead of mocking around it.

## What Has Already Been Done

### Multi-tenant and domain foundation

- school-scoped uniqueness for:
  - user email
  - student ID
  - receipt number
- tenant-aware school resolution by:
  - subdomain
  - custom domain
- tenant-aware login
- custom-domain verification support
- settings page handles no-hosting-yet state honestly
- tenant-aware school data is now modeled relationally in Prisma/Postgres

### Auth, setup, and flow fixes

- landing page links were fixed
- setup wizard checks subdomain availability
- setup wizard uses valid class levels
- dashboard routes are protected
- login is tenant-aware

### Admin modules now implemented

- admin overview dashboard
- students management
- student enrollment
- student profile
- staff management
- teacher profile
- academics management
- attendance management
- finances
- reports
- announcements
- results review
- settings

### Teacher and staff work

- teacher profile page rebuilt
- edit profile modal works
- edit profile uses the same field structure as add teacher
- teacher class/subject assignment works
- staff management blank-page/runtime issues were fixed

### Academics

- academic session management implemented
- session create/edit/activate implemented
- subject creation implemented
- class creation improved to granular series:
  - Nursery 1-3
  - Primary 1-6
  - JSS 1-3
  - SS 1-3
- custom single class creation supported

### Admin dashboard

- results approval queue implemented
- dedicated results review page implemented
- operational alerts added
- domain/access summary added
- dashboard quick actions expanded

### Students

- real student management screen
- real student enrollment form
- student profile includes:
  - personal info
  - guardian info
  - results
  - payments
  - attendance summary
- bulk import button fixed
- bulk import template download added

### Finances

- real finance page
- create fee structure
- record payment
- show recent payments
- show outstanding balances
- fee editing added
- printable receipts added

### Results review

- pending results queue works
- single approval works
- bulk approval added
- result detail modal added
- revision request flow added

### Settings and admin account

- school settings page implemented
- domain settings implemented
- custom-domain verification exists
- admin password change added

### UI / shell

- shadcn toast system added
- major flows use toast feedback
- navbar active state fixed
- header has:
  - profile dropdown
  - lightweight search
  - basic notifications from real app data

### Deployment prep

- backend start script added
- `backend/.env.production.example` added
- `admin-app/.env.production.example` added
- `render.yaml` added
- `DEPLOYMENT.md` added
- Prisma + Supabase migration foundation added

## Heavily Touched Files

### Frontend

- `admin-app/src/App.jsx`
- `admin-app/src/components/layout/Header.jsx`
- `admin-app/src/components/layout/Layout.jsx`
- `admin-app/src/components/teachers/TeacherFormModal.jsx`
- `admin-app/src/pages/Login.jsx`
- `admin-app/src/pages/Landing.jsx`
- `admin-app/src/pages/Setup/SetupWizard.jsx`
- `admin-app/src/pages/Dashboard/AdminDashboard.jsx`
- `admin-app/src/pages/Dashboard/Students.jsx`
- `admin-app/src/pages/Dashboard/EnrollStudent.jsx`
- `admin-app/src/pages/Dashboard/StudentProfile.jsx`
- `admin-app/src/pages/Dashboard/StaffManagement.jsx`
- `admin-app/src/pages/Dashboard/TeacherProfile.jsx`
- `admin-app/src/pages/Dashboard/Academics.jsx`
- `admin-app/src/pages/Dashboard/AttendanceManagement.jsx`
- `admin-app/src/pages/Dashboard/Finances.jsx`
- `admin-app/src/pages/Dashboard/ResultsReview.jsx`
- `admin-app/src/pages/Dashboard/Reports.jsx`
- `admin-app/src/pages/Dashboard/Announcements.jsx`
- `admin-app/src/pages/Dashboard/Settings.jsx`
- `admin-app/src/services/index.js`
- `admin-app/src/services/api.js`
- `admin-app/src/hooks/use-toast.ts`
- `admin-app/src/components/ui/toast.tsx`
- `admin-app/src/components/ui/toaster.tsx`

### Backend

- `backend/server.js`
- `backend/controllers/authController.js`
- `backend/controllers/setupController.js`
- `backend/controllers/portalController.js`
- `backend/controllers/studentController.js`
- `backend/controllers/teacherController.js`
- `backend/controllers/feeController.js`
- `backend/controllers/attendanceController.js`
- `backend/controllers/resultController.js`
- `backend/controllers/announcementController.js`
- `backend/prisma/schema.prisma`
- `backend/prisma.config.ts`
- `backend/db/prisma.js`
- `backend/utils/prismaAdapters.js`
- `backend/routes/auth.js`
- `backend/routes/settings.js`
- `backend/routes/students.js`
- `backend/routes/results.js`
- `backend/routes/announcements.js`
- `backend/middleware/detectSchool.js`
- `backend/utils/tenantValidation.js`

## What Is Still Left To Do

### High priority

1. Audit log / admin activity history
- no proper audit trail exists yet
- add history for:
  - student create/update/delete
  - fee create/update
  - payment record
  - result approve/revision request
  - session changes
  - settings/domain changes

2. Better notifications
- current header notifications are basic
- no persistent read/unread system yet

3. Better global search
- current search is lightweight
- should search more entities and routes

4. More complete finance lifecycle
- payment correction/reversal
- stronger student ledger views
- possibly fee deletion flow

5. More complete student lifecycle
- student edit
- student delete/archive
- transfer/graduation workflow

### Medium priority

6. Advanced reports
- richer filters
- more exports
- better charts
- PDF reports

7. Richer announcements
- scheduling
- stronger audience targeting
- publish-state history

8. Better dashboard intelligence
- richer activity feed
- more operational alerts
- more admin insights

### Lower priority / polish

9. Route-based code splitting
- frontend bundle is now large

10. Text/encoding cleanup
- some older screens may still contain stray encoding artifacts

## Technical Notes

- frontend build currently passes
- backend load checks currently pass
- backend is now functionally Prisma-backed for the main admin/student/staff/finance/results flows
- admin app uses toast feedback
- do not regress tenant-aware login/domain behavior
- custom domains are code-supported, but real verification only becomes meaningful after deployment env is configured

## Deployment Notes

- backend now has:
  - `start` script
  - `.env.production.example`
- frontend now has:
  - `.env.production.example`
- repo root now has:
  - `render.yaml`
  - `DEPLOYMENT.md`

## Recommended Default Next Task

If no specific task is given, the best next task is:

- implement `audit log + admin activity history`

If that is too broad, start with:

- backend audit log model
- hooks/services for major admin actions
- admin audit log page
- dashboard recent activity backed by audit log entries

## Suggested Agent Prompt

Use this when handing the project to a new AI coding agent:

> You are continuing work on `School OS`, a multi-school school management platform with a React/Vite frontend in `admin-app` and an Express/Mongo backend in `backend`. Do not add placeholders or fake data. Prefer real backend-connected flows. Preserve tenant isolation, subdomain support, and the existing onboarding/dashboard flow. Read `PROJECT_HANDOFF.md` first, then continue the highest-priority unfinished admin work unless a more specific user task is given.
> 
> Current architecture note: the backend has been migrated to Prisma with PostgreSQL/Supabase as the intended database layer. Treat remaining Mongo/Mongoose files as legacy cleanup targets unless you confirm they are still needed.
