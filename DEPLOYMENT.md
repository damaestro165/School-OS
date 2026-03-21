# School OS Deployment

This project has two deployable parts:

- `backend` -> Express API
- `admin-app` -> Vite frontend

## Recommended stack

- Database: Supabase Postgres
- File uploads: Supabase Storage
- Backend: Render or Railway
- Frontend: Render Static Site, Vercel, or Netlify

## 1. Prepare production env vars

Backend env values are documented in:

- `backend/.env.production.example`

Frontend env values are documented in:

- `admin-app/.env.production.example`

## 2. Deploy the backend

Root directory:

- `backend`

Install/build command:

```bash
npm install && npm run build
```

Start command:

```bash
npm start
```

Required backend env:

```bash
DATABASE_URL=postgresql://...
DIRECT_URL=postgresql://...
JWT_SECRET=your-secret
JWT_EXPIRE=7d
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
CLIENT_URL=https://your-frontend-domain.com
NODE_ENV=production
```

Notes:

- `npm run build` now runs `prisma generate` for Render compatibility.
- `DIRECT_URL` is required for Prisma config/build-time operations.
- `DATABASE_URL` is required by the runtime Prisma client.
- Do not add `npm run prisma:migrate:deploy` to the Render build command yet for this repo.

## 3. Deploy the frontend

Root directory:

- `admin-app`

Build command:

```bash
npm install && npm run build
```

Publish directory:

```bash
dist
```

Required frontend env:

```bash
VITE_API_URL=https://your-backend-domain.com/api
```

## 4. Render option

A starter Render config is included at:

- `render.yaml`

If you created the backend manually in the Render dashboard, mirror these values:

- Root Directory: `backend`
- Build Command: `npm install && npm run build`
- Start Command: `npm start`

If you redeploy from `render.yaml`, these settings are already captured in the repo.

## 5. DNS and multi-school domains

Subdomains will work first.

Custom domains should only be enabled after deployment, when you know your real public hostname or public IP.

Set one of these in backend env:

```bash
CUSTOM_DOMAIN_CNAME_TARGET=app.schoolos.com
CUSTOM_DOMAIN_A_RECORDS=123.45.67.89
```

## 6. Production checklist

- Create Supabase project
- Create Supabase Storage buckets
- Deploy backend
- Set backend env vars
- Deploy frontend
- Set `VITE_API_URL`
- Test login, setup, students, staff, finances, academics, reports

## 7. First things to test after deploy

- `/health` on backend
- admin login
- school setup
- student enrollment
- teacher creation/edit
- fee creation and payment recording
- result approval
- announcements
- settings save
