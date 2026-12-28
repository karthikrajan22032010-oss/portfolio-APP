"use client";

import { useEffect, useState } from "react";
import {
  Activity,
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
    <section id="activity" className="scroll-mt-24">
      <div className="mb-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-teal-700" />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-700">
            Live Engineering &amp; Professional Status
          </h2>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* GitHub Live Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-200">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                <Github className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  GitHub Activity
                </h3>
                <p className="font-mono text-xs text-slate-500">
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
                  github.lastActivityAt
                    ? "signal-dot bg-emerald-500"
                    : "bg-slate-400"
                }`}
              />
              {github.lastActivityAt ? "Live Feed" : "Pending Config"}
            </span>
          </div>

          <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
            {github.lastActivityAt ? (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <GitCommitHorizontal className="h-4 w-4 text-teal-700" />
                  <span className="font-semibold text-slate-900">
                    {github.lastActivityType || "Activity"}
                  </span>
                  <span>·</span>
                  <span className="font-mono text-teal-800">
                    {formatRelative(github.lastActivityAt)}
                  </span>
                </div>
                {github.lastRepo && (
                  <p className="font-mono text-xs text-slate-600">
                    Repo: {github.lastRepo}
                  </p>
                )}
                {github.lastMessage && (
                  <p className="truncate text-xs text-slate-700">
                    &ldquo;{github.lastMessage}&rdquo;
                  </p>
                )}
                <p className="font-mono text-[11px] text-slate-400">
                  Timestamp: {new Date(github.lastActivityAt).toLocaleString()}
                </p>
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-slate-500">
                {github.error ||
                  "No public activity found yet. Push commits or configure GITHUB_USERNAME & GITHUB_TOKEN in .env."}
              </p>
            )}
          </div>

          {(github.lastCommitUrl || github.profileUrl) && (
            <div className="mt-3 flex flex-wrap gap-3">
              {github.lastCommitUrl && (
                <a
                  href={github.lastCommitUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-900 hover:underline"
                >
                  View latest commit
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {github.profileUrl && (
                <a
                  href={github.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline"
                >
                  GitHub profile
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}
        </div>

        {/* LinkedIn Status Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-200">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0a66c2] text-white">
                <Linkedin className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  LinkedIn Profile Status
                </h3>
                <p className="font-mono text-xs text-slate-500">
                  {linkedin.source === "linkedin_api"
                    ? "Verified via LinkedIn API"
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
                  ? "Profile Active"
                  : "Pending Config"}
            </span>
          </div>

          <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
            {linkedin.configured ? (
              <div className="space-y-1">
                {linkedin.displayName && (
                  <p className="text-xs font-semibold text-slate-900">
                    {linkedin.displayName}
                  </p>
                )}
                {linkedin.headline && (
                  <p className="text-xs text-slate-600">{linkedin.headline}</p>
                )}
                {linkedin.statusText && (
                  <p className="mt-1.5 inline-flex items-center rounded-md bg-white px-2.5 py-1 text-xs font-medium text-teal-800 ring-1 ring-teal-200/70">
                    {linkedin.statusText}
                  </p>
                )}
                {linkedin.error && (
                  <p className="pt-1 text-[11px] text-amber-700">
                    API note: {linkedin.error}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-slate-500">
                {linkedin.error ||
                  "Configure LINKEDIN_PROFILE_URL or LINKEDIN_ACCESS_TOKEN in .env, or publish LinkedIn status from Admin -> Profile."}
              </p>
            )}
          </div>

          {linkedin.profileUrl && (
            <div className="mt-3">
              <a
                href={linkedin.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0a66c2] hover:underline"
              >
                Connect on LinkedIn
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
