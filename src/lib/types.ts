export type FileCategory =
  | "profile"
  | "certificate"
  | "marksheet"
  | "resume"
  | "public_logo"
  | "admin_logo"
  | "background";

export type PublishState = "draft" | "published" | "draft_changes";

export type InstitutionLevel =
  | "school"
  | "college"
  | "diploma"
  | "polytechnic"
  | "hsc"
  | "sslc"
  | "external";

export type AwardTier =
  | "first_prize"
  | "second_prize"
  | "third_prize"
  | "merit"
  | "completion"
  | "participation";

export type BackgroundMode = "solid" | "gradient" | "pcb_grid" | "image";

export type AnimationIntensity = "minimal" | "subtle" | "balanced";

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

export interface SiteSettingsData {
  public_logo_file_id: string | null;
  admin_logo_file_id: string | null;
  theme_preset: string;
  primary_color: string;
  accent_color: string;
  canvas_color: string;
  surface_color: string;
  text_color: string;
  muted_text_color: string;
  background_mode: BackgroundMode;
  gradient_from: string;
  gradient_to: string;
  gradient_angle: number;
  background_file_id: string | null;
  background_opacity: number;
  background_blur: number;
  enable_3d: boolean;
  animation_intensity: AnimationIntensity;
}

export interface SiteSettingsRecord extends SiteSettingsData {
  id: number;
  is_published: boolean;
  has_unpublished_changes: boolean;
  published_snapshot: SiteSettingsData | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  public_logo_file?: FileMeta | null;
  admin_logo_file?: FileMeta | null;
  background_file?: FileMeta | null;
}

export interface PublishedSiteSettings extends SiteSettingsData {
  public_logo_url: string;
  admin_logo_url: string;
  background_url: string | null;
  published_at: string | null;
}

export interface CertificateData {
  title: string;
  issuer: string;
  location: string;
  issue_date: string | null;
  credential_id: string;
  credential_url: string;
  description: string;
  institution_level: InstitutionLevel;
  award_tier: AwardTier;
  category: string;
  tags: string[];
  ocr_raw_text: string;
  ocr_confidence: number | null;
  ocr_source: string;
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

export interface MarkSheetSubject {
  code: string;
  name: string;
  marks_obtained: number | null;
  max_marks: number | null;
  grade: string;
  grade_point: number | null;
  status: string;
}

export interface MarkSheetData {
  title: string;
  semester: string;
  academic_year: string;
  institution_level: InstitutionLevel;
  sgpa: string;
  cgpa: string;
  percentage: string;
  total_marks: number | null;
  max_total_marks: number | null;
  subjects: MarkSheetSubject[];
  auto_calculated: boolean;
  ocr_raw_text: string;
  ocr_confidence: number | null;
  ocr_source: string;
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
  settings: PublishedSiteSettings;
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

export function awardTierLabel(tier: AwardTier): string {
  switch (tier) {
    case "first_prize":
      return "1st Prize";
    case "second_prize":
      return "2nd Prize";
    case "third_prize":
      return "3rd Prize";
    case "merit":
      return "Merit";
    case "completion":
      return "Completion";
    default:
      return "Participation";
  }
}

export function institutionLabel(level: InstitutionLevel): string {
  switch (level) {
    case "school":
      return "School";
    case "college":
      return "College";
    case "diploma":
      return "Diploma";
    case "polytechnic":
      return "Polytechnic";
    case "hsc":
      return "12th / HSC";
    case "sslc":
      return "10th / SSLC";
    default:
      return "External / Online";
  }
}
