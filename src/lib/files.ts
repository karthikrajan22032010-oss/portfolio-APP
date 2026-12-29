import type { PoolClient } from "pg";
import type { FileCategory, FileMeta } from "@/lib/types";

const MAX_UPLOAD_MB = Math.max(1, Number(process.env.MAX_UPLOAD_MB || "10"));
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;

export const ALLOWED_MIME_BY_CATEGORY: Record<FileCategory, string[]> = {
  profile: ["image/png", "image/jpeg", "image/webp"],
  public_logo: ["image/png", "image/jpeg", "image/webp"],
  admin_logo: ["image/png", "image/jpeg", "image/webp"],
  background: ["image/png", "image/jpeg", "image/webp"],
  certificate: ["image/png", "image/jpeg", "image/webp", "application/pdf"],
  marksheet: ["image/png", "image/jpeg", "image/webp", "application/pdf"],
  resume: [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/msword",
  ],
};

export function sanitizeOriginalName(name: string): string {
  const base = name.replace(/[/\\]/g, "_").replace(/[^\w.\- ()]/g, "_").trim();
  const collapsed = base.replace(/\s+/g, " ").slice(0, 140);
  return collapsed || "uploaded-file";
}

export function verifyMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 4) return false;

  if (mimeType === "image/png") {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }

  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimeType === "image/webp") {
    return (
      buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP"
    );
  }

  if (mimeType === "application/pdf") {
    return buffer.toString("ascii", 0, 5) === "%PDF-";
  }

  if (
    mimeType ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return (
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      buffer[2] === 0x03 &&
      buffer[3] === 0x04
    );
  }

  if (mimeType === "application/msword") {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0xd0 &&
      buffer[1] === 0xcf &&
      buffer[2] === 0x11 &&
      buffer[3] === 0xe0
    );
  }

  return false;
}

export function toFileMeta(row: {
  id: string;
  original_name: string;
  mime_type: string;
  byte_size: number;
  category: FileCategory;
  is_published: boolean;
  created_at: string | Date;
}): FileMeta {
  return {
    id: row.id,
    original_name: row.original_name,
    mime_type: row.mime_type,
    byte_size: Number(row.byte_size),
    category: row.category,
    is_published: Boolean(row.is_published),
    created_at:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
    url: `/api/files/${row.id}`,
    download_url: `/api/files/${row.id}?download=1`,
  };
}

/**
 * Recomputes uploaded_files.is_published strictly from active published_snapshot
 * references across all entities (including dual brand logos & background image).
 */
export async function syncFilePublicationFlags(client: PoolClient): Promise<void> {
  await client.query(`
    WITH published_ids AS (
      SELECT NULLIF(published_snapshot->>'profile_file_id', '')::uuid AS fid
      FROM site_profile
      WHERE is_published = TRUE AND published_snapshot IS NOT NULL
      UNION
      SELECT NULLIF(published_snapshot->>'public_logo_file_id', '')::uuid AS fid
      FROM site_settings
      WHERE is_published = TRUE AND published_snapshot IS NOT NULL
      UNION
      SELECT NULLIF(published_snapshot->>'admin_logo_file_id', '')::uuid AS fid
      FROM site_settings
      WHERE is_published = TRUE AND published_snapshot IS NOT NULL
      UNION
      SELECT NULLIF(published_snapshot->>'background_file_id', '')::uuid AS fid
      FROM site_settings
      WHERE is_published = TRUE AND published_snapshot IS NOT NULL
      UNION
      SELECT NULLIF(published_snapshot->>'file_id', '')::uuid AS fid
      FROM certificates
      WHERE is_published = TRUE AND published_snapshot IS NOT NULL
      UNION
      SELECT NULLIF(published_snapshot->>'file_id', '')::uuid AS fid
      FROM mark_sheets
      WHERE is_published = TRUE AND published_snapshot IS NOT NULL
      UNION
      SELECT NULLIF(published_snapshot->>'file_id', '')::uuid AS fid
      FROM resumes
      WHERE is_published = TRUE AND published_snapshot IS NOT NULL
    )
    UPDATE uploaded_files f
    SET is_published = EXISTS (
      SELECT 1 FROM published_ids p WHERE p.fid = f.id
    )
  `);
}
