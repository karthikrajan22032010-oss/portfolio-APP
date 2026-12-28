import { NextResponse, type NextRequest } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import type { PlacementData, PlacementRecord } from "@/lib/types";
import { placementSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

function toDateString(val: Date | string | null): string | null {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (auth.errorResponse) return auth.errorResponse;

  const res = await query<{
    id: string;
    company_name: string;
    role: string;
    package_lpa: string;
    location: string;
    placement_date: Date | null;
    employment_type: string;
    status_note: string;
    is_published: boolean;
    has_unpublished_changes: boolean;
    published_snapshot: PlacementData | null;
    published_at: Date | null;
    created_at: Date;
    updated_at: Date;
  }>("SELECT * FROM placements ORDER BY created_at DESC");

  const items: PlacementRecord[] = res.rows.map((r) => ({
    ...r,
    placement_date: toDateString(r.placement_date),
    published_at: r.published_at?.toISOString() ?? null,
    created_at: r.created_at.toISOString(),
    updated_at: r.updated_at.toISOString(),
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

  const parsed = placementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid placement data." },
      { status: 400 },
    );
  }

  const d = parsed.data;
  const res = await query(
    `INSERT INTO placements (
       company_name, role, package_lpa, location, placement_date,
       employment_type, status_note,
       is_published, has_unpublished_changes, published_snapshot
     ) VALUES ($1,$2,$3,$4,$5,$6,$7, FALSE, TRUE, NULL)
     RETURNING *`,
    [
      d.company_name,
      d.role,
      d.package_lpa,
      d.location,
      d.placement_date,
      d.employment_type,
      d.status_note,
    ],
  );

  const row = res.rows[0];
  await logAuditEvent({
    userId: auth.admin.id,
    action: "CREATE_DRAFT",
    entityType: "placement",
    entityId: row.id,
    summary: `Created draft placement "${d.company_name} — ${d.role}".`,
  });

  return NextResponse.json(
    {
      item: {
        ...row,
        placement_date: toDateString(row.placement_date),
        published_at: null,
        created_at: row.created_at.toISOString(),
        updated_at: row.updated_at.toISOString(),
      },
    },
    { status: 201 },
  );
}
