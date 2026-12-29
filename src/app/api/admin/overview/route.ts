import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { getIntegrationEnvStatus } from "@/lib/integrations";

export const dynamic = "force-dynamic";

async function countByTable(table: string) {
  const res = await query<{
    total: string;
    published: string;
    drafts: string;
    pending_changes: string;
  }>(
    `SELECT
       COUNT(*)::text AS total,
       COUNT(*) FILTER (WHERE is_published = TRUE)::text AS published,
       COUNT(*) FILTER (WHERE is_published = FALSE)::text AS drafts,
       COUNT(*) FILTER (WHERE is_published = TRUE AND has_unpublished_changes = TRUE)::text AS pending_changes
     FROM ${table}`,
  );
  const r = res.rows[0];
  return {
    total: Number(r?.total || 0),
    published: Number(r?.published || 0),
    drafts: Number(r?.drafts || 0),
    pendingChanges: Number(r?.pending_changes || 0),
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (auth.errorResponse) return auth.errorResponse;

  const [profileRes, settingsRes, certificates, markSheets, placements, resumes, msgCountRes, auditRes] =
    await Promise.all([
      query<{
        is_published: boolean;
        has_unpublished_changes: boolean;
        published_at: Date | null;
        updated_at: Date;
      }>(
        "SELECT is_published, has_unpublished_changes, published_at, updated_at FROM site_profile WHERE id = 1",
      ),
      query<{
        is_published: boolean;
        has_unpublished_changes: boolean;
        published_at: Date | null;
      }>(
        "SELECT is_published, has_unpublished_changes, published_at FROM site_settings WHERE id = 1",
      ),
      countByTable("certificates"),
      countByTable("mark_sheets"),
      countByTable("placements"),
      countByTable("resumes"),
      query<{ total: string }>("SELECT COUNT(*)::text AS total FROM contact_messages"),
      query<{
        id: string;
        user_id: string | null;
        username: string | null;
        action: string;
        entity_type: string;
        entity_id: string | null;
        summary: string;
        created_at: Date;
      }>(
        `SELECT a.id, a.user_id, u.username, a.action, a.entity_type, a.entity_id, a.summary, a.created_at
         FROM audit_logs a
         LEFT JOIN users u ON u.id = a.user_id
         ORDER BY a.created_at DESC
         LIMIT 25`,
      ),
    ]);

  const profileRow = profileRes.rows[0];
  const settingsRow = settingsRes.rows[0];
  const profilePending =
    !profileRow?.is_published || Boolean(profileRow?.has_unpublished_changes);
  const settingsPending =
    !settingsRow?.is_published || Boolean(settingsRow?.has_unpublished_changes);

  const totalUnpublished =
    (profilePending ? 1 : 0) +
    (settingsPending ? 1 : 0) +
    certificates.drafts +
    certificates.pendingChanges +
    markSheets.drafts +
    markSheets.pendingChanges +
    placements.drafts +
    placements.pendingChanges +
    resumes.drafts +
    resumes.pendingChanges;

  return NextResponse.json({
    profile: {
      isPublished: Boolean(profileRow?.is_published),
      hasUnpublishedChanges: Boolean(profileRow?.has_unpublished_changes),
      publishedAt: profileRow?.published_at?.toISOString() ?? null,
      updatedAt: profileRow?.updated_at?.toISOString() ?? null,
    },
    settings: {
      isPublished: Boolean(settingsRow?.is_published),
      hasUnpublishedChanges: Boolean(settingsRow?.has_unpublished_changes),
      publishedAt: settingsRow?.published_at?.toISOString() ?? null,
    },
    sections: {
      certificates,
      markSheets,
      placements,
      resumes,
    },
    messagesCount: Number(msgCountRes.rows[0]?.total || 0),
    totalUnpublished,
    integrations: getIntegrationEnvStatus(),
    auditLogs: auditRes.rows.map((r) => ({
      ...r,
      created_at: r.created_at.toISOString(),
    })),
  });
}
