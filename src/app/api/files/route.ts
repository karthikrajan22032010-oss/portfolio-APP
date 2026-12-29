import { NextResponse, type NextRequest } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { sha256Buffer } from "@/lib/crypto";
import { query } from "@/lib/db";
import {
  ALLOWED_MIME_BY_CATEGORY,
  MAX_UPLOAD_BYTES,
  sanitizeOriginalName,
  toFileMeta,
  verifyMagicBytes,
} from "@/lib/files";
import type { FileCategory } from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID_CATEGORIES = new Set<FileCategory>([
  "profile",
  "certificate",
  "marksheet",
  "resume",
  "public_logo",
  "admin_logo",
  "background",
]);

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request, { checkOrigin: true });
  if (auth.errorResponse) return auth.errorResponse;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data upload." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  const rawCategory = String(formData.get("category") || "").trim() as FileCategory;

  if (!VALID_CATEGORIES.has(rawCategory)) {
    return NextResponse.json(
      { error: "Invalid file category." },
      { status: 400 },
    );
  }

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { error: "Please select a non-empty file." },
      { status: 400 },
    );
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      {
        error: `File exceeds maximum allowed size (${Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))} MB).`,
      },
      { status: 413 },
    );
  }

  const allowedMimes = ALLOWED_MIME_BY_CATEGORY[rawCategory];
  if (!allowedMimes.includes(file.type)) {
    return NextResponse.json(
      {
        error: `Unsupported file type "${file.type || "unknown"}" for ${rawCategory}. Allowed: ${allowedMimes.join(", ")}`,
      },
      { status: 415 },
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!verifyMagicBytes(buffer, file.type)) {
    return NextResponse.json(
      { error: "File content signature does not match its declared MIME type." },
      { status: 415 },
    );
  }

  const safeName = sanitizeOriginalName(file.name);
  const sha256 = sha256Buffer(buffer);

  // Uploaded files ALWAYS save with is_published = FALSE until the linked record is published.
  const insertRes = await query<{
    id: string;
    original_name: string;
    mime_type: string;
    byte_size: number;
    category: FileCategory;
    is_published: boolean;
    created_at: Date;
  }>(
    `INSERT INTO uploaded_files (
      original_name, mime_type, byte_size, category, data, sha256_hash, is_published, uploaded_by
    ) VALUES ($1, $2, $3, $4, $5, $6, FALSE, $7)
    RETURNING id, original_name, mime_type, byte_size, category, is_published, created_at`,
    [safeName, file.type, buffer.length, rawCategory, buffer, sha256, auth.admin.id],
  );

  const meta = toFileMeta(insertRes.rows[0]);

  await logAuditEvent({
    userId: auth.admin.id,
    action: "UPLOAD",
    entityType: `file:${rawCategory}`,
    entityId: meta.id,
    summary: `Uploaded draft file "${safeName}" (${meta.byte_size} bytes).`,
  });

  return NextResponse.json({ file: meta }, { status: 201 });
}
