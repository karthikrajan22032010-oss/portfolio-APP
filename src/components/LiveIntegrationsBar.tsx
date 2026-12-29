"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  BadgeCheck,
  ExternalLink,
  GitCommitHorizontal,
  Github,
  Linkedin,
  RefreshCw,
} from "lucide-react";
import type { GitHubStatus, LinkedInStatus } from "@/lib/types";

function formatRelative(iso: string): string {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const min = Math.floor(diffMs / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function LiveIntegrationsBar({
  initialGitHub,
  initialLinkedIn,
}: {
  initialGitHub: GitHubStatus;
  initialLinkedIn: LinkedInStatus;
}) {
  const [github, setGithub] = useState<GitHubStatus>(initialGitHub);
  const [linkedin, setLinkedin] = useState<LinkedInStatus>(initialLinkedIn);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    try {
      const [ghRes, liRes] = await Promise.all([
        fetch("/api/integrations/github", { cache: "no-store" }),
        fetch("/api/integrations/linkedin", { cache: "no-store" }),
      ]);
      if (ghRes.ok) setGithub((await ghRes.json()) as GitHubStatus);
      if (liRes.ok) setLinkedin((await liRes.json()) as LinkedInStatus);
    } catch {
      // keep existing state on transient error
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    setGithub(initialGitHub);
    setLinkedin(initialLinkedIn);
  }, [initialGitHub, initialLinkedIn]);

  return (
    <div id="activity" className="scroll-mt-24">
      <div className="mb-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4" style={{ color: "var(--theme-primary)" }} />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--theme-ink)]">
            Live Engineering &amp; Platform Status
          </h2>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--theme-line)] bg-[var(--theme-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--theme-ink-muted)] transition hover:border-[var(--theme-primary)] disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* GitHub Live Badge Card */}
        <div className="rounded-2xl border border-[var(--theme-line)] bg-[var(--theme-surface)] p-5 shadow-xs transition hover:border-[var(--theme-primary)]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs">
                <Github className="h-5 w-5" />
              </div>
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[var(--theme-ink)]">
                  GitHub
                  {github.authenticated && (
                    <BadgeCheck className="h-4 w-4 text-emerald-500" aria-label="Token verified" />
                  )}
                </h3>
                <p className="font-mono text-xs text-[var(--theme-ink-muted)]">
                  {github.username ? `@${github.username}` : "Not configured"}
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                github.lastActivityAt
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  github.lastActivityAt ? "signal-dot bg-emerald-500" : "bg-slate-400"
                }`}
              />
              {github.lastActivityAt ? "Live Feed" : "Pending"}
            </span>
          </div>

          <div className="mt-4 rounded-xl border border-[var(--theme-line)] bg-[var(--theme-surface-alt)] p-3.5">
            {github.lastActivityAt ? (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--theme-ink-muted)]">
                  <GitCommitHorizontal className="h-4 w-4" style={{ color: "var(--theme-primary)" }} />
                  <span className="font-semibold text-[var(--theme-ink)]">
                    {github.lastActivityType || "Activity"}
                  </span>
                  <span>·</span>
                  <span className="font-mono" style={{ color: "var(--theme-primary)" }}>
                    {formatRelative(github.lastActivityAt)}
                  </span>
                </div>
                {github.lastRepo && (
                  <p className="font-mono text-xs text-[var(--theme-ink-muted)]">
                    Repo: {github.lastRepo}
                  </p>
                )}
                {github.lastMessage && (
                  <p className="truncate text-xs text-[var(--theme-ink)]">
                    &ldquo;{github.lastMessage}&rdquo;
                  </p>
                )}
                <p className="font-mono text-[11px] text-[var(--theme-ink-muted)]">
                  Updated: {new Date(github.lastActivityAt).toLocaleString()}
                </p>
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-[var(--theme-ink-muted)]">
                {github.error || "No public commits found yet."}
              </p>
            )}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {github.profileUrl && (
              <a
                href={github.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                <Github className="h-3.5 w-3.5" />
                Open Profile
                <ExternalLink className="h-3 w-3 opacity-80" />
              </a>
            )}
            {github.lastCommitUrl && (
              <a
                href={github.lastCommitUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--theme-line)] px-3 py-1.5 text-xs font-medium text-[var(--theme-ink)] hover:border-[var(--theme-primary)]"
              >
                Latest Commit
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>

        {/* LinkedIn Live Badge Card */}
        <div className="rounded-2xl border border-[var(--theme-line)] bg-[var(--theme-surface)] p-5 shadow-xs transition hover:border-[var(--theme-primary)]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0a66c2] text-white shadow-xs">
                <Linkedin className="h-5 w-5" />
              </div>
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[var(--theme-ink)]">
                  LinkedIn
                  {linkedin.apiConnected && (
                    <BadgeCheck className="h-4 w-4 text-sky-500" aria-label="OAuth verified" />
                  )}
                </h3>
                <p className="font-mono text-xs text-[var(--theme-ink-muted)]">
                  {linkedin.source === "linkedin_api"
                    ? "Verified via OAuth API"
                    : linkedin.source === "published_profile"
                      ? "Published Status"
                      : "Not configured"}
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                linkedin.configured
                  ? "bg-sky-50 text-sky-800 ring-1 ring-sky-200"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  linkedin.configured ? "bg-sky-600" : "bg-slate-400"
                }`}
              />
              {linkedin.apiConnected
                ? "OAuth Active"
                : linkedin.configured
                  ? "Active"
                  : "Pending"}
            </span>
          </div>

          <div className="mt-4 rounded-xl border border-[var(--theme-line)] bg-[var(--theme-surface-alt)] p-3.5">
            {linkedin.configured ? (
              <div className="space-y-1">
                {linkedin.displayName && (
                  <p className="text-xs font-semibold text-[var(--theme-ink)]">
                    {linkedin.displayName}
                  </p>
                )}
                {linkedin.headline && (
                  <p className="text-xs text-[var(--theme-ink-muted)]">
                    {linkedin.headline}
                  </p>
                )}
                {linkedin.statusText && (
                  <p className="mt-1.5 inline-flex items-center rounded-md bg-[var(--theme-surface)] px-2.5 py-1 text-xs font-medium text-[var(--theme-primary)] ring-1 ring-[var(--theme-line)]">
                    {linkedin.statusText}
                  </p>
                )}
                {linkedin.error && (
                  <p className="pt-1 text-[11px] text-amber-600">
                    API note: {linkedin.error}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-[var(--theme-ink-muted)]">
                {linkedin.error || "Configure LINKEDIN_PROFILE_URL in .env or Admin Profile."}
              </p>
            )}
          </div>

          {linkedin.profileUrl && (
            <div className="mt-3">
              <a
                href={linkedin.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0a66c2] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#084e96]"
              >
                <Linkedin className="h-3.5 w-3.5" />
                Connect on LinkedIn
                <ExternalLink className="h-3 w-3 opacity-80" />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
