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
import {
  extractTextFromFile,
  parseCertificateDocument,
  parseMarkSheetDocument,
} from "@/lib/ocr-parser";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BATCH_FILES = 10;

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

  const targetType = String(formData.get("type") || "").trim();
  if (targetType !== "certificate" && targetType !== "marksheet") {
    return NextResponse.json(
      { error: "type must be 'certificate' or 'marksheet'." },
      { status: 400 },
    );
  }

  const files = formData
    .getAll("files")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);

  if (files.length === 0) {
    return NextResponse.json(
      { error: "Select at least one image or PDF file." },
      { status: 400 },
    );
  }

  if (files.length > MAX_BATCH_FILES) {
    return NextResponse.json(
      { error: `Maximum ${MAX_BATCH_FILES} files per batch upload.` },
      { status: 400 },
    );
  }

  const allowedMimes = ALLOWED_MIME_BY_CATEGORY[targetType];
  const results: Array<{
    fileName: string;
    ok: boolean;
    id?: string;
    error?: string;
    ocrSource?: string;
    ocrConfidence?: number | null;
    summary?: string;
    note?: string;
  }> = [];

  for (const file of files) {
    const safeName = sanitizeOriginalName(file.name);
    if (file.size > MAX_UPLOAD_BYTES) {
      results.push({
        fileName: safeName,
        ok: false,
        error: `Exceeds max upload size (${Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))} MB).`,
      });
      continue;
    }

    if (!allowedMimes.includes(file.type)) {
      results.push({
        fileName: safeName,
        ok: false,
        error: `Unsupported format (${file.type || "unknown"}). Use PNG, JPG, WebP, or PDF.`,
      });
      continue;
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!verifyMagicBytes(buffer, file.type)) {
      results.push({
        fileName: safeName,
        ok: false,
        error: "File content signature mismatch.",
      });
      continue;
    }

    try {
      const sha256 = sha256Buffer(buffer);
      // Always persist file strictly as DRAFT (is_published = FALSE).
      const fileRes = await query<{
        id: string;
        original_name: string;
        mime_type: string;
        byte_size: number;
        category: "certificate" | "marksheet";
        is_published: boolean;
        created_at: Date;
      }>(
        `INSERT INTO uploaded_files (
          original_name, mime_type, byte_size, category, data, sha256_hash, is_published, uploaded_by
        ) VALUES ($1, $2, $3, $4, $5, $6, FALSE, $7)
        RETURNING id, original_name, mime_type, byte_size, category, is_published, created_at`,
        [safeName, file.type, buffer.length, targetType, buffer, sha256, auth.admin.id],
      );
      const fileMeta = toFileMeta(fileRes.rows[0]);

      const extracted = await extractTextFromFile(buffer, file.type);

      if (targetType === "certificate") {
        const parsed = await parseCertificateDocument(extracted, safeName);
        const insertRes = await query<{ id: string }>(
          `INSERT INTO certificates (
             title, issuer, location, issue_date, credential_id, credential_url,
             description, institution_level, award_tier, category, tags,
             ocr_raw_text, ocr_confidence, ocr_source, file_id, sort_order,
             is_published, has_unpublished_changes, published_snapshot
           ) VALUES (
             $1,$2,$3,$4,$5,'',
             $6,$7,$8,$9,$10::jsonb,
             $11,$12,$13,$14,0,
             FALSE, TRUE, NULL
           ) RETURNING id`,
          [
            parsed.title,
            parsed.issuer,
            parsed.location,
            parsed.issue_date,
            parsed.credential_id,
            parsed.description,
            parsed.institution_level,
            parsed.award_tier,
            parsed.category,
            JSON.stringify(parsed.tags),
            parsed.ocr_raw_text,
            parsed.ocr_confidence,
            parsed.ocr_source,
            fileMeta.id,
          ],
        );
        const newId = insertRes.rows[0].id;
        await logAuditEvent({
          userId: auth.admin.id,
          action: "CREATE_DRAFT",
          entityType: "certificate",
          entityId: newId,
          summary: `OCR batch drafted certificate "${parsed.title}" (${parsed.institution_level}, ${parsed.award_tier}).`,
        });
        results.push({
          fileName: safeName,
          ok: true,
          id: newId,
          ocrSource: parsed.ocr_source,
          ocrConfidence: parsed.ocr_confidence,
          summary: `${parsed.title} · ${parsed.institution_level} · ${parsed.award_tier.replace("_", " ")}`,
          note: extracted.note,
        });
      } else {
        const parsed = await parseMarkSheetDocument(extracted, safeName);
        const insertRes = await query<{ id: string }>(
          `INSERT INTO mark_sheets (
             title, semester, academic_year, institution_level,
             sgpa, cgpa, percentage, total_marks, max_total_marks,
             subjects, auto_calculated, ocr_raw_text, ocr_confidence, ocr_source,
             remarks, file_id, sort_order,
             is_published, has_unpublished_changes, published_snapshot
           ) VALUES (
             $1,$2,$3,$4,
             $5,$6,$7,$8,$9,
             $10::jsonb,$11,$12,$13,$14,
             $15,$16,0,
             FALSE, TRUE, NULL
           ) RETURNING id`,
          [
            parsed.title,
            parsed.semester,
            parsed.academic_year,
            parsed.institution_level,
            parsed.sgpa,
            parsed.cgpa,
            parsed.percentage,
            parsed.total_marks,
            parsed.max_total_marks,
            JSON.stringify(parsed.subjects),
            parsed.auto_calculated,
            parsed.ocr_raw_text,
            parsed.ocr_confidence,
            parsed.ocr_source,
            parsed.remarks,
            fileMeta.id,
          ],
        );
        const newId = insertRes.rows[0].id;
        await logAuditEvent({
          userId: auth.admin.id,
          action: "CREATE_DRAFT",
          entityType: "mark_sheet",
          entityId: newId,
          summary: `OCR batch drafted mark sheet "${parsed.title}" (${parsed.subjects.length} subjects detected).`,
        });
        results.push({
          fileName: safeName,
          ok: true,
          id: newId,
          ocrSource: parsed.ocr_source,
          ocrConfidence: parsed.ocr_confidence,
          summary: `${parsed.semester} · ${parsed.subjects.length} subjects${parsed.percentage ? ` · ${parsed.percentage}` : ""}`,
          note: extracted.note,
        });
      }
    } catch (err) {
      console.error("OCR batch item failed:", err);
      results.push({
        fileName: safeName,
        ok: false,
        error: err instanceof Error ? err.message : "Processing failed.",
      });
    }
  }

  return NextResponse.json({
    total: results.length,
    succeeded: results.filter((r) => r.ok).length,
    results,
  });
}
