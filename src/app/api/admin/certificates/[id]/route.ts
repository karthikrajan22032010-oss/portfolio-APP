import { NextResponse, type NextRequest } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { query, withTransaction } from "@/lib/db";
import { syncFilePublicationFlags } from "@/lib/files";
import { getFileMetaMap } from "@/lib/portfolio";
import type { CertificateData } from "@/lib/types";
import {
  certificateSchema,
  isValidUuid,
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
    return NextResponse.json({ error: "Invalid certificate ID." }, { status: 400 });
  }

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
    `UPDATE certificates SET
       title = $1, issuer = $2, location = $3, issue_date = $4,
       credential_id = $5, credential_url = $6, description = $7,
       institution_level = $8, award_tier = $9, category = $10, tags = $11::jsonb,
       file_id = $12, sort_order = $13,
       has_unpublished_changes = TRUE, updated_at = NOW()
     WHERE id = $14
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
      d.file_id,
      d.sort_order,
      id,
    ],
  );

  const row = res.rows[0];
  if (!row) {
    return NextResponse.json({ error: "Certificate not found." }, { status: 404 });
  }

  await logAuditEvent({
    userId: auth.admin.id,
    action: "UPDATE_DRAFT",
    entityType: "certificate",
    entityId: id,
    summary: `Saved draft changes for certificate "${d.title}".`,
  });

  const fileMap = await getFileMetaMap([(row.file_id as string | null) ?? null]);
  return NextResponse.json({
    item: {
      ...row,
      issue_date: toDateString(row.issue_date as Date | string | null),
      tags: Array.isArray(row.tags) ? row.tags : [],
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
    return NextResponse.json({ error: "Invalid certificate ID." }, { status: 400 });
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
      "SELECT * FROM certificates WHERE id = $1 FOR UPDATE",
      [id],
    );
    const row = existing.rows[0];
    if (!row) {
      errorStatus = 404;
      errorMessage = "Certificate not found.";
      return;
    }

    if (action === "publish") {
      // Never include raw OCR dump inside public snapshot.
      const snapshot: CertificateData = {
        title: row.title,
        issuer: row.issuer,
        location: row.location,
        issue_date: toDateString(row.issue_date),
        credential_id: row.credential_id,
        credential_url: row.credential_url,
        description: row.description,
        institution_level: row.institution_level ?? "college",
        award_tier: row.award_tier ?? "participation",
        category: row.category ?? "General",
        tags: Array.isArray(row.tags) ? row.tags : [],
        ocr_raw_text: "",
        ocr_confidence: row.ocr_confidence != null ? Number(row.ocr_confidence) : null,
        ocr_source: row.ocr_source ?? "manual",
        file_id: row.file_id,
        sort_order: row.sort_order,
      };
      const res = await client.query(
        `UPDATE certificates SET
           is_published = TRUE, has_unpublished_changes = FALSE,
           published_snapshot = $1::jsonb, published_at = NOW(), updated_at = NOW()
         WHERE id = $2 RETURNING *`,
        [JSON.stringify(snapshot), id],
      );
      updatedRow = res.rows[0];
      await syncFilePublicationFlags(client);
    } else if (action === "unpublish") {
      const res = await client.query(
        `UPDATE certificates SET
           is_published = FALSE, has_unpublished_changes = TRUE,
           published_snapshot = NULL, updated_at = NOW()
         WHERE id = $1 RETURNING *`,
        [id],
      );
      updatedRow = res.rows[0];
      await syncFilePublicationFlags(client);
    } else {
      const snap = row.published_snapshot as Partial<CertificateData> | null;
      if (!row.is_published || !snap) {
        errorStatus = 400;
        errorMessage = "No published version to restore.";
        return;
      }
      const res = await client.query(
        `UPDATE certificates SET
           title = $1, issuer = $2, location = $3, issue_date = $4,
           credential_id = $5, credential_url = $6, description = $7,
           institution_level = $8, award_tier = $9, category = $10, tags = $11::jsonb,
           file_id = $12, sort_order = $13,
           has_unpublished_changes = FALSE, updated_at = NOW()
         WHERE id = $14 RETURNING *`,
        [
          snap.title ?? "",
          snap.issuer ?? "",
          snap.location ?? "",
          snap.issue_date ?? null,
          snap.credential_id ?? "",
          snap.credential_url ?? "",
          snap.description ?? "",
          snap.institution_level ?? "college",
          snap.award_tier ?? "participation",
          snap.category ?? "General",
          JSON.stringify(Array.isArray(snap.tags) ? snap.tags : []),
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
    entityType: "certificate",
    entityId: id,
    summary: `${action.toUpperCase()} certificate "${String(r.title)}".`,
  });

  const fileMap = await getFileMetaMap([r.file_id as string | null]);
  return NextResponse.json({
    item: {
      ...r,
      issue_date: toDateString(r.issue_date as Date | string | null),
      tags: Array.isArray(r.tags) ? r.tags : [],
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
    return NextResponse.json({ error: "Invalid certificate ID." }, { status: 400 });
  }

  let deletedTitle: string | null = null;
  await withTransaction(async (client) => {
    const res = await client.query(
      "DELETE FROM certificates WHERE id = $1 RETURNING title",
      [id],
    );
    if (res.rowCount && res.rowCount > 0) {
      deletedTitle = res.rows[0].title;
      await syncFilePublicationFlags(client);
    }
  });

  if (!deletedTitle) {
    return NextResponse.json({ error: "Certificate not found." }, { status: 404 });
  }

  await logAuditEvent({
    userId: auth.admin.id,
    action: "DELETE",
    entityType: "certificate",
    entityId: id,
    summary: `Deleted certificate "${deletedTitle}".`,
  });

  return NextResponse.json({ ok: true });
}
