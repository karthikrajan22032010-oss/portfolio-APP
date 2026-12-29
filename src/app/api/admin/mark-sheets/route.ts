import { NextResponse, type NextRequest } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { calculateMarkSheetTotals } from "@/lib/ocr-parser";
import { getFileMetaMap } from "@/lib/portfolio";
import type { FileMeta, MarkSheetData, MarkSheetRecord, MarkSheetSubject } from "@/lib/types";
import { markSheetSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

function mapMarkSheetRow(
  r: Record<string, unknown>,
  fileMap: Map<string, FileMeta>,
): MarkSheetRecord {
  const fileId = (r.file_id as string | null) ?? null;
  return {
    id: String(r.id),
    title: String(r.title ?? ""),
    semester: String(r.semester ?? ""),
    academic_year: String(r.academic_year ?? ""),
    institution_level: (r.institution_level as MarkSheetData["institution_level"]) ?? "college",
    sgpa: String(r.sgpa ?? ""),
    cgpa: String(r.cgpa ?? ""),
    percentage: String(r.percentage ?? ""),
    total_marks: r.total_marks != null ? Number(r.total_marks) : null,
    max_total_marks: r.max_total_marks != null ? Number(r.max_total_marks) : null,
    subjects: Array.isArray(r.subjects) ? (r.subjects as MarkSheetSubject[]) : [],
    auto_calculated: Boolean(r.auto_calculated),
    ocr_raw_text: String(r.ocr_raw_text ?? ""),
    ocr_confidence: r.ocr_confidence != null ? Number(r.ocr_confidence) : null,
    ocr_source: String(r.ocr_source ?? "manual"),
    remarks: String(r.remarks ?? ""),
    file_id: fileId,
    sort_order: Number(r.sort_order ?? 0),
    is_published: Boolean(r.is_published),
    has_unpublished_changes: Boolean(r.has_unpublished_changes),
    published_snapshot: (r.published_snapshot as MarkSheetData | null) ?? null,
    published_at: r.published_at ? (r.published_at as Date).toISOString() : null,
    created_at: (r.created_at as Date).toISOString(),
    updated_at: (r.updated_at as Date).toISOString(),
    file: fileId ? fileMap.get(fileId) ?? null : null,
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (auth.errorResponse) return auth.errorResponse;

  const res = await query<Record<string, unknown>>(
    "SELECT * FROM mark_sheets ORDER BY sort_order ASC, created_at DESC",
  );

  const fileMap = await getFileMetaMap(
    res.rows.map((r) => (r.file_id as string | null) ?? null),
  );
  return NextResponse.json({ items: res.rows.map((r) => mapMarkSheetRow(r, fileMap)) });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request, { checkOrigin: true });
  if (auth.errorResponse) return auth.errorResponse;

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
    `INSERT INTO mark_sheets (
       title, semester, academic_year, institution_level, sgpa, cgpa, percentage,
       total_marks, max_total_marks, subjects, auto_calculated,
       ocr_raw_text, ocr_confidence, ocr_source, remarks, file_id, sort_order,
       is_published, has_unpublished_changes, published_snapshot
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13,$14,$15,$16,$17, FALSE, TRUE, NULL)
     RETURNING *`,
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
      d.ocr_raw_text,
      d.ocr_confidence,
      d.ocr_source,
      d.remarks,
      d.file_id,
      d.sort_order,
    ],
  );

  const row = res.rows[0];
  await logAuditEvent({
    userId: auth.admin.id,
    action: "CREATE_DRAFT",
    entityType: "mark_sheet",
    entityId: String(row.id),
    summary: `Created draft mark sheet "${d.title}" (${d.semester}).`,
  });

  const fileMap = await getFileMetaMap([(row.file_id as string | null) ?? null]);
  return NextResponse.json(
    { item: mapMarkSheetRow(row, fileMap) },
    { status: 201 },
  );
}
