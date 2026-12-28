import { NextResponse, type NextRequest } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { destroyOtherAdminSessions, requireAdmin } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/crypto";
import { query } from "@/lib/db";
import { changePasswordSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request, { checkOrigin: true });
  if (auth.errorResponse) return auth.errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid password input." },
      { status: 400 },
    );
  }

  const userRes = await query<{ password_hash: string }>(
    "SELECT password_hash FROM users WHERE id = $1 LIMIT 1",
    [auth.admin.id],
  );
  const row = userRes.rows[0];
  if (!row || !verifyPassword(parsed.data.currentPassword, row.password_hash)) {
    return NextResponse.json(
      { error: "Current password is incorrect." },
      { status: 400 },
    );
  }

  const newHash = hashPassword(parsed.data.newPassword);
  await query(
    "UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2",
    [newHash, auth.admin.id],
  );
  await destroyOtherAdminSessions(auth.admin.id, auth.admin.sessionId);

  await logAuditEvent({
    userId: auth.admin.id,
    action: "PASSWORD_CHANGE",
    entityType: "user",
    entityId: auth.admin.id,
    summary: "Admin password updated; other sessions revoked.",
  });

  return NextResponse.json({ ok: true });
}
