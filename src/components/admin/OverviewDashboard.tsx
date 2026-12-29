"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  FileCheck2,
  FileText,
  Mail,
  Palette,
  ShieldAlert,
  UserCircle2,
} from "lucide-react";
import { StatusBadge } from "@/components/admin/StatusBadge";
import type { AuditLogRecord } from "@/lib/types";

interface SectionCount {
  total: number;
  published: number;
  drafts: number;
  pendingChanges: number;
}

interface OverviewPayload {
  profile: {
    isPublished: boolean;
    hasUnpublishedChanges: boolean;
    publishedAt: string | null;
    updatedAt: string | null;
  };
  settings?: {
    isPublished: boolean;
    hasUnpublishedChanges: boolean;
    publishedAt: string | null;
  };
  sections: {
    certificates: SectionCount;
    markSheets: SectionCount;
    placements: SectionCount;
    resumes: SectionCount;
  };
  messagesCount: number;
  totalUnpublished: number;
  integrations: {
    github: { usernameSet: boolean; tokenSet: boolean; defaultRepoSet: boolean };
    linkedin: { profileUrlSet: boolean; accessTokenSet: boolean };
    sendgrid: { apiKeySet: boolean; fromEmailSet: boolean; toEmailSet: boolean };
    security: { sessionSecretSet: boolean; cookieSecure: boolean; databaseSsl: boolean };
  };
  auditLogs: AuditLogRecord[];
}

export function OverviewDashboard() {
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/overview", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load dashboard overview.");
        return (await res.json()) as OverviewPayload;
      })
      .then(setData)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Unable to load overview."),
      );
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-2xl bg-slate-200/70" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      </div>
    );
  }

  const profileState = !data.profile.isPublished
    ? "draft"
    : data.profile.hasUnpublishedChanges
      ? "draft_changes"
      : "published";

  const cards = [
    {
      title: "Certificates",
      href: "/admin/certificates",
      icon: Award,
      counts: data.sections.certificates,
    },
    {
      title: "Mark Sheets",
      href: "/admin/mark-sheets",
      icon: FileCheck2,
      counts: data.sections.markSheets,
    },
    {
      title: "Placement Status",
      href: "/admin/placement",
      icon: BriefcaseBusiness,
      counts: data.sections.placements,
    },
    {
      title: "Resumes",
      href: "/admin/resumes",
      icon: FileText,
      counts: data.sections.resumes,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Portfolio Overview
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Everything created or edited stays hidden as a draft until you explicitly click{" "}
          <strong className="text-slate-900">Publish</strong>.
        </p>
      </div>

      {/* Pending draft alert banner */}
      {data.totalUnpublished > 0 ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <p className="text-sm font-semibold text-amber-900">
                {data.totalUnpublished} item
                {data.totalUnpublished === 1 ? "" : "s"} waiting for review &amp;
                publish
              </p>
              <p className="text-xs text-amber-800/90">
                Draft entries and unpublished edits are completely invisible on the public site.
              </p>
            </div>
          </div>
          <Link
            href="/admin/profile"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800"
          >
            Review Profile
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          All saved content is currently published and synchronized with the live site.
        </div>
      )}

      {/* Hero/About + Brand/Theme Studio quick links */}
      <div className="grid gap-4 md:grid-cols-2">
        <Link
          href="/admin/profile"
          className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-300"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <UserCircle2 className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900">
                  Hero &amp; About Profile
                </h2>
                <StatusBadge state={profileState} />
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                {data.profile.publishedAt
                  ? `Published ${new Date(data.profile.publishedAt).toLocaleString()}`
                  : "Not published yet — click to edit & publish."}
              </p>
            </div>
          </div>
        </Link>

        <Link
          href="/admin/appearance"
          className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-300"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Palette className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900">
                  Brand Logos &amp; Theme Studio
                </h2>
                <StatusBadge
                  state={
                    !data.settings?.isPublished
                      ? "draft"
                      : data.settings.hasUnpublishedChanges
                        ? "draft_changes"
                        : "published"
                  }
                />
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Dual logos, color tokens, backgrounds &amp; 3D hero toggle.
              </p>
            </div>
          </div>
        </Link>
      </div>

      {/* Section Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          const pending = card.counts.drafts + card.counts.pendingChanges;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-teal-300"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-teal-700">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                {pending > 0 && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-800">
                    {pending} draft
                  </span>
                )}
              </div>
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                {card.title}
              </h3>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900">
                {card.counts.published}
                <span className="ml-1.5 text-xs font-normal text-slate-500">
                  / {card.counts.total} live
                </span>
              </p>
            </Link>
          );
        })}
      </div>

      {/* Environment Integration Health + Messages */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              API Keys &amp; Env Status
            </h2>
            <Link
              href="/admin/settings"
              className="text-xs font-medium text-teal-700 hover:underline"
            >
              Settings
            </Link>
          </div>
          <div className="space-y-2.5 text-xs">
            {[
              {
                label: "GitHub API Token",
                ok: data.integrations.github.tokenSet,
                note: data.integrations.github.usernameSet
                  ? "Username set"
                  : "Set GITHUB_USERNAME",
              },
              {
                label: "LinkedIn OAuth Token",
                ok: data.integrations.linkedin.accessTokenSet,
                note: data.integrations.linkedin.profileUrlSet
                  ? "Profile URL set"
                  : "Optional fallback via Profile",
              },
              {
                label: "SendGrid API Key",
                ok:
                  data.integrations.sendgrid.apiKeySet &&
                  data.integrations.sendgrid.fromEmailSet &&
                  data.integrations.sendgrid.toEmailSet,
                note: "Required for email forwarding",
              },
              {
                label: "Session Secret",
                ok: data.integrations.security.sessionSecretSet,
                note: "Recommended for production",
              },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
              >
                <div>
                  <p className="font-semibold text-slate-800">{row.label}</p>
                  <p className="text-[11px] text-slate-500">{row.note}</p>
                </div>
                {row.ok ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" />
                    Configured
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                    <ShieldAlert className="h-3 w-3" />
                    Not set
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Mail className="h-4 w-4 text-teal-700" />
              Recent Admin Activity
            </h2>
            <Link
              href="/admin/messages"
              className="rounded-full bg-teal-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-teal-800"
            >
              {data.messagesCount} inquiries
            </Link>
          </div>
          {data.auditLogs.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No audit events logged yet.
            </p>
          ) : (
            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {data.auditLogs.slice(0, 10).map((log) => (
                <div
                  key={log.id}
                  className="rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold text-teal-800">
                      {log.action}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-0.5 text-slate-700">{log.summary}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
