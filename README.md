# ECE Student Portfolio — Admin Panel-First Full-Stack App

A production-ready, containerized portfolio application for an **Electronics and Communication Engineering (ECE)** Diploma student built with **Next.js (App Router)**, **PostgreSQL**, **Docker**, and **Render Blueprint**.

## Key Features

1. **Strict Admin Panel-First Draft-to-Publish Workflow**
   - Every create, update, and file upload saves strictly as a **Draft**.
   - Editing an already-published item updates only draft columns; the live site continues serving the immutable `published_snapshot` JSONB until the admin explicitly clicks **Publish**.
   - Uploaded files (`BYTEA` inside PostgreSQL) are stored with `is_published = FALSE` and served through `/api/files/[id]`, blocking anonymous access to unpublished certificates, mark sheets, photos, and resumes.

2. **Public Portfolio Sections**
   - **Hero / About**: Department, College, Diploma ECE Student status, profile photo, email, phone, bio, and graduation year.
   - **Certificates**: Grid gallery with location tags, issue dates, credential verification links, and inline image/PDF preview modal.
   - **Mark Sheets**: Dedicated semester-wise academic records showcase with SGPA/percentage and document viewer/download.
   - **Placement Status**: Shows Company Name and Role — **completely hidden** (including its navigation link) unless at least one placement record is published.
   - **Resumes**: Supports multiple resume files (PDF, DOC, DOCX) with primary badge, versioning, preview, and download.

3. **Live API Integrations**
   - **GitHub**: Server-side fetch of latest commit/activity timestamp using `GITHUB_USERNAME`, optional `GITHUB_DEFAULT_REPO`, and `GITHUB_TOKEN`.
   - **LinkedIn**: Live OAuth status when `LINKEDIN_ACCESS_TOKEN` is set, gracefully paired with published profile status fallback.
   - **SendGrid**: Contact form (`/api/contact`) stores inquiries in PostgreSQL and dispatches email notifications via SendGrid v3 REST API when configured.

4. **Security & Compliance**
   - Functional **Cookie Consent Banner** (`Accept Cookies`, `Essential Only`, `Manage Preferences`).
   - Passwords hashed with Node `crypto.scrypt` + random 16-byte salt.
   - Server-side sessions stored as SHA-256 hashes in PostgreSQL with `HttpOnly` + `SameSite=Lax` + `Secure` (production) cookies.
   - Same-origin CSRF checks, login rate limiting, magic-byte file upload sniffing (blocks disguised HTML/SVG payloads), parameterized SQL queries, and strict security headers.
   - API keys live exclusively in environment variables (`.env`), never hardcoded or shipped to the browser.

## Default Admin Login (Initial Seed)

On first boot, the idempotent bootstrap seeds the admin user defined by `ADMIN_USERNAME` and `ADMIN_PASSWORD`:

- **Username**: `Mayaandi`
- **Password**: `Mayaandi@2010` (change immediately via **Admin → Settings & Logs** or override `ADMIN_PASSWORD` in `.env` / Render before exposing publicly)

## Quick Start with Docker Compose

```bash
cp .env.example .env
# Edit .env with strong secrets and your API keys

docker compose up --build -d
```

- Public Portfolio: `http://localhost:3000`
- Admin Panel: `http://localhost:3000/admin`
- Health Check: `http://localhost:3000/api/health`

## Local Development (Without Docker for App)

1. Start PostgreSQL 13+ and set `DATABASE_URL` in `.env`.
2. Install dependencies & run database init:
   ```bash
   npm install
   npm run db:init
   npm run dev
   ```
3. Schema SQL is located at [db/schema.sql](db/schema.sql).

## Deployment on Render

See [DEPLOYMENT.md](DEPLOYMENT.md) for the complete Render Blueprint (`render.yaml`) setup, PostgreSQL connection wiring, environment secrets, and custom domain + TLS configuration.
