import { ensureDatabaseReady } from "@/lib/bootstrap";
import { query } from "@/lib/db";
import { toFileMeta } from "@/lib/files";
import {
  DEFAULT_PUBLISHED_SETTINGS,
  DEFAULT_SITE_SETTINGS,
} from "@/lib/themes";
import type {
  CertificateData,
  FileCategory,
  FileMeta,
  MarkSheetData,
  PlacementData,
  PublicPortfolioPayload,
  PublishedSiteSettings,
  ResumeData,
  SiteProfileData,
  SiteSettingsData,
} from "@/lib/types";
import { isValidUuid } from "@/lib/validation";

interface RawFileRow {
  id: string;
  original_name: string;
  mime_type: string;
  byte_size: number;
  category: FileCategory;
  is_published: boolean;
  created_at: Date;
}

export async function getFileMetaMap(
  ids: Array<string | null | undefined>,
): Promise<Map<string, FileMeta>> {
  const uniqueIds = Array.from(new Set(ids.filter((id): id is string => Boolean(id))));
  const map = new Map<string, FileMeta>();
  if (uniqueIds.length === 0) return map;

  const res = await query<RawFileRow>(
    `SELECT id, original_name, mime_type, byte_size, category, is_published, created_at
     FROM uploaded_files
     WHERE id = ANY($1::uuid[])`,
    [uniqueIds],
  );
  for (const row of res.rows) {
    map.set(row.id, toFileMeta(row));
  }
  return map;
}

export function normalizeCertificateSnapshot(
  snap: Partial<CertificateData>,
): CertificateData {
  return {
    title: snap.title ?? "",
    issuer: snap.issuer ?? "",
    location: snap.location ?? "",
    issue_date: snap.issue_date ?? null,
    credential_id: snap.credential_id ?? "",
    credential_url: snap.credential_url ?? "",
    description: snap.description ?? "",
    institution_level: snap.institution_level ?? "college",
    award_tier: snap.award_tier ?? "participation",
    category: snap.category ?? "General",
    tags: Array.isArray(snap.tags) ? snap.tags : [],
    ocr_raw_text: "",
    ocr_confidence: snap.ocr_confidence ?? null,
    ocr_source: snap.ocr_source ?? "manual",
    file_id: snap.file_id ?? null,
    sort_order: Number(snap.sort_order ?? 0),
  };
}

export function normalizeMarkSheetSnapshot(
  snap: Partial<MarkSheetData>,
): MarkSheetData {
  return {
    title: snap.title ?? "",
    semester: snap.semester ?? "",
    academic_year: snap.academic_year ?? "",
    institution_level: snap.institution_level ?? "college",
    sgpa: snap.sgpa ?? "",
    cgpa: snap.cgpa ?? "",
    percentage: snap.percentage ?? "",
    total_marks: snap.total_marks != null ? Number(snap.total_marks) : null,
    max_total_marks:
      snap.max_total_marks != null ? Number(snap.max_total_marks) : null,
    subjects: Array.isArray(snap.subjects) ? snap.subjects : [],
    auto_calculated: Boolean(snap.auto_calculated),
    ocr_raw_text: "",
    ocr_confidence: snap.ocr_confidence ?? null,
    ocr_source: snap.ocr_source ?? "manual",
    remarks: snap.remarks ?? "",
    file_id: snap.file_id ?? null,
    sort_order: Number(snap.sort_order ?? 0),
  };
}

export function resolvePublishedSettings(
  snapshot: Partial<SiteSettingsData> | null,
  publishedAt: Date | null,
): PublishedSiteSettings {
  if (!snapshot) return DEFAULT_PUBLISHED_SETTINGS;
  const merged: SiteSettingsData = {
    ...DEFAULT_SITE_SETTINGS,
    ...snapshot,
  };
  return {
    ...merged,
    public_logo_url: merged.public_logo_file_id
      ? `/api/files/${merged.public_logo_file_id}`
      : "/branding/public-logo.svg",
    admin_logo_url: merged.admin_logo_file_id
      ? `/api/files/${merged.admin_logo_file_id}`
      : "/branding/admin-logo.svg",
    background_url: merged.background_file_id
      ? `/api/files/${merged.background_file_id}`
      : null,
    published_at: publishedAt?.toISOString() ?? null,
  };
}

export async function getPublishedSettings(): Promise<PublishedSiteSettings> {
  await ensureDatabaseReady();
  const res = await query<{
    published_snapshot: Partial<SiteSettingsData> | null;
    published_at: Date | null;
  }>(
    `SELECT published_snapshot, published_at
     FROM site_settings
     WHERE id = 1 AND is_published = TRUE AND published_snapshot IS NOT NULL`,
  );
  const row = res.rows[0];
  return resolvePublishedSettings(
    row?.published_snapshot ?? null,
    row?.published_at ?? null,
  );
}

/**
 * Loads ONLY explicitly published snapshots.
 * Draft rows and unpublished edits on published rows can NEVER leak here.
 */
