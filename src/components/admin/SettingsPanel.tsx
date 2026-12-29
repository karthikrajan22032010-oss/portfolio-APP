"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, KeyRound, ShieldAlert, ShieldCheck } from "lucide-react";
import type { AuditLogRecord } from "@/lib/types";

interface OverviewMini {
  integrations: {
    github: { usernameSet: boolean; tokenSet: boolean; defaultRepoSet: boolean };
    linkedin: { profileUrlSet: boolean; accessTokenSet: boolean };
    sendgrid: { apiKeySet: boolean; fromEmailSet: boolean; toEmailSet: boolean };
    ocrLlm?: { apiUrlSet: boolean; apiKeySet: boolean; model: string };
    security: { sessionSecretSet: boolean; cookieSecure: boolean; databaseSsl: boolean };
  };
  auditLogs: AuditLogRecord[];
}

export function SettingsPanel() {
  const [overview, setOverview] = useState<OverviewMini | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null,
  );

  useEffect(() => {
    fetch("/api/admin/overview", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: OverviewMini) => setOverview(data))
      .catch(() => {});
  }, []);

  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (newPassword !== confirmPassword) {
      setNotice({ type: "err", text: "New passwords do not match." });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({ type: "err", text: data.error || "Password update failed." });
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setNotice({
        type: "ok",
        text: "Password updated successfully. Other active admin sessions have been revoked.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Security, API Keys &amp; Audit Logs
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          All API credentials (GitHub, LinkedIn, SendGrid) live exclusively in server-side environment variables.
        </p>
      </div>

      {/* Password Rotation */}
      <form
        onSubmit={changePassword}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <KeyRound className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Change Admin Password
            </h2>
            <p className="text-xs text-slate-500">
              Stored hashed with scrypt + random 16-byte salt inside PostgreSQL.
            </p>
          </div>
        </div>

        {notice && (
          <div
            className={`rounded-xl border px-4 py-3 text-sm ${
              notice.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            {notice.text}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              New Password (8+ chars)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {busy ? "Updating..." : "Update Password"}
        </button>
      </form>

      {/* Env status check (never exposes actual secret values!) */}
      {overview && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-teal-700" />
            <h2 className="text-base font-semibold text-slate-900">
              Environment Variable Checklist
            </h2>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 text-xs">
            {[
              ["GITHUB_USERNAME", overview.integrations.github.usernameSet],
              ["GITHUB_TOKEN", overview.integrations.github.tokenSet],
              ["GITHUB_DEFAULT_REPO", overview.integrations.github.defaultRepoSet],
              ["LINKEDIN_PROFILE_URL", overview.integrations.linkedin.profileUrlSet],
              ["LINKEDIN_ACCESS_TOKEN", overview.integrations.linkedin.accessTokenSet],
              ["SENDGRID_API_KEY", overview.integrations.sendgrid.apiKeySet],
              ["SENDGRID_FROM_EMAIL", overview.integrations.sendgrid.fromEmailSet],
              ["SENDGRID_TO_EMAIL", overview.integrations.sendgrid.toEmailSet],
              ["OCR_LLM_API_URL (Optional AI)", Boolean(overview.integrations.ocrLlm?.apiUrlSet)],
              ["OCR_LLM_API_KEY (Optional AI)", Boolean(overview.integrations.ocrLlm?.apiKeySet)],
              ["SESSION_SECRET", overview.integrations.security.sessionSecretSet],
              ["COOKIE_SECURE=true", overview.integrations.security.cookieSecure],
              ["DATABASE_SSL=true", overview.integrations.security.databaseSsl],
            ].map(([name, isSet]) => (
              <div
                key={String(name)}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5"
              >
                <span className="font-mono text-slate-700">{name}</span>
                {isSet ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Set
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Unset
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Audit log table */}
      {overview && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            Admin Audit Log
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 font-mono text-[10px] uppercase text-slate-500">
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2 pr-4">Action</th>
                  <th className="py-2 pr-4">Entity</th>
                  <th className="py-2">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overview.auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 pr-4 font-mono text-[11px] whitespace-nowrap text-slate-500">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-800">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-slate-600">
                      {log.entity_type}
                    </td>
                    <td className="py-2.5 text-slate-700">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
