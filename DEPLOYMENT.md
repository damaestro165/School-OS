# School OS Deployment

This project has two deployable parts:

- `backend` -> Express API
- `admin-app` -> Vite frontend

## Recommended stack

- Database: Supabase Postgres
- File uploads: Cloudinary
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
npm install
```

Start command:

```bash
npm start
```

After the backend is live, run the Prisma migration against the production database:

```bash
npm run prisma:migrate:deploy
```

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

Before using it, replace the default backend URL inside `render.yaml` with your actual backend URL.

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
- Create Cloudinary account
- Deploy backend
- Set backend env vars
- Run `npm run prisma:migrate:deploy`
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
