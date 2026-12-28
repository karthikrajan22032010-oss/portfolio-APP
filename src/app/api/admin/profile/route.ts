import { NextResponse, type NextRequest } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { query, withTransaction } from "@/lib/db";
import { syncFilePublicationFlags } from "@/lib/files";
import { getFileMetaMap } from "@/lib/portfolio";
import type { SiteProfileData, SiteProfileRecord } from "@/lib/types";
import { profileSchema, publishActionSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

async function loadProfileRecord(): Promise<SiteProfileRecord> {
  const res = await query<{
    id: number;
    full_name: string;
    headline: string;
    department: string;
    college: string;
    status_label: string;
    graduation_year: string;
    bio: string;
    location: string;
    email: string;
    phone: string;
    profile_file_id: string | null;
    github_username: string;
    linkedin_url: string;
    linkedin_status: string;
    linkedin_headline: string;
    is_published: boolean;
    has_unpublished_changes: boolean;
    published_snapshot: SiteProfileData | null;
    published_at: Date | null;
    created_at: Date;
    updated_at: Date;
  }>("SELECT * FROM site_profile WHERE id = 1 LIMIT 1");

  const row = res.rows[0];
  const fileMap = await getFileMetaMap([
    row.profile_file_id,
    row.published_snapshot?.profile_file_id ?? null,
  ]);

  return {
    ...row,
    published_at: row.published_at?.toISOString() ?? null,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
    profile_file: row.profile_file_id ? fileMap.get(row.profile_file_id) ?? null : null,
    published_profile_file: row.published_snapshot?.profile_file_id
      ? fileMap.get(row.published_snapshot.profile_file_id) ?? null
      : null,
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (auth.errorResponse) return auth.errorResponse;

  const profile = await loadProfileRecord();
  return NextResponse.json({ profile });
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdmin(request, { checkOrigin: true });
  if (auth.errorResponse) return auth.errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid profile data." },
      { status: 400 },
    );
  }

  const d = parsed.data;
  // Save strictly to DRAFT fields; published_snapshot remains unchanged until Publish.
  await query(
    `UPDATE site_profile SET
       full_name = $1,
       headline = $2,
       department = $3,
       college = $4,
       status_label = $5,
       graduation_year = $6,
       bio = $7,
       location = $8,
       email = $9,
       phone = $10,
       profile_file_id = $11,
       github_username = $12,
       linkedin_url = $13,
       linkedin_status = $14,
       linkedin_headline = $15,
       has_unpublished_changes = TRUE,
       updated_at = NOW()
     WHERE id = 1`,
    [
      d.full_name,
      d.headline,
      d.department,
      d.college,
      d.status_label,
      d.graduation_year,
      d.bio,
      d.location,
      d.email,
      d.phone,
      d.profile_file_id,
      d.github_username,
      d.linkedin_url,
      d.linkedin_status,
      d.linkedin_headline,
    ],
  );

  await logAuditEvent({
    userId: auth.admin.id,
    action: "UPDATE_DRAFT",
    entityType: "site_profile",
    entityId: "1",
    summary: "Saved Hero/About profile changes as draft.",
  });

  const profile = await loadProfileRecord();
  return NextResponse.json({ profile });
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

  const parsed = publishActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  }

  const { action } = parsed.data;

  let errorStatus: number | null = null;
  let errorMessage = "";

  await withTransaction(async (client) => {
    const res = await client.query("SELECT * FROM site_profile WHERE id = 1 FOR UPDATE");
    const row = res.rows[0];
    if (!row) {
      errorStatus = 404;
      errorMessage = "Profile row missing.";
      return;
    }

    if (action === "publish") {
      const snapshot: SiteProfileData = {
        full_name: row.full_name,
        headline: row.headline,
        department: row.department,
        college: row.college,
        status_label: row.status_label,
        graduation_year: row.graduation_year,
        bio: row.bio,
        location: row.location,
        email: row.email,
        phone: row.phone,
        profile_file_id: row.profile_file_id,
        github_username: row.github_username,
        linkedin_url: row.linkedin_url,
        linkedin_status: row.linkedin_status,
        linkedin_headline: row.linkedin_headline,
      };
      await client.query(
        `UPDATE site_profile SET
           is_published = TRUE,
           has_unpublished_changes = FALSE,
           published_snapshot = $1::jsonb,
           published_at = NOW(),
           updated_at = NOW()
         WHERE id = 1`,
        [JSON.stringify(snapshot)],
      );
      await syncFilePublicationFlags(client);
    } else if (action === "unpublish") {
      await client.query(
        `UPDATE site_profile SET
           is_published = FALSE,
           has_unpublished_changes = TRUE,
           published_snapshot = NULL,
           updated_at = NOW()
         WHERE id = 1`,
      );
      await syncFilePublicationFlags(client);
    } else if (action === "discard") {
      const snap = row.published_snapshot as SiteProfileData | null;
      if (!row.is_published || !snap) {
        errorStatus = 400;
        errorMessage = "No published snapshot to restore.";
        return;
      }
      await client.query(
        `UPDATE site_profile SET
           full_name = $1,
           headline = $2,
           department = $3,
           college = $4,
           status_label = $5,
           graduation_year = $6,
           bio = $7,
           location = $8,
           email = $9,
           phone = $10,
           profile_file_id = $11,
           github_username = $12,
           linkedin_url = $13,
           linkedin_status = $14,
           linkedin_headline = $15,
           has_unpublished_changes = FALSE,
           updated_at = NOW()
         WHERE id = 1`,
        [
          snap.full_name,
          snap.headline,
          snap.department,
          snap.college,
          snap.status_label,
          snap.graduation_year,
          snap.bio,
          snap.location,
          snap.email,
          snap.phone,
          snap.profile_file_id,
          snap.github_username,
          snap.linkedin_url,
          snap.linkedin_status,
          snap.linkedin_headline,
        ],
      );
      await syncFilePublicationFlags(client);
    }
  });

  if (errorStatus) {
    return NextResponse.json({ error: errorMessage }, { status: errorStatus });
  }

  await logAuditEvent({
    userId: auth.admin.id,
    action:
      action === "publish"
        ? "PUBLISH"
        : action === "unpublish"
          ? "UNPUBLISH"
          : "DISCARD_DRAFT",
    entityType: "site_profile",
    entityId: "1",
    summary:
      action === "publish"
        ? "Published Hero/About profile to live site."
        : action === "unpublish"
          ? "Unpublished Hero/About profile from live site."
          : "Discarded draft profile edits.",
  });

  const profile = await loadProfileRecord();
  return NextResponse.json({ profile });
}
