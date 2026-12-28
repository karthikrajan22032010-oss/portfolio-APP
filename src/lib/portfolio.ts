import { ensureDatabaseReady } from "@/lib/bootstrap";
import { query } from "@/lib/db";
import { toFileMeta } from "@/lib/files";
import type {
  CertificateData,
  FileCategory,
  FileMeta,
  MarkSheetData,
  PlacementData,
  PublicPortfolioPayload,
  ResumeData,
  SiteProfileData,
} from "@/lib/types";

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

/**
 * Loads ONLY explicitly published snapshots.
 * Draft rows and unpublished edits on published rows can NEVER leak here.
 */
export async function getPublishedPortfolio(): Promise<PublicPortfolioPayload> {
  await ensureDatabaseReady();

  const [profileRes, certRes, sheetRes, placementRes, resumeRes] = await Promise.all([
    query<{
      published_snapshot: SiteProfileData;
      published_at: Date | null;
    }>(
      `SELECT published_snapshot, published_at
       FROM site_profile
       WHERE id = 1 AND is_published = TRUE AND published_snapshot IS NOT NULL`,
    ),
    query<{
      id: string;
      published_snapshot: CertificateData;
      published_at: Date | null;
    }>(
      `SELECT id, published_snapshot, published_at
       FROM certificates
       WHERE is_published = TRUE AND published_snapshot IS NOT NULL
       ORDER BY COALESCE((published_snapshot->>'sort_order')::int, 0) ASC, published_at DESC`,
    ),
    query<{
      id: string;
      published_snapshot: MarkSheetData;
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

  return {
    profile,
    certificates: certRes.rows.map((r) => ({
      id: r.id,
      ...r.published_snapshot,
      file: r.published_snapshot.file_id
        ? fileMap.get(r.published_snapshot.file_id) ?? null
        : null,
      published_at: r.published_at?.toISOString() ?? null,
    })),
    markSheets: sheetRes.rows.map((r) => ({
      id: r.id,
      ...r.published_snapshot,
      file: r.published_snapshot.file_id
        ? fileMap.get(r.published_snapshot.file_id) ?? null
        : null,
      published_at: r.published_at?.toISOString() ?? null,
    })),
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
