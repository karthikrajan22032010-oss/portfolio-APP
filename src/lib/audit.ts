import { query } from "@/lib/db";

export type AuditAction =
  | "LOGIN"
  | "LOGOUT"
  | "PASSWORD_CHANGE"
  | "UPLOAD"
  | "CREATE_DRAFT"
  | "UPDATE_DRAFT"
  | "PUBLISH"
  | "UNPUBLISH"
  | "DISCARD_DRAFT"
  | "DELETE";

export async function logAuditEvent(params: {
  userId: string | null;
  action: AuditAction;
  entityType: string;
  entityId?: string | null;
  summary: string;
}): Promise<void> {
  try {
    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, summary)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        params.userId,
        params.action,
        params.entityType,
        params.entityId ?? null,
        params.summary,
      ],
    );
  } catch (err) {
    console.error("Failed to write audit log:", err);
  }
}
