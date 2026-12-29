import { NextResponse, type NextRequest } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { query, withTransaction } from "@/lib/db";
import { syncFilePublicationFlags } from "@/lib/files";
import { getFileMetaMap } from "@/lib/portfolio";
import { DEFAULT_SITE_SETTINGS } from "@/lib/themes";
import type { SiteSettingsData, SiteSettingsRecord } from "@/lib/types";
import { publishActionSchema, siteSettingsSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

async function loadSettingsRecord(): Promise<SiteSettingsRecord> {
  const res = await query<Record<string, unknown>>(
    "SELECT * FROM site_settings WHERE id = 1 LIMIT 1",
  );
  const row = res.rows[0];
  if (!row) {
    throw new Error("site_settings singleton row is missing.");
  }

  const pubLogoId = (row.public_logo_file_id as string | null) ?? null;
  const adminLogoId = (row.admin_logo_file_id as string | null) ?? null;
  const bgFileId = (row.background_file_id as string | null) ?? null;

  const fileMap = await getFileMetaMap([pubLogoId, adminLogoId, bgFileId]);

  return {
    id: Number(row.id),
    public_logo_file_id: pubLogoId,
    admin_logo_file_id: adminLogoId,
    theme_preset: String(row.theme_preset ?? DEFAULT_SITE_SETTINGS.theme_preset),
    primary_color: String(row.primary_color ?? DEFAULT_SITE_SETTINGS.primary_color),
    accent_color: String(row.accent_color ?? DEFAULT_SITE_SETTINGS.accent_color),
    canvas_color: String(row.canvas_color ?? DEFAULT_SITE_SETTINGS.canvas_color),
    surface_color: String(row.surface_color ?? DEFAULT_SITE_SETTINGS.surface_color),
    text_color: String(row.text_color ?? DEFAULT_SITE_SETTINGS.text_color),
    muted_text_color: String(
      row.muted_text_color ?? DEFAULT_SITE_SETTINGS.muted_text_color,
    ),
    background_mode: (row.background_mode as SiteSettingsData["background_mode"]) ?? "pcb_grid",
    gradient_from: String(row.gradient_from ?? DEFAULT_SITE_SETTINGS.gradient_from),
    gradient_to: String(row.gradient_to ?? DEFAULT_SITE_SETTINGS.gradient_to),
    gradient_angle: Number(row.gradient_angle ?? 135),
    background_file_id: bgFileId,
    background_opacity: Number(row.background_opacity ?? 25),
    background_blur: Number(row.background_blur ?? 4),
    enable_3d: Boolean(row.enable_3d ?? true),
    animation_intensity:
      (row.animation_intensity as SiteSettingsData["animation_intensity"]) ?? "balanced",
    is_published: Boolean(row.is_published),
    has_unpublished_changes: Boolean(row.has_unpublished_changes),
    published_snapshot: (row.published_snapshot as SiteSettingsData | null) ?? null,
    published_at: row.published_at ? (row.published_at as Date).toISOString() : null,
    created_at: (row.created_at as Date).toISOString(),
    updated_at: (row.updated_at as Date).toISOString(),
    public_logo_file: pubLogoId ? fileMap.get(pubLogoId) ?? null : null,
    admin_logo_file: adminLogoId ? fileMap.get(adminLogoId) ?? null : null,
    background_file: bgFileId ? fileMap.get(bgFileId) ?? null : null,
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (auth.errorResponse) return auth.errorResponse;

  const settings = await loadSettingsRecord();
  return NextResponse.json({ settings });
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

  const parsed = siteSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid theme settings." },
      { status: 400 },
    );
  }

  const d = parsed.data;
  await query(
    `UPDATE site_settings SET
       public_logo_file_id = $1,
       admin_logo_file_id = $2,
       theme_preset = $3,
       primary_color = $4,
       accent_color = $5,
       canvas_color = $6,
       surface_color = $7,
       text_color = $8,
       muted_text_color = $9,
       background_mode = $10,
       gradient_from = $11,
       gradient_to = $12,
       gradient_angle = $13,
       background_file_id = $14,
       background_opacity = $15,
       background_blur = $16,
       enable_3d = $17,
       animation_intensity = $18,
       has_unpublished_changes = TRUE,
       updated_at = NOW()
     WHERE id = 1`,
    [
      d.public_logo_file_id,
      d.admin_logo_file_id,
      d.theme_preset,
      d.primary_color,
      d.accent_color,
      d.canvas_color,
      d.surface_color,
      d.text_color,
      d.muted_text_color,
      d.background_mode,
      d.gradient_from,
      d.gradient_to,
      d.gradient_angle,
      d.background_file_id,
      d.background_opacity,
      d.background_blur,
      d.enable_3d,
      d.animation_intensity,
    ],
  );

  await logAuditEvent({
    userId: auth.admin.id,
    action: "UPDATE_DRAFT",
    entityType: "site_settings",
    entityId: "1",
    summary: `Saved Brand/Theme draft (${d.theme_preset}, ${d.background_mode}).`,
  });

  const settings = await loadSettingsRecord();
  return NextResponse.json({ settings });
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
    const res = await client.query("SELECT * FROM site_settings WHERE id = 1 FOR UPDATE");
    const row = res.rows[0];
    if (!row) {
      errorStatus = 404;
      errorMessage = "Settings row not found.";
      return;
    }

    if (action === "publish") {
      const snapshot: SiteSettingsData = {
        public_logo_file_id: row.public_logo_file_id ?? null,
        admin_logo_file_id: row.admin_logo_file_id ?? null,
        theme_preset: row.theme_preset,
        primary_color: row.primary_color,
        accent_color: row.accent_color,
        canvas_color: row.canvas_color,
        surface_color: row.surface_color,
        text_color: row.text_color,
        muted_text_color: row.muted_text_color,
        background_mode: row.background_mode,
        gradient_from: row.gradient_from,
        gradient_to: row.gradient_to,
        gradient_angle: row.gradient_angle,
        background_file_id: row.background_file_id ?? null,
        background_opacity: row.background_opacity,
        background_blur: row.background_blur,
        enable_3d: Boolean(row.enable_3d),
        animation_intensity: row.animation_intensity,
      };
      await client.query(
        `UPDATE site_settings SET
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
        `UPDATE site_settings SET
           is_published = FALSE,
           has_unpublished_changes = TRUE,
           published_snapshot = NULL,
           updated_at = NOW()
         WHERE id = 1`,
      );
      await syncFilePublicationFlags(client);
    } else {
      const snap = row.published_snapshot as SiteSettingsData | null;
      if (!row.is_published || !snap) {
        errorStatus = 400;
        errorMessage = "No published theme snapshot to restore.";
        return;
      }
      await client.query(
        `UPDATE site_settings SET
           public_logo_file_id = $1,
           admin_logo_file_id = $2,
           theme_preset = $3,
           primary_color = $4,
           accent_color = $5,
           canvas_color = $6,
           surface_color = $7,
           text_color = $8,
           muted_text_color = $9,
           background_mode = $10,
           gradient_from = $11,
           gradient_to = $12,
           gradient_angle = $13,
           background_file_id = $14,
           background_opacity = $15,
           background_blur = $16,
           enable_3d = $17,
           animation_intensity = $18,
           has_unpublished_changes = FALSE,
           updated_at = NOW()
         WHERE id = 1`,
        [
          snap.public_logo_file_id,
          snap.admin_logo_file_id,
          snap.theme_preset,
          snap.primary_color,
          snap.accent_color,
          snap.canvas_color,
          snap.surface_color,
          snap.text_color,
          snap.muted_text_color,
          snap.background_mode,
          snap.gradient_from,
          snap.gradient_to,
          snap.gradient_angle,
          snap.background_file_id,
          snap.background_opacity,
          snap.background_blur,
          snap.enable_3d,
          snap.animation_intensity,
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
    entityType: "site_settings",
    entityId: "1",
    summary:
      action === "publish"
        ? "Published dual brand logos, theme, background, and 3D settings."
        : action === "unpublish"
          ? "Reverted live site to default built-in branding and theme."
          : "Discarded draft theme & brand changes.",
  });

  const settings = await loadSettingsRecord();
  return NextResponse.json({ settings });
}
