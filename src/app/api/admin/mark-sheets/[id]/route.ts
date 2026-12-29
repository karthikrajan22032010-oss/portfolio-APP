import { NextResponse, type NextRequest } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { query, withTransaction } from "@/lib/db";
import { syncFilePublicationFlags } from "@/lib/files";
import { calculateMarkSheetTotals } from "@/lib/ocr-parser";
import { getFileMetaMap } from "@/lib/portfolio";
import type { MarkSheetData, MarkSheetSubject } from "@/lib/types";
import {
  isValidUuid,
  markSheetSchema,
  publishActionSchema,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin(request, { checkOrigin: true });
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid mark sheet ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = markSheetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid mark sheet data." },
      { status: 400 },
    );
  }

  const d = parsed.data;
  const calc = calculateMarkSheetTotals(d.subjects);
  const totalMarks = d.total_marks ?? calc.total_marks;
  const maxTotalMarks = d.max_total_marks ?? calc.max_total_marks;
  const percentage = d.percentage || calc.percentage;
  const sgpa = d.sgpa || calc.sgpa;
  const autoCalculated =
    d.auto_calculated ||
    Boolean(!d.percentage && calc.percentage) ||
    Boolean(d.total_marks == null && calc.total_marks != null);

  const res = await query<Record<string, unknown>>(
    `UPDATE mark_sheets SET
       title = $1, semester = $2, academic_year = $3, institution_level = $4,
       sgpa = $5, cgpa = $6, percentage = $7,
       total_marks = $8, max_total_marks = $9, subjects = $10::jsonb, auto_calculated = $11,
       remarks = $12, file_id = $13, sort_order = $14,
       has_unpublished_changes = TRUE, updated_at = NOW()
     WHERE id = $15 RETURNING *`,
    [
      d.title,
      d.semester,
      d.academic_year,
      d.institution_level,
      sgpa,
      d.cgpa,
      percentage,
      totalMarks,
      maxTotalMarks,
      JSON.stringify(d.subjects),
      autoCalculated,
      d.remarks,
      d.file_id,
      d.sort_order,
      id,
    ],
  );

  const row = res.rows[0];
  if (!row) {
    return NextResponse.json({ error: "Mark sheet not found." }, { status: 404 });
  }

  await logAuditEvent({
    userId: auth.admin.id,
    action: "UPDATE_DRAFT",
    entityType: "mark_sheet",
    entityId: id,
    summary: `Saved draft edits for mark sheet "${d.title}".`,
  });

  const fileMap = await getFileMetaMap([(row.file_id as string | null) ?? null]);
  return NextResponse.json({
    item: {
      ...row,
      total_marks: row.total_marks != null ? Number(row.total_marks) : null,
      max_total_marks: row.max_total_marks != null ? Number(row.max_total_marks) : null,
      subjects: Array.isArray(row.subjects) ? row.subjects : [],
      ocr_confidence: row.ocr_confidence != null ? Number(row.ocr_confidence) : null,
      published_at: row.published_at ? (row.published_at as Date).toISOString() : null,
      created_at: (row.created_at as Date).toISOString(),
      updated_at: (row.updated_at as Date).toISOString(),
      file: row.file_id ? fileMap.get(row.file_id as string) ?? null : null,
    },
  });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin(request, { checkOrigin: true });
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid mark sheet ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = publishActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  }

  const { action } = parsed.data;
  let updatedRow: Record<string, unknown> | null = null;
  let errorStatus: number | null = null;
  let errorMessage = "";

  await withTransaction(async (client) => {
    const existing = await client.query(
      "SELECT * FROM mark_sheets WHERE id = $1 FOR UPDATE",
      [id],
    );
    const row = existing.rows[0];
    if (!row) {
      errorStatus = 404;
      errorMessage = "Mark sheet not found.";
      return;
    }

    if (action === "publish") {
      const snapshot: MarkSheetData = {
        title: row.title,
        semester: row.semester,
        academic_year: row.academic_year,
        institution_level: row.institution_level ?? "college",
        sgpa: row.sgpa,
        cgpa: row.cgpa ?? "",
        percentage: row.percentage,
        total_marks: row.total_marks != null ? Number(row.total_marks) : null,
        max_total_marks: row.max_total_marks != null ? Number(row.max_total_marks) : null,
        subjects: Array.isArray(row.subjects) ? (row.subjects as MarkSheetSubject[]) : [],
        auto_calculated: Boolean(row.auto_calculated),
        ocr_raw_text: "",
        ocr_confidence: row.ocr_confidence != null ? Number(row.ocr_confidence) : null,
        ocr_source: row.ocr_source ?? "manual",
        remarks: row.remarks,
        file_id: row.file_id,
        sort_order: row.sort_order,
      };
      const res = await client.query(
        `UPDATE mark_sheets SET
           is_published = TRUE, has_unpublished_changes = FALSE,
           published_snapshot = $1::jsonb, published_at = NOW(), updated_at = NOW()
         WHERE id = $2 RETURNING *`,
        [JSON.stringify(snapshot), id],
      );
      updatedRow = res.rows[0];
      await syncFilePublicationFlags(client);
    } else if (action === "unpublish") {
      const res = await client.query(
        `UPDATE mark_sheets SET
           is_published = FALSE, has_unpublished_changes = TRUE,
           published_snapshot = NULL, updated_at = NOW()
         WHERE id = $1 RETURNING *`,
        [id],
      );
      updatedRow = res.rows[0];
      await syncFilePublicationFlags(client);
    } else {
      const snap = row.published_snapshot as Partial<MarkSheetData> | null;
      if (!row.is_published || !snap) {
        errorStatus = 400;
        errorMessage = "No published version to restore.";
        return;
      }
      const res = await client.query(
        `UPDATE mark_sheets SET
           title = $1, semester = $2, academic_year = $3, institution_level = $4,
           sgpa = $5, cgpa = $6, percentage = $7,
           total_marks = $8, max_total_marks = $9, subjects = $10::jsonb,
           auto_calculated = $11, remarks = $12, file_id = $13, sort_order = $14,
           has_unpublished_changes = FALSE, updated_at = NOW()
         WHERE id = $15 RETURNING *`,
        [
          snap.title ?? "",
          snap.semester ?? "",
          snap.academic_year ?? "",
          snap.institution_level ?? "college",
          snap.sgpa ?? "",
          snap.cgpa ?? "",
          snap.percentage ?? "",
          snap.total_marks ?? null,
          snap.max_total_marks ?? null,
          JSON.stringify(Array.isArray(snap.subjects) ? snap.subjects : []),
          Boolean(snap.auto_calculated),
          snap.remarks ?? "",
          snap.file_id ?? null,
          snap.sort_order ?? 0,
          id,
        ],
      );
      updatedRow = res.rows[0];
      await syncFilePublicationFlags(client);
    }
  });

  if (errorStatus) {
    return NextResponse.json({ error: errorMessage }, { status: errorStatus });
  }

  const r = updatedRow!;
  await logAuditEvent({
    userId: auth.admin.id,
    action:
      action === "publish"
        ? "PUBLISH"
        : action === "unpublish"
          ? "UNPUBLISH"
          : "DISCARD_DRAFT",
    entityType: "mark_sheet",
    entityId: id,
    summary: `${action.toUpperCase()} mark sheet "${String(r.title)}".`,
  });

  const fileMap = await getFileMetaMap([r.file_id as string | null]);
  return NextResponse.json({
    item: {
      ...r,
      total_marks: r.total_marks != null ? Number(r.total_marks) : null,
      max_total_marks: r.max_total_marks != null ? Number(r.max_total_marks) : null,
      subjects: Array.isArray(r.subjects) ? r.subjects : [],
      ocr_confidence: r.ocr_confidence != null ? Number(r.ocr_confidence) : null,
      published_at: r.published_at ? (r.published_at as Date).toISOString() : null,
      created_at: (r.created_at as Date).toISOString(),
      updated_at: (r.updated_at as Date).toISOString(),
      file: r.file_id ? fileMap.get(r.file_id as string) ?? null : null,
    },
  });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin(request, { checkOrigin: true });
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid mark sheet ID." }, { status: 400 });
  }

  let deletedTitle: string | null = null;
  await withTransaction(async (client) => {
    const res = await client.query(
      "DELETE FROM mark_sheets WHERE id = $1 RETURNING title",
      [id],
    );
    if (res.rowCount && res.rowCount > 0) {
      deletedTitle = res.rows[0].title;
      await syncFilePublicationFlags(client);
    }
  });

  if (!deletedTitle) {
    return NextResponse.json({ error: "Mark sheet not found." }, { status: 404 });
  }

  await logAuditEvent({
    userId: auth.admin.id,
    action: "DELETE",
    entityType: "mark_sheet",
    entityId: id,
    summary: `Deleted mark sheet "${deletedTitle}".`,
  });

  return NextResponse.json({ ok: true });
}
