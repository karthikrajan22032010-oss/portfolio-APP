# ECE Student Portfolio — Admin Panel-First Full-Stack App

A production-ready, containerized portfolio application for an **Electronics and Communication Engineering (ECE)** Diploma student built with **Next.js (App Router)**, **PostgreSQL**, **Three.js**, **Tesseract.js OCR**, **Docker**, and **Render Blueprint**.

## Key Features

1. **Strict Admin Panel-First Draft-to-Publish Workflow**
   - Every create, update, theme change, logo upload, and OCR batch scan saves strictly as a **Draft**.
   - Editing an already-published item updates only draft columns; the live site continues serving the immutable `published_snapshot` JSONB until the admin explicitly clicks **Publish**.
   - Uploaded files (`BYTEA` inside PostgreSQL) are stored with `is_published = FALSE` and served through `/api/files/[id]`, blocking anonymous access to unpublished files.

2. **Dual Brand Logos (Admin vs. Public Site)**
   - Built-in crisp SVGs at `public/branding/public-logo.svg` (ECE circuit/oscilloscope mark) and `public/branding/admin-logo.svg` (control-plane shield-lock emblem).
   - Replace either logo from **Admin → Brand & Theme** (PNG, JPG, or WebP); automatically wired into Navbar, Footer, Favicon (`/icon`), OpenGraph preview card, Admin sidebar, and Admin login screen once published.

3. **Live Admin-Controlled Theme & Background Engine**
   - **Admin → Brand & Theme** provides 5 one-click preset themes (`Oscilloscope Lab`, `Copper PCB Slate`, `Silicon Blueprint`, `Warm Ceramic`, `Signal Violet`) plus custom color pickers.
   - Full-page background modes: `pcb_grid`, `solid`, `gradient`, or uploaded `image` (with live **opacity** & **blur** controls).
   - Draft changes never leak publicly until you click **Publish Theme & Logos**.

4. **Professional 3D Portfolio Animations**
   - Interactive **Three.js** 3D PCB / Microcontroller IC & oscillating RF ring showcase in the Hero section (pointer parallax, GPU disposal, `IntersectionObserver` pause, `visibilitychange` pause, mobile DPR capping, and static SVG fallback under `prefers-reduced-motion`).
   - Subtle GPU-composited **3D card tilt** (`TiltCard`) and smooth scroll-reveal transitions (`RevealSection`).

5. **Zero-Manual-Entry OCR Pipeline (Certificates & Mark Sheets)**
   - Multi-file batch upload (up to 10 files) + mobile camera capture (`POST /api/admin/ocr/batch`) accepting PNG, JPG, WebP, and PDF.
   - Extracts PDF text via `pdf-parse` and runs `tesseract.js` OCR on image scans (using writable `/tmp/tesseract-cache` for Docker/Render).
   - Optional OpenAI-compatible AI refinement via `OCR_LLM_API_URL`, `OCR_LLM_API_KEY`, and `OCR_LLM_MODEL` in `.env`.
   - **Mark Sheets**: auto-extracts subjects, calculates `total_marks`, `max_total_marks`, `percentage`, and `SGPA` with interactive subject review/override table before publishing.
   - **Certificates**: auto-classifies **Timeline (Date-wise)**, **School vs. College vs. External**, **First Prize / Awards** (sub-grouped into **College First Prize** and **School First Prize**), categories, and filterable tags.

6. **Dynamic OpenGraph, Twitter Cards & Shareable Links**
   - Dynamic `opengraph-image.tsx`, `twitter-image.tsx`, `icon.tsx`, and `generateMetadata()` in `src/app/layout.tsx` (strictly reading published snapshots).
   - Shareable certificate permalinks at `/certificates/[id]` with per-certificate social unfurling cards (drafts return `404`).
   - Crisp platform icon badges on GitHub, LinkedIn, Email, and verification links.

7. **Security & Compliance**
   - Functional **Cookie Consent Banner** (`Accept Cookies`, `Essential Only`, `Manage Preferences`).
   - `scrypt` password hashing with random 16-byte salts, SHA-256 hashed PostgreSQL sessions (`HttpOnly`, `SameSite=Lax`, `Secure` when `COOKIE_SECURE=true`), same-origin CSRF checks, login rate limiting, magic-byte file sniffing, and parameterized SQL.

## Database & Migrations

- Full schema: [db/schema.sql](db/schema.sql)
- Idempotent upgrade migration: [db/migrations/002_enhancements.sql](db/migrations/002_enhancements.sql) (automatically applied on server boot via [src/lib/bootstrap.ts](src/lib/bootstrap.ts) and via `npm run db:init`).

## Quick Start with Docker Compose

```bash
cp .env.example .env
# Edit .env with strong secrets and optional API keys
docker compose up --build -d
```

- Public Portfolio: `http://localhost:3000`
- Admin Panel: `http://localhost:3000/admin` (initial seed: `Mayaandi` / `Mayaandi@2010` — rotate immediately in **Settings & Logs**)
- Health Check: `http://localhost:3000/api/health`

## Deployment on Render

See [DEPLOYMENT.md](DEPLOYMENT.md) and [render.yaml](render.yaml) for managed PostgreSQL 16/18 + Docker web service deployment, environment variables, and custom domain + TLS setup.