export async function getPublishedPortfolio(): Promise<PublicPortfolioPayload> {
  await ensureDatabaseReady();

  const [profileRes, settingsRes, certRes, sheetRes, placementRes, resumeRes] =
    await Promise.all([
      query<{
        published_snapshot: SiteProfileData;
        published_at: Date | null;
      }>(
        `SELECT published_snapshot, published_at
         FROM site_profile
         WHERE id = 1 AND is_published = TRUE AND published_snapshot IS NOT NULL`,
      ),
      query<{
        published_snapshot: Partial<SiteSettingsData> | null;
        published_at: Date | null;
      }>(
        `SELECT published_snapshot, published_at
         FROM site_settings
         WHERE id = 1 AND is_published = TRUE AND published_snapshot IS NOT NULL`,
      ),
      query<{
        id: string;
        published_snapshot: Partial<CertificateData>;
        published_at: Date | null;
      }>(
        `SELECT id, published_snapshot, published_at
         FROM certificates
         WHERE is_published = TRUE AND published_snapshot IS NOT NULL
         ORDER BY COALESCE((published_snapshot->>'issue_date'), '') DESC,
                  COALESCE((published_snapshot->>'sort_order')::int, 0) ASC,
                  published_at DESC`,
      ),
      query<{
        id: string;
        published_snapshot: Partial<MarkSheetData>;
        published_at: Date | null;
      }>(
        `SELECT id, published_snapshot, published_at
         FROM mark_sheets
         WHERE is_published = TRUE AND published_snapshot IS NOT NULL
         ORDER BY COALESCE((published_snapshot->>'sort_order')::int, 0) ASC, published_at DESC`,
      ),
      query<{
        id: string;
        published_snapshot: PlacementData;
        published_at: Date | null;
      }>(
        `SELECT id, published_snapshot, published_at
         FROM placements
         WHERE is_published = TRUE AND published_snapshot IS NOT NULL
         ORDER BY published_at DESC`,
      ),
      query<{
        id: string;
        published_snapshot: ResumeData;
        published_at: Date | null;
      }>(
        `SELECT id, published_snapshot, published_at
         FROM resumes
         WHERE is_published = TRUE AND published_snapshot IS NOT NULL
         ORDER BY COALESCE((published_snapshot->>'is_primary')::boolean, FALSE) DESC,
                  COALESCE((published_snapshot->>'sort_order')::int, 0) ASC,
                  published_at DESC`,
      ),
    ]);

  const fileIds: Array<string | null> = [];
  const profileRow = profileRes.rows[0];
  if (profileRow?.published_snapshot?.profile_file_id) {
    fileIds.push(profileRow.published_snapshot.profile_file_id);
  }
  for (const r of certRes.rows) fileIds.push(r.published_snapshot?.file_id ?? null);
  for (const r of sheetRes.rows) fileIds.push(r.published_snapshot?.file_id ?? null);
  for (const r of resumeRes.rows) fileIds.push(r.published_snapshot?.file_id ?? null);

  const fileMap = await getFileMetaMap(fileIds);

  const profile = profileRow
    ? {
        ...profileRow.published_snapshot,
        profile_file: profileRow.published_snapshot.profile_file_id
          ? fileMap.get(profileRow.published_snapshot.profile_file_id) ?? null
          : null,
        published_at: profileRow.published_at?.toISOString() ?? null,
      }
    : null;

  const settingsRow = settingsRes.rows[0];
  const settings = resolvePublishedSettings(
    settingsRow?.published_snapshot ?? null,
    settingsRow?.published_at ?? null,
  );

  return {
    profile,
    settings,
    certificates: certRes.rows.map((r) => {
      const normalized = normalizeCertificateSnapshot(r.published_snapshot);
      return {
        id: r.id,
        ...normalized,
        file: normalized.file_id ? fileMap.get(normalized.file_id) ?? null : null,
        published_at: r.published_at?.toISOString() ?? null,
      };
    }),
    markSheets: sheetRes.rows.map((r) => {
      const normalized = normalizeMarkSheetSnapshot(r.published_snapshot);
      return {
        id: r.id,
        ...normalized,
        file: normalized.file_id ? fileMap.get(normalized.file_id) ?? null : null,
        published_at: r.published_at?.toISOString() ?? null,
      };
    }),
    placements: placementRes.rows.map((r) => ({
      id: r.id,
      ...r.published_snapshot,
      published_at: r.published_at?.toISOString() ?? null,
    })),
    resumes: resumeRes.rows.map((r) => ({
      id: r.id,
      ...r.published_snapshot,
      file: r.published_snapshot.file_id
        ? fileMap.get(r.published_snapshot.file_id) ?? null
        : null,
      published_at: r.published_at?.toISOString() ?? null,
    })),
  };
}

export async function getPublishedCertificateById(id: string) {
  if (!isValidUuid(id)) return null;
  await ensureDatabaseReady();

  const res = await query<{
    id: string;
    published_snapshot: Partial<CertificateData>;
    published_at: Date | null;
  }>(
    `SELECT id, published_snapshot, published_at
     FROM certificates
     WHERE id = $1 AND is_published = TRUE AND published_snapshot IS NOT NULL
     LIMIT 1`,
    [id],
  );
  const row = res.rows[0];
  if (!row) return null;

  const normalized = normalizeCertificateSnapshot(row.published_snapshot);
  const fileMap = await getFileMetaMap([normalized.file_id]);
  return {
    id: row.id,
    ...normalized,
    file: normalized.file_id ? fileMap.get(normalized.file_id) ?? null : null,
    published_at: row.published_at?.toISOString() ?? null,
  };
}
