import { NextResponse, type NextRequest } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { query, withTransaction } from "@/lib/db";
import type { PlacementData } from "@/lib/types";
import {
  isValidUuid,
  placementSchema,
  publishActionSchema,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

function toDateString(val: Date | string | null): string | null {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin(request, { checkOrigin: true });
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid placement ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = placementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid placement data." },
      { status: 400 },
    );
  }

  const d = parsed.data;
  const res = await query(
    `UPDATE placements SET
       company_name = $1, role = $2, package_lpa = $3, location = $4,
       placement_date = $5, employment_type = $6, status_note = $7,
       has_unpublished_changes = TRUE, updated_at = NOW()
     WHERE id = $8 RETURNING *`,
    [
      d.company_name,
      d.role,
      d.package_lpa,
      d.location,
      d.placement_date,
      d.employment_type,
      d.status_note,
      id,
    ],
  );

  const row = res.rows[0];
  if (!row) {
    return NextResponse.json({ error: "Placement not found." }, { status: 404 });
  }

  await logAuditEvent({
    userId: auth.admin.id,
    action: "UPDATE_DRAFT",
    entityType: "placement",
    entityId: id,
    summary: `Saved draft edits for placement "${d.company_name}".`,
  });

  return NextResponse.json({
    item: {
      ...row,
      placement_date: toDateString(row.placement_date),
      published_at: row.published_at?.toISOString() ?? null,
      created_at: row.created_at.toISOString(),
      updated_at: row.updated_at.toISOString(),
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
    return NextResponse.json({ error: "Invalid placement ID." }, { status: 400 });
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
      "SELECT * FROM placements WHERE id = $1 FOR UPDATE",
      [id],
    );
    const row = existing.rows[0];
    if (!row) {
      errorStatus = 404;
      errorMessage = "Placement not found.";
      return;
    }

    if (action === "publish") {
      const snapshot: PlacementData = {
        company_name: row.company_name,
        role: row.role,
        package_lpa: row.package_lpa,
        location: row.location,
        placement_date: toDateString(row.placement_date),
        employment_type: row.employment_type,
        status_note: row.status_note,
      };
      const res = await client.query(
        `UPDATE placements SET
           is_published = TRUE, has_unpublished_changes = FALSE,
           published_snapshot = $1::jsonb, published_at = NOW(), updated_at = NOW()
         WHERE id = $2 RETURNING *`,
        [JSON.stringify(snapshot), id],
      );
      updatedRow = res.rows[0];
    } else if (action === "unpublish") {
      const res = await client.query(
        `UPDATE placements SET
           is_published = FALSE, has_unpublished_changes = TRUE,
           published_snapshot = NULL, updated_at = NOW()
         WHERE id = $1 RETURNING *`,
        [id],
      );
      updatedRow = res.rows[0];
    } else {
      const snap = row.published_snapshot as PlacementData | null;
      if (!row.is_published || !snap) {
        errorStatus = 400;
        errorMessage = "No published version to restore.";
        return;
      }
      const res = await client.query(
        `UPDATE placements SET
           company_name = $1, role = $2, package_lpa = $3, location = $4,
           placement_date = $5, employment_type = $6, status_note = $7,
           has_unpublished_changes = FALSE, updated_at = NOW()
         WHERE id = $8 RETURNING *`,
        [
          snap.company_name,
          snap.role,
          snap.package_lpa,
          snap.location,
          snap.placement_date,
          snap.employment_type,
          snap.status_note,
          id,
        ],
      );
      updatedRow = res.rows[0];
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
    entityType: "placement",
    entityId: id,
    summary: `${action.toUpperCase()} placement "${String(r.company_name)}".`,
  });

  return NextResponse.json({
    item: {
      ...r,
      placement_date: toDateString(r.placement_date as Date | string | null),
      published_at: r.published_at ? (r.published_at as Date).toISOString() : null,
      created_at: (r.created_at as Date).toISOString(),
      updated_at: (r.updated_at as Date).toISOString(),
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
    return NextResponse.json({ error: "Invalid placement ID." }, { status: 400 });
  }

  const res = await query(
    "DELETE FROM placements WHERE id = $1 RETURNING company_name",
    [id],
  );
  if (res.rowCount === 0) {
    return NextResponse.json({ error: "Placement not found." }, { status: 404 });
  }

  await logAuditEvent({
    userId: auth.admin.id,
    action: "DELETE",
    entityType: "placement",
    entityId: id,
    summary: `Deleted placement "${res.rows[0].company_name}".`,
  });

  return NextResponse.json({ ok: true });
}
