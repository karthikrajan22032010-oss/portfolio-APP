import { z } from "zod";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

const optionalUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "URL must start with http:// or https://" },
  );

const optionalUuidSchema = z
  .string()
  .uuid()
  .nullable()
  .optional()
  .transform((v) => v ?? null);

const optionalDateSchema = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), {
    message: "Date must be YYYY-MM-DD",
  });

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required").max(80),
  password: z.string().min(1, "Password is required").max(200),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required").max(200),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(200),
});

export const profileSchema = z.object({
  full_name: z.string().trim().min(1, "Full name is required").max(120),
  headline: z.string().trim().max(180).default(""),
  department: z.string().trim().min(1, "Department is required").max(160),
  college: z.string().trim().min(1, "College name is required").max(200),
  status_label: z.string().trim().min(1, "Status label is required").max(80),
  graduation_year: z.string().trim().max(30).default(""),
  bio: z.string().trim().max(2500).default(""),
  location: z.string().trim().max(120).default(""),
  email: z
    .string()
    .trim()
    .max(160)
    .refine(
      (v) => !v || z.string().email().safeParse(v).success,
      "Please enter a valid email address",
    )
    .default(""),
  phone: z
    .string()
    .trim()
    .max(40)
    .refine((v) => !v || /^[0-9+\-\s()]{6,40}$/.test(v), "Invalid phone number")
    .default(""),
  profile_file_id: optionalUuidSchema,
  github_username: z
    .string()
    .trim()
    .max(60)
    .refine(
      (v) => !v || /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(v),
      "Invalid GitHub username",
    )
    .default(""),
  linkedin_url: optionalUrlSchema.default(""),
  linkedin_status: z.string().trim().max(140).default(""),
  linkedin_headline: z.string().trim().max(180).default(""),
});

export const certificateSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(160),
  issuer: z.string().trim().min(1, "Issuer is required").max(160),
  location: z.string().trim().max(120).default(""),
  issue_date: optionalDateSchema,
  credential_id: z.string().trim().max(120).default(""),
  credential_url: optionalUrlSchema.default(""),
  description: z.string().trim().max(1200).default(""),
  file_id: optionalUuidSchema,
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
});

export const markSheetSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(160),
  semester: z.string().trim().min(1, "Semester is required").max(60),
  academic_year: z.string().trim().max(40).default(""),
  sgpa: z.string().trim().max(20).default(""),
  percentage: z.string().trim().max(20).default(""),
  remarks: z.string().trim().max(600).default(""),
  file_id: optionalUuidSchema,
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
});

export const placementSchema = z.object({
  company_name: z.string().trim().min(1, "Company name is required").max(160),
  role: z.string().trim().min(1, "Role is required").max(160),
  package_lpa: z.string().trim().max(40).default(""),
  location: z.string().trim().max(120).default(""),
  placement_date: optionalDateSchema,
  employment_type: z.string().trim().max(60).default("Full-Time"),
  status_note: z.string().trim().max(600).default(""),
});

export const resumeSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(160),
  version_label: z.string().trim().max(40).default("v1.0"),
  summary: z.string().trim().max(800).default(""),
  is_primary: z.boolean().default(false),
  file_id: optionalUuidSchema,
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
});

export const contactSchema = z.object({
  sender_name: z.string().trim().min(2, "Name is required").max(120),
  sender_email: z.string().trim().email("Valid email is required").max(160),
  subject: z.string().trim().min(2, "Subject is required").max(180),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(4000),
});

export const publishActionSchema = z.object({
  action: z.enum(["publish", "unpublish", "discard"]),
});
