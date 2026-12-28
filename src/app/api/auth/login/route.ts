import { NextResponse, type NextRequest } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import {
  assertSameOrigin,
  attachSessionCookie,
  checkLoginRateLimit,
  clearLoginFailures,
  createAdminSession,
  recordLoginFailure,
} from "@/lib/auth";
import { ensureDatabaseReady } from "@/lib/bootstrap";
import { verifyPassword } from "@/lib/crypto";
import { query } from "@/lib/db";
import { loginSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json(
      { error: "Cross-origin request blocked." },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid credentials payload." },
      { status: 400 },
    );
  }

  const { username, password } = parsed.data;
  const rate = checkLoginRateLimit(request, username);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Too many failed login attempts. Try again in ${rate.retryAfterSec ?? 60}s.`,
      },
      { status: 429 },
    );
  }

  try {
    await ensureDatabaseReady();
  } catch (err) {
    console.error("Database connection error during login:", err);
    return NextResponse.json(
      { error: "Database is not connected. Verify DATABASE_URL and try again." },
      { status: 503 },
    );
  }

  const res = await query<{
    id: string;
    username: string;
    password_hash: string;
    role: string;
  }>(
    "SELECT id, username, password_hash, role FROM users WHERE username = $1 LIMIT 1",
    [username],
  ).catch((err) => {
    console.error("User lookup failed during login:", err);
    return null;
  });

  if (!res) {
    return NextResponse.json(
      { error: "Unable to query database. Please try again shortly." },
      { status: 503 },
    );
  }

  const user = res.rows[0];
  if (!user || !verifyPassword(password, user.password_hash)) {
    recordLoginFailure(request, username);
    return NextResponse.json(
      { error: "Invalid username or password." },
      { status: 401 },
    );
  }

  clearLoginFailures(request, username);

  const { token, expiresAt } = await createAdminSession(
    user.id,
    request.headers.get("user-agent"),
  );

  await logAuditEvent({
    userId: user.id,
    action: "LOGIN",
    entityType: "session",
    summary: `Admin "${user.username}" signed in.`,
  });

  const response = NextResponse.json({
    user: { id: user.id, username: user.username, role: user.role },
  });
  attachSessionCookie(response, token, expiresAt);
  return response;
}
