export type FileCategory = "profile" | "certificate" | "marksheet" | "resume";

export type PublishState = "draft" | "published" | "draft_changes";

export interface FileMeta {
  id: string;
  original_name: string;
  mime_type: string;
  byte_size: number;
  category: FileCategory;
  is_published: boolean;
  created_at: string;
  url: string;
  download_url: string;
}

export interface SiteProfileData {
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
}

export interface SiteProfileRecord extends SiteProfileData {
  id: number;
  is_published: boolean;
  has_unpublished_changes: boolean;
  published_snapshot: SiteProfileData | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  profile_file?: FileMeta | null;
  published_profile_file?: FileMeta | null;
}

export interface CertificateData {
  title: string;
  issuer: string;
  location: string;
  issue_date: string | null;
  credential_id: string;
  credential_url: string;
  description: string;
  file_id: string | null;
  sort_order: number;
}

export interface CertificateRecord extends CertificateData {
  id: string;
  is_published: boolean;
  has_unpublished_changes: boolean;
  published_snapshot: CertificateData | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  file?: FileMeta | null;
}

export interface MarkSheetData {
  title: string;
  semester: string;
  academic_year: string;
  sgpa: string;
  percentage: string;
  remarks: string;
  file_id: string | null;
  sort_order: number;
}

export interface MarkSheetRecord extends MarkSheetData {
  id: string;
  is_published: boolean;
  has_unpublished_changes: boolean;
  published_snapshot: MarkSheetData | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  file?: FileMeta | null;
}

export interface PlacementData {
  company_name: string;
  role: string;
  package_lpa: string;
  location: string;
  placement_date: string | null;
  employment_type: string;
  status_note: string;
}

export interface PlacementRecord extends PlacementData {
  id: string;
  is_published: boolean;
  has_unpublished_changes: boolean;
  published_snapshot: PlacementData | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ResumeData {
  title: string;
  version_label: string;
  summary: string;
  is_primary: boolean;
  file_id: string | null;
  sort_order: number;
}

export interface ResumeRecord extends ResumeData {
  id: string;
  is_published: boolean;
  has_unpublished_changes: boolean;
  published_snapshot: ResumeData | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  file?: FileMeta | null;
}

export interface PublicPortfolioPayload {
  profile: (SiteProfileData & { profile_file: FileMeta | null; published_at: string | null }) | null;
  certificates: Array<CertificateData & { id: string; file: FileMeta | null; published_at: string | null }>;
  markSheets: Array<MarkSheetData & { id: string; file: FileMeta | null; published_at: string | null }>;
  placements: Array<PlacementData & { id: string; published_at: string | null }>;
  resumes: Array<ResumeData & { id: string; file: FileMeta | null; published_at: string | null }>;
}

export interface ContactMessageRecord {
  id: string;
  sender_name: string;
  sender_email: string;
  subject: string;
  message: string;
  email_sent: boolean;
  delivery_status: string;
  created_at: string;
}

export interface AuditLogRecord {
  id: string;
  user_id: string | null;
  username: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  created_at: string;
}

export interface GitHubStatus {
  configured: boolean;
  authenticated: boolean;
  username: string | null;
  lastActivityAt: string | null;
  lastActivityType: string | null;
  lastRepo: string | null;
  lastMessage: string | null;
  lastCommitUrl: string | null;
  profileUrl: string | null;
  error: string | null;
  fetchedAt: string;
}

export interface LinkedInStatus {
  configured: boolean;
  apiConnected: boolean;
  profileUrl: string | null;
  displayName: string | null;
  headline: string | null;
  statusText: string | null;
  source: "linkedin_api" | "published_profile" | "not_configured";
  error: string | null;
  fetchedAt: string;
}

export function getPublishState(row: {
  is_published: boolean;
  has_unpublished_changes: boolean;
}): PublishState {
  if (!row.is_published) return "draft";
  if (row.has_unpublished_changes) return "draft_changes";
  return "published";
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
