-- =============================================================================
-- Migration 002: Dual Brand Logos, Theme & Background Studio, OCR Pipeline
-- Safe & idempotent — can be run multiple times on existing PostgreSQL 13+ DBs.
-- =============================================================================

-- 1. Expand uploaded_files.category CHECK constraint for logos & backgrounds
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_name = 'uploaded_files'
      AND constraint_type = 'CHECK'
      AND constraint_name = 'uploaded_files_category_check'
  ) THEN
    ALTER TABLE uploaded_files DROP CONSTRAINT uploaded_files_category_check;
  END IF;
END $$;

ALTER TABLE uploaded_files
  ADD CONSTRAINT uploaded_files_category_check
  CHECK (category IN ('profile', 'certificate', 'marksheet', 'resume', 'public_logo', 'admin_logo', 'background'));

-- 2. Brand Logos, Theme Tokens, Background Engine & 3D Settings (Singleton row id = 1)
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

-- 3. Upgrade certificates with auto-classification & OCR metadata
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS institution_level TEXT NOT NULL DEFAULT 'college';
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS award_tier TEXT NOT NULL DEFAULT 'participation';
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'General';
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS tags JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS ocr_raw_text TEXT NOT NULL DEFAULT '';
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS ocr_confidence NUMERIC(5,2);
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS ocr_source TEXT NOT NULL DEFAULT 'manual';

-- 4. Upgrade mark_sheets with subjects array, totals, CGPA & OCR metadata
ALTER TABLE mark_sheets ADD COLUMN IF NOT EXISTS institution_level TEXT NOT NULL DEFAULT 'college';
ALTER TABLE mark_sheets ADD COLUMN IF NOT EXISTS subjects JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE mark_sheets ADD COLUMN IF NOT EXISTS total_marks NUMERIC(8,2);
ALTER TABLE mark_sheets ADD COLUMN IF NOT EXISTS max_total_marks NUMERIC(8,2);
ALTER TABLE mark_sheets ADD COLUMN IF NOT EXISTS cgpa TEXT NOT NULL DEFAULT '';
ALTER TABLE mark_sheets ADD COLUMN IF NOT EXISTS auto_calculated BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE mark_sheets ADD COLUMN IF NOT EXISTS ocr_raw_text TEXT NOT NULL DEFAULT '';
ALTER TABLE mark_sheets ADD COLUMN IF NOT EXISTS ocr_confidence NUMERIC(5,2);
ALTER TABLE mark_sheets ADD COLUMN IF NOT EXISTS ocr_source TEXT NOT NULL DEFAULT 'manual';
