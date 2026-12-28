import { NextResponse, type NextRequest } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { getFileMetaMap } from "@/lib/portfolio";
import type { MarkSheetData, MarkSheetRecord } from "@/lib/types";
import { markSheetSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (auth.errorResponse) return auth.errorResponse;

  const res = await query<{
    id: string;
    title: string;
    semester: string;
    academic_year: string;
    sgpa: string;
    percentage: string;
    remarks: string;
    file_id: string | null;
    sort_order: number;
    is_published: boolean;
    has_unpublished_changes: boolean;
    published_snapshot: MarkSheetData | null;
    published_at: Date | null;
    created_at: Date;
    updated_at: Date;
  }>("SELECT * FROM mark_sheets ORDER BY sort_order ASC, created_at DESC");

  const fileMap = await getFileMetaMap(res.rows.map((r) => r.file_id));
  const items: MarkSheetRecord[] = res.rows.map((r) => ({
    ...r,
    published_at: r.published_at?.toISOString() ?? null,
    created_at: r.created_at.toISOString(),
    updated_at: r.updated_at.toISOString(),
    file: r.file_id ? fileMap.get(r.file_id) ?? null : null,
  }));

  return NextResponse.json({ items });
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
  const res = await query(
    `INSERT INTO mark_sheets (
       title, semester, academic_year, sgpa, percentage, remarks, file_id, sort_order,
       is_published, has_unpublished_changes, published_snapshot
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8, FALSE, TRUE, NULL)
     RETURNING *`,
    [
      d.title,
      d.semester,
      d.academic_year,
      d.sgpa,
      d.percentage,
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
    entityId: row.id,
    summary: `Created draft mark sheet "${d.title}" (${d.semester}).`,
  });

  const fileMap = await getFileMetaMap([row.file_id]);
  return NextResponse.json(
    {
      item: {
        ...row,
        published_at: null,
        created_at: row.created_at.toISOString(),
        updated_at: row.updated_at.toISOString(),
        file: row.file_id ? fileMap.get(row.file_id) ?? null : null,
      },
    },
    { status: 201 },
  );
}
