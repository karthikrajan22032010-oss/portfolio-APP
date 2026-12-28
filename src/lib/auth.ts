import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { ensureDatabaseReady } from "@/lib/bootstrap";
import { generateSessionToken, hashSessionToken } from "@/lib/crypto";
import { query } from "@/lib/db";

export const SESSION_COOKIE_NAME = "ece_admin_session";

export interface AuthenticatedAdmin {
  id: string;
  username: string;
  role: string;
  sessionId: string;
}

// Simple in-memory rate limiter for brute-force protection on /api/auth/login.
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 15 * 60 * 1000;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function getClientKey(request: NextRequest, username: string): string {
  const fwd = request.headers.get("x-forwarded-for");
  const ip = fwd ? fwd.split(",")[0]?.trim() || "unknown" : "unknown";
  return `${ip}:${username.toLowerCase()}`;
}

export function checkLoginRateLimit(
  request: NextRequest,
  username: string,
): { allowed: boolean; retryAfterSec?: number } {
  const key = getClientKey(request, username);
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    return { allowed: true };
  }
  if (entry.count >= MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSec: Math.ceil((entry.resetAt - now) / 1000),
    };
  }
  return { allowed: true };
}

export function recordLoginFailure(request: NextRequest, username: string): void {
  const key = getClientKey(request, username);
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export function clearLoginFailures(request: NextRequest, username: string): void {
  loginAttempts.delete(getClientKey(request, username));
}

export function getSessionTtlSeconds(): number {
  const hours = Number(process.env.SESSION_TTL_HOURS || "168");
  if (!Number.isFinite(hours) || hours < 1) return 168 * 3600;
  return Math.floor(hours * 3600);
}

export function isCookieSecure(): boolean {
  return process.env.COOKIE_SECURE === "true";
}

export async function createAdminSession(
  userId: string,
  userAgent: string | null,
): Promise<{ token: string; expiresAt: Date }> {
  await ensureDatabaseReady();
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const ttlSec = getSessionTtlSeconds();
  const expiresAt = new Date(Date.now() + ttlSec * 1000);

  // Clean up expired sessions opportunistically.
  await query("DELETE FROM sessions WHERE expires_at <= NOW()");

  await query(
    `INSERT INTO sessions (user_id, token_hash, user_agent, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [userId, tokenHash, userAgent?.slice(0, 300) ?? null, expiresAt.toISOString()],
  );

  return { token, expiresAt };
}

export async function destroyAdminSession(token: string): Promise<void> {
  await ensureDatabaseReady();
  const tokenHash = hashSessionToken(token);
  await query("DELETE FROM sessions WHERE token_hash = $1", [tokenHash]);
}

export async function destroyOtherAdminSessions(
  userId: string,
  keepSessionId: string,
): Promise<void> {
  await query("DELETE FROM sessions WHERE user_id = $1 AND id <> $2", [
    userId,
    keepSessionId,
  ]);
}

export async function getSessionFromToken(
  token: string | undefined,
): Promise<AuthenticatedAdmin | null> {
  if (!token || token.length < 20) return null;
  await ensureDatabaseReady();

  const tokenHash = hashSessionToken(token);
  const res = await query<{
    session_id: string;
    user_id: string;
    username: string;
    role: string;
  }>(
    `SELECT s.id AS session_id, u.id AS user_id, u.username, u.role
     FROM sessions s
     INNER JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > NOW()
     LIMIT 1`,
    [tokenHash],
  );

  const row = res.rows[0];
  if (!row) return null;

  await query("UPDATE sessions SET last_seen_at = NOW() WHERE id = $1", [
    row.session_id,
  ]).catch(() => {});

  return {
    id: row.user_id,
    username: row.username,
    role: row.role,
    sessionId: row.session_id,
  };
}

export async function getServerAdmin(): Promise<AuthenticatedAdmin | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return getSessionFromToken(token);
}

export function assertSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) {
    // Allow non-browser same-origin requests without Origin header (e.g. curl/health).
    return true;
  }

  let originHost: string;
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return false;
  }

  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  const host = request.headers.get("host")?.trim().toLowerCase();

  if (forwardedHost && originHost === forwardedHost) return true;
  if (host && originHost === host) return true;

  if (process.env.APP_URL) {
    try {
      const configuredHost = new URL(process.env.APP_URL).host.toLowerCase();
      if (originHost === configuredHost) return true;
    } catch {
      // ignore invalid APP_URL
    }
  }

  return false;
}

export async function requireAdmin(
  request: NextRequest,
  options?: { checkOrigin?: boolean },
): Promise<
  | { admin: AuthenticatedAdmin; errorResponse?: undefined }
  | { admin?: undefined; errorResponse: NextResponse }
> {
  if (options?.checkOrigin && !assertSameOrigin(request)) {
    return {
      errorResponse: NextResponse.json(
        { error: "Cross-origin request blocked." },
        { status: 403 },
      ),
    };
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const admin = await getSessionFromToken(token);
  if (!admin) {
    return {
      errorResponse: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      ),
    };
  }

  return { admin };
}

export function attachSessionCookie(
  response: NextResponse,
  token: string,
  expiresAt: Date,
): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isCookieSecure(),
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isCookieSecure(),
    path: "/",
    maxAge: 0,
  });
}
