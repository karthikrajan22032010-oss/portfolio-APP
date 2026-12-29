-- =============================================================================
-- ECE Diploma Student Portfolio - PostgreSQL Schema
-- Admin Panel-First with strict Draft-to-Publish snapshot isolation.
-- Compatible with PostgreSQL 13+ (uses built-in gen_random_uuid()).
-- =============================================================================

-- 1. Admin Users
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Server-side Sessions (only SHA-256 hash of cookie token is stored)
CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  user_agent TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

-- 3. Uploaded Files (stored in PostgreSQL BYTEA so uploads survive ephemeral container disks
--    and draft files are strictly access-controlled via /api/files/[id])
CREATE TABLE IF NOT EXISTS uploaded_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL CHECK (byte_size > 0),
  category TEXT NOT NULL CHECK (category IN ('profile', 'certificate', 'marksheet', 'resume', 'public_logo', 'admin_logo', 'background')),
  data BYTEA NOT NULL,
  sha256_hash TEXT NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_uploaded_files_category ON uploaded_files(category);
CREATE INDEX IF NOT EXISTS idx_uploaded_files_published ON uploaded_files(is_published);

-- 4. Site Profile / Hero & About (Singleton row id = 1)
CREATE TABLE IF NOT EXISTS site_profile (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  full_name TEXT NOT NULL DEFAULT '',
  headline TEXT NOT NULL DEFAULT '',
  department TEXT NOT NULL DEFAULT 'Electronics and Communication Engineering',
  college TEXT NOT NULL DEFAULT '',
  status_label TEXT NOT NULL DEFAULT 'Diploma ECE Student',
  graduation_year TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  profile_file_id UUID REFERENCES uploaded_files(id) ON DELETE SET NULL,
  github_username TEXT NOT NULL DEFAULT '',
  linkedin_url TEXT NOT NULL DEFAULT '',
  linkedin_status TEXT NOT NULL DEFAULT '',
  linkedin_headline TEXT NOT NULL DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  has_unpublished_changes BOOLEAN NOT NULL DEFAULT TRUE,
  published_snapshot JSONB,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Dual Brand Logos, Theme & Background Engine, 3D Controls (Singleton row id = 1)
CREATE TABLE IF NOT EXISTS site_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  public_logo_file_id UUID REFERENCES uploaded_files(id) ON DELETE SET NULL,
  admin_logo_file_id UUID REFERENCES uploaded_files(id) ON DELETE SET NULL,
  theme_preset TEXT NOT NULL DEFAULT 'oscilloscope-lab',
  primary_color TEXT NOT NULL DEFAULT '#0f766e',
  accent_color TEXT NOT NULL DEFAULT '#b45309',
  canvas_color TEXT NOT NULL DEFAULT '#f8faf9',
  surface_color TEXT NOT NULL DEFAULT '#ffffff',
  text_color TEXT NOT NULL DEFAULT '#0f172a',
  muted_text_color TEXT NOT NULL DEFAULT '#475569',
  background_mode TEXT NOT NULL DEFAULT 'pcb_grid'
    CHECK (background_mode IN ('solid', 'gradient', 'pcb_grid', 'image')),
  gradient_from TEXT NOT NULL DEFAULT '#f0fdfa',
  gradient_to TEXT NOT NULL DEFAULT '#f8fafc',
  gradient_angle INTEGER NOT NULL DEFAULT 135,
  background_file_id UUID REFERENCES uploaded_files(id) ON DELETE SET NULL,
  background_opacity INTEGER NOT NULL DEFAULT 25 CHECK (background_opacity BETWEEN 0 AND 100),
  background_blur INTEGER NOT NULL DEFAULT 4 CHECK (background_blur BETWEEN 0 AND 24),
  enable_3d BOOLEAN NOT NULL DEFAULT TRUE,
  animation_intensity TEXT NOT NULL DEFAULT 'balanced'
    CHECK (animation_intensity IN ('minimal', 'subtle', 'balanced')),
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  has_unpublished_changes BOOLEAN NOT NULL DEFAULT TRUE,
  published_snapshot JSONB,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Certificates (with location tags, auto-classification & OCR metadata)
CREATE TABLE IF NOT EXISTS certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  issuer TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  issue_date DATE,
  credential_id TEXT NOT NULL DEFAULT '',
  credential_url TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  institution_level TEXT NOT NULL DEFAULT 'college',
  award_tier TEXT NOT NULL DEFAULT 'participation',
  category TEXT NOT NULL DEFAULT 'General',
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  ocr_raw_text TEXT NOT NULL DEFAULT '',
  ocr_confidence NUMERIC(5,2),
  ocr_source TEXT NOT NULL DEFAULT 'manual',
  file_id UUID REFERENCES uploaded_files(id) ON DELETE SET NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  has_unpublished_changes BOOLEAN NOT NULL DEFAULT TRUE,
  published_snapshot JSONB,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_certificates_published ON certificates(is_published);
CREATE INDEX IF NOT EXISTS idx_certificates_sort ON certificates(sort_order ASC, created_at DESC);

-- 7. College / School Mark Sheets (with subjects JSONB, auto-totals & OCR metadata)
CREATE TABLE IF NOT EXISTS mark_sheets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  semester TEXT NOT NULL,
  academic_year TEXT NOT NULL DEFAULT '',
  institution_level TEXT NOT NULL DEFAULT 'college',
  sgpa TEXT NOT NULL DEFAULT '',
  cgpa TEXT NOT NULL DEFAULT '',
  percentage TEXT NOT NULL DEFAULT '',
  total_marks NUMERIC(8,2),
  max_total_marks NUMERIC(8,2),
  subjects JSONB NOT NULL DEFAULT '[]'::jsonb,
  auto_calculated BOOLEAN NOT NULL DEFAULT FALSE,
  ocr_raw_text TEXT NOT NULL DEFAULT '',
  ocr_confidence NUMERIC(5,2),
  ocr_source TEXT NOT NULL DEFAULT 'manual',
  remarks TEXT NOT NULL DEFAULT '',
  file_id UUID REFERENCES uploaded_files(id) ON DELETE SET NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  has_unpublished_changes BOOLEAN NOT NULL DEFAULT TRUE,
  published_snapshot JSONB,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_mark_sheets_published ON mark_sheets(is_published);
CREATE INDEX IF NOT EXISTS idx_mark_sheets_sort ON mark_sheets(sort_order ASC, created_at DESC);

-- 8. Placement Details (public section stays completely hidden unless at least 1 row is published)
CREATE TABLE IF NOT EXISTS placements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name TEXT NOT NULL,
  role TEXT NOT NULL,
  package_lpa TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  placement_date DATE,
  employment_type TEXT NOT NULL DEFAULT 'Full-Time',
  status_note TEXT NOT NULL DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  has_unpublished_changes BOOLEAN NOT NULL DEFAULT TRUE,
  published_snapshot JSONB,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_placements_published ON placements(is_published);

-- 9. Resumes (multiple files supported)
CREATE TABLE IF NOT EXISTS resumes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  version_label TEXT NOT NULL DEFAULT 'v1.0',
  summary TEXT NOT NULL DEFAULT '',
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  file_id UUID REFERENCES uploaded_files(id) ON DELETE SET NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  has_unpublished_changes BOOLEAN NOT NULL DEFAULT TRUE,
  published_snapshot JSONB,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_resumes_published ON resumes(is_published);
CREATE INDEX IF NOT EXISTS idx_resumes_sort ON resumes(is_primary DESC, sort_order ASC, created_at DESC);

-- 10. Contact Form Messages (stored regardless of SendGrid status)
CREATE TABLE IF NOT EXISTS contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_name TEXT NOT NULL,
  sender_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  email_sent BOOLEAN NOT NULL DEFAULT FALSE,
  delivery_status TEXT NOT NULL DEFAULT 'stored_only',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_contact_messages_created ON contact_messages(created_at DESC);

-- 11. Admin Audit Log (tracks every login, draft save, upload, publish, unpublish, delete)
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);
