import { NextResponse, type NextRequest } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { getFileMetaMap } from "@/lib/portfolio";
import type { CertificateData, CertificateRecord } from "@/lib/types";
import { certificateSchema } from "@/lib/validation";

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
    title: string;
    issuer: string;
    location: string;
    issue_date: Date | null;
    credential_id: string;
    credential_url: string;
    description: string;
    file_id: string | null;
    sort_order: number;
    is_published: boolean;
    has_unpublished_changes: boolean;
    published_snapshot: CertificateData | null;
    published_at: Date | null;
    created_at: Date;
    updated_at: Date;
  }>(
    `SELECT * FROM certificates
     ORDER BY sort_order ASC, created_at DESC`,
  );

  const fileMap = await getFileMetaMap(res.rows.map((r) => r.file_id));
  const items: CertificateRecord[] = res.rows.map((r) => ({
    ...r,
    issue_date: toDateString(r.issue_date),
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

  const parsed = certificateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid certificate data." },
      { status: 400 },
    );
  }

  const d = parsed.data;
  const res = await query(
    `INSERT INTO certificates (
       title, issuer, location, issue_date, credential_id, credential_url,
       description, file_id, sort_order,
       is_published, has_unpublished_changes, published_snapshot
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9, FALSE, TRUE, NULL)
     RETURNING *`,
    [
      d.title,
      d.issuer,
      d.location,
      d.issue_date,
      d.credential_id,
      d.credential_url,
      d.description,
      d.file_id,
      d.sort_order,
    ],
  );

  const row = res.rows[0];
  await logAuditEvent({
    userId: auth.admin.id,
    action: "CREATE_DRAFT",
    entityType: "certificate",
    entityId: row.id,
    summary: `Created draft certificate "${d.title}".`,
  });

  const fileMap = await getFileMetaMap([row.file_id]);
  return NextResponse.json(
    {
      item: {
        ...row,
        issue_date: toDateString(row.issue_date),
        published_at: null,
        created_at: row.created_at.toISOString(),
        updated_at: row.updated_at.toISOString(),
        file: row.file_id ? fileMap.get(row.file_id) ?? null : null,
      },
    },
    { status: 201 },
  );
}
