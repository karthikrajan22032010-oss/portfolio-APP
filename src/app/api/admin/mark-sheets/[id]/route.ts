import { NextResponse, type NextRequest } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { query, withTransaction } from "@/lib/db";
import { syncFilePublicationFlags } from "@/lib/files";
import { getFileMetaMap } from "@/lib/portfolio";
import type { MarkSheetData } from "@/lib/types";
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
  const res = await query(
    `UPDATE mark_sheets SET
       title = $1, semester = $2, academic_year = $3, sgpa = $4,
       percentage = $5, remarks = $6, file_id = $7, sort_order = $8,
       has_unpublished_changes = TRUE, updated_at = NOW()
     WHERE id = $9 RETURNING *`,
    [
      d.title,
      d.semester,
      d.academic_year,
      d.sgpa,
      d.percentage,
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

  const fileMap = await getFileMetaMap([row.file_id]);
  return NextResponse.json({
    item: {
      ...row,
      published_at: row.published_at?.toISOString() ?? null,
      created_at: row.created_at.toISOString(),
      updated_at: row.updated_at.toISOString(),
      file: row.file_id ? fileMap.get(row.file_id) ?? null : null,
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
        sgpa: row.sgpa,
        percentage: row.percentage,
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
      const snap = row.published_snapshot as MarkSheetData | null;
      if (!row.is_published || !snap) {
        errorStatus = 400;
        errorMessage = "No published version to restore.";
        return;
      }
      const res = await client.query(
        `UPDATE mark_sheets SET
           title = $1, semester = $2, academic_year = $3, sgpa = $4,
           percentage = $5, remarks = $6, file_id = $7, sort_order = $8,
           has_unpublished_changes = FALSE, updated_at = NOW()
         WHERE id = $9 RETURNING *`,
        [
          snap.title,
          snap.semester,
          snap.academic_year,
          snap.sgpa,
          snap.percentage,
          snap.remarks,
          snap.file_id,
          snap.sort_order,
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
