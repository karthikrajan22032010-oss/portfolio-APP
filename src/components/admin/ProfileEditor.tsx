"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { EyeOff, Rocket, RotateCcw, Save } from "lucide-react";
import { AutoSaveIndicator } from "@/components/admin/AutoSaveIndicator";
import { FileUploader } from "@/components/admin/FileUploader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { useAutoSave } from "@/hooks/useAutoSave";
import type { FileMeta, SiteProfileRecord } from "@/lib/types";
import { getPublishState } from "@/lib/types";

export function ProfileEditor() {
  const [record, setRecord] = useState<SiteProfileRecord | null>(null);
  const [form, setForm] = useState({
    full_name: "",
    headline: "",
    department: "",
    college: "",
    status_label: "",
    graduation_year: "",
    bio: "",
    location: "",
    email: "",
    phone: "",
    profile_file_id: null as string | null,
    github_username: "",
    linkedin_url: "",
    linkedin_status: "",
    linkedin_headline: "",
  });
  const [profileFile, setProfileFile] = useState<FileMeta | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null,
  );

  const hydrate = (p: SiteProfileRecord) => {
    setRecord(p);
    setForm({
      full_name: p.full_name,
      headline: p.headline,
      department: p.department,
      college: p.college,
      status_label: p.status_label,
      graduation_year: p.graduation_year,
      bio: p.bio,
      location: p.location,
      email: p.email,
      phone: p.phone,
      profile_file_id: p.profile_file_id,
      github_username: p.github_username,
      linkedin_url: p.linkedin_url,
      linkedin_status: p.linkedin_status,
      linkedin_headline: p.linkedin_headline,
    });
    setProfileFile(p.profile_file ?? null);
  };

  useEffect(() => {
    fetch("/api/admin/profile", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { profile?: SiteProfileRecord }) => {
        if (data.profile) hydrate(data.profile);
      })
      .catch(() => setNotice({ type: "err", text: "Unable to load profile." }));
  }, []);

  const autoSaveFn = useCallback(async (payload: typeof form) => {
    const res = await fetch("/api/admin/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { profile?: SiteProfileRecord };
    if (data.profile) setRecord(data.profile);
    return true;
  }, []);

  const autoSave = useAutoSave({
    data: form,
    enabled: Boolean(record) && !busy,
    debounceMs: 1200,
    onSave: autoSaveFn,
  });

  const saveDraft = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as {
        profile?: SiteProfileRecord;
        error?: string;
      };
      if (!res.ok || !data.profile) {
        setNotice({ type: "err", text: data.error || "Failed to save draft." });
        return;
      }
      hydrate(data.profile);
      autoSave.markClean(form);
      setNotice({
        type: "ok",
        text: "Saved as Draft. Public site stays unchanged until you click Publish.",
      });
    } finally {
      setBusy(false);
    }
  };

  const runAction = async (action: "publish" | "unpublish" | "discard") => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await res.json()) as {
        profile?: SiteProfileRecord;
        error?: string;
      };
      if (!res.ok || !data.profile) {
        setNotice({ type: "err", text: data.error || "Action failed." });
        return;
      }
      hydrate(data.profile);
      autoSave.markClean(form);
      setNotice({
        type: "ok",
        text:
          action === "publish"
            ? "Profile published! Changes are now live on the public portfolio."
            : action === "unpublish"
              ? "Profile unpublished and hidden from the live site."
              : "Draft edits discarded; restored to published snapshot.",
      });
    } finally {
      setBusy(false);
    }
  };

  if (!record) {
    return <div className="h-96 animate-pulse rounded-2xl bg-slate-200/70" />;
  }

  const state = getPublishState(record);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Hero &amp; About Profile
            </h1>
            <StatusBadge state={state} />
            <AutoSaveIndicator
              status={autoSave.status}
              lastSavedAt={autoSave.lastSavedAt}
            />
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Configure Department, College, ECE student status, profile picture, email, phone, and social links.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {record.is_published && record.has_unpublished_changes && (
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction("discard")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Discard Draft
            </button>
          )}
          {record.is_published && (
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction("unpublish")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
            >
              <EyeOff className="h-3.5 w-3.5" />
              Unpublish
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => runAction("publish")}
            className={`inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60 ${
              state !== "published" ? "ring-2 ring-emerald-400 ring-offset-2" : ""
            }`}
          >
            <Rocket className="h-3.5 w-3.5" />
            {state === "published" ? "Published" : "Publish to Live Site"}
          </button>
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

      <form
        onSubmit={saveDraft}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <FileUploader
          category="profile"
          label="Profile Picture"
          accept="image/png,image/jpeg,image/webp"
          hint="PNG, JPG, or WebP (max 10 MB). Validated via magic bytes."
          currentFile={profileFile}
          onUploaded={(f) => {
            setProfileFile(f);
            setForm((prev) => ({ ...prev, profile_file_id: f.id }));
          }}
          onClear={() => {
            setProfileFile(null);
            setForm((prev) => ({ ...prev, profile_file_id: null }));
          }}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Status Badge *
            </label>
            <input
              type="text"
              required
              value={form.status_label}
              onChange={(e) => setForm({ ...form, status_label: e.target.value })}
              placeholder="Diploma ECE Student"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Department *
            </label>
            <input
              type="text"
              required
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              College / Polytechnic *
            </label>
            <input
              type="text"
              required
              value={form.college}
              onChange={(e) => setForm({ ...form, college: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Graduation Year
            </label>
            <input
              type="text"
              value={form.graduation_year}
              onChange={(e) =>
                setForm({ ...form, graduation_year: e.target.value })
              }
              placeholder="2026"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Location
            </label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="Chennai, Tamil Nadu"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Email Address
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="student@example.com"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Phone Number
            </label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98765 43210"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Headline
          </label>
          <input
            type="text"
            value={form.headline}
            onChange={(e) => setForm({ ...form, headline: e.target.value })}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            About / Bio
          </label>
          <textarea
            rows={4}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
          />
        </div>

        <div className="border-t border-slate-100 pt-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">
            GitHub &amp; LinkedIn Public Integration Details
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                GitHub Username
              </label>
              <input
                type="text"
                value={form.github_username}
                onChange={(e) =>
                  setForm({ ...form, github_username: e.target.value })
                }
                placeholder="octocat"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                LinkedIn Profile URL
              </label>
              <input
                type="url"
                value={form.linkedin_url}
                onChange={(e) =>
                  setForm({ ...form, linkedin_url: e.target.value })
                }
                placeholder="https://linkedin.com/in/..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                LinkedIn Professional Status
              </label>
              <input
                type="text"
                value={form.linkedin_status}
                onChange={(e) =>
                  setForm({ ...form, linkedin_status: e.target.value })
                }
                placeholder="Open to ECE Internships"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                LinkedIn Headline
              </label>
              <input
                type="text"
                value={form.linkedin_headline}
                onChange={(e) =>
                  setForm({ ...form, linkedin_headline: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {busy ? "Saving..." : "Save as Draft"}
          </button>
        </div>
      </form>
    </div>
  );
}
