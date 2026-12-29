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

function mapCertificateRow(
  r: Record<string, unknown>,
  fileMap: Map<string, CertificateRecord["file"] extends infer T ? Exclude<T, null | undefined> : never>,
): CertificateRecord {
  const fileId = (r.file_id as string | null) ?? null;
  return {
    id: String(r.id),
    title: String(r.title ?? ""),
    issuer: String(r.issuer ?? ""),
    location: String(r.location ?? ""),
    issue_date: toDateString(r.issue_date as Date | string | null),
    credential_id: String(r.credential_id ?? ""),
    credential_url: String(r.credential_url ?? ""),
    description: String(r.description ?? ""),
    institution_level: (r.institution_level as CertificateData["institution_level"]) ?? "college",
    award_tier: (r.award_tier as CertificateData["award_tier"]) ?? "participation",
    category: String(r.category ?? "General"),
    tags: Array.isArray(r.tags) ? (r.tags as string[]) : [],
    ocr_raw_text: String(r.ocr_raw_text ?? ""),
    ocr_confidence:
      r.ocr_confidence != null ? Number(r.ocr_confidence) : null,
    ocr_source: String(r.ocr_source ?? "manual"),
    file_id: fileId,
    sort_order: Number(r.sort_order ?? 0),
    is_published: Boolean(r.is_published),
    has_unpublished_changes: Boolean(r.has_unpublished_changes),
    published_snapshot: (r.published_snapshot as CertificateData | null) ?? null,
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
    `SELECT * FROM certificates
     ORDER BY COALESCE(issue_date, DATE '1900-01-01') DESC, sort_order ASC, created_at DESC`,
  );

  const fileMap = await getFileMetaMap(
    res.rows.map((r) => (r.file_id as string | null) ?? null),
  );
  const items = res.rows.map((r) => mapCertificateRow(r, fileMap));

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
  const res = await query<Record<string, unknown>>(
    `INSERT INTO certificates (
       title, issuer, location, issue_date, credential_id, credential_url,
       description, institution_level, award_tier, category, tags,
       ocr_raw_text, ocr_confidence, ocr_source, file_id, sort_order,
       is_published, has_unpublished_changes, published_snapshot
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13,$14,$15,$16, FALSE, TRUE, NULL)
     RETURNING *`,
    [
      d.title,
      d.issuer,
      d.location,
      d.issue_date,
      d.credential_id,
      d.credential_url,
      d.description,
      d.institution_level,
      d.award_tier,
      d.category,
      JSON.stringify(d.tags),
      d.ocr_raw_text,
      d.ocr_confidence,
      d.ocr_source,
      d.file_id,
      d.sort_order,
    ],
  );

  const row = res.rows[0];
  await logAuditEvent({
    userId: auth.admin.id,
    action: "CREATE_DRAFT",
    entityType: "certificate",
    entityId: String(row.id),
    summary: `Created draft certificate "${d.title}".`,
  });

  const fileMap = await getFileMetaMap([(row.file_id as string | null) ?? null]);
  return NextResponse.json(
    { item: mapCertificateRow(row, fileMap) },
    { status: 201 },
  );
}
