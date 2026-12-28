# Deploying on Render (Blueprint + Docker + PostgreSQL)

This project ships with a complete [`render.yaml`](render.yaml) Blueprint that provisions:
1. **Managed PostgreSQL 16 Database** (`ece-portfolio-db`)
2. **Docker Web Service** (`ece-portfolio-web`) running the hardened multi-stage `Dockerfile`

Because uploaded files are persisted inside PostgreSQL (`uploaded_files.data BYTEA`), uploads survive container redeploys and restarts even on Render's **Free** tier (no paid Persistent Disk required).

---

## Step 1: Push Project to GitHub / GitLab

1. Initialize a Git repository and push this folder to a private or public GitHub repository.
2. Confirm `.env` is **NOT** committed (`.gitignore` already excludes it). Only `.env.example` should be committed.

---

## Step 2: Deploy via Render Blueprint

1. Sign in to [Render Dashboard](https://dashboard.render.com/).
2. Click **New + → Blueprint**.
3. Connect your Git repository containing `render.yaml`.
4. Render automatically detects both resources:
   - `ece-portfolio-db` (PostgreSQL 16)
   - `ece-portfolio-web` (Docker runtime, health check `/api/health`)
5. Fill in the prompted `sync: false` environment variables:
   - `ADMIN_PASSWORD` — strong admin password for initial seed (defaults to `Mayaandi@2010` if omitted locally, strongly recommended to set a unique secret in Render)
   - `APP_URL` — your live URL (e.g., `https://ece-portfolio-web.onrender.com`, update after attaching a custom domain)
   - `GITHUB_USERNAME`, `GITHUB_TOKEN`, `GITHUB_DEFAULT_REPO` *(optional)*
   - `LINKEDIN_PROFILE_URL`, `LINKEDIN_ACCESS_TOKEN` *(optional)*
   - `SENDGRID_API_KEY`, `SENDGRID_FROM_EMAIL`, `SENDGRID_TO_EMAIL` *(optional)*
6. Click **Apply**.

Render will:
- Provision PostgreSQL 16 and inject the internal `DATABASE_URL` into `ece-portfolio-web`.
- Auto-generate a secure `SESSION_SECRET`.
- Build the multi-stage Docker image and start `node server.js`.
- Run `/api/health`, which executes idempotent schema creation (`db/schema.sql`) and seeds the `Mayaandi` admin account and draft profile automatically!

> **SSL Note**: Render's `fromDatabase.connectionString` connects over the private internal network, so `DATABASE_SSL` stays `"false"`. If you ever switch `DATABASE_URL` to an **External Database URL**, set `DATABASE_SSL="true"`.

---

## Step 3: Custom Domain & HTTPS Configuration

1. Open **ece-portfolio-web → Settings → Custom Domains** in Render.
2. Click **Add Custom Domain** and enter your domain (e.g. `portfolio.yourdomain.com` or `yourdomain.com`).
3. Configure DNS at your registrar using the records Render displays:
   - Subdomain (`portfolio`): `CNAME` → `<your-service>.onrender.com`
   - Apex/root domain (`@`): `ALIAS` / `ANAME` or `A` record pointing to Render's provided IP address.
4. Render automatically provisions and renews a free **Let's Encrypt TLS certificate**.
5. Update `APP_URL` in Render **Environment** to match `https://portfolio.yourdomain.com` so same-origin CSRF checks allow your custom domain, then click **Save & Deploy**.

---

## Step 4: Post-Deployment Admin Checklist

1. Visit `https://<your-domain>/admin/login`.
2. Sign in with `Mayaandi` and your `ADMIN_PASSWORD`.
3. Immediately rotate your password if using the default seed password (**Admin → Settings & Logs**).
4. Review and update **Hero & About**, upload your profile photo, certificates, mark sheets, and resumes.
5. Click **Publish** on each approved item. Leave **Placement Status** unpublished if you want it hidden from the public site.
6. Verify `/api/health` returns `{"status":"ok","database":"connected"}`.
