import { NextResponse, type NextRequest } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import {
  assertSameOrigin,
  clearSessionCookie,
  destroyAdminSession,
  getSessionFromToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json(
      { error: "Cross-origin request blocked." },
      { status: 403 },
    );
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    const admin = await getSessionFromToken(token).catch(() => null);
    await destroyAdminSession(token).catch(() => {});
    if (admin) {
      await logAuditEvent({
        userId: admin.id,
        action: "LOGOUT",
        entityType: "session",
        summary: `Admin "${admin.username}" signed out.`,
      });
    }
  }

  const response = NextResponse.json({ ok: true });
  clearSessionCookie(response);
  return response;
}
