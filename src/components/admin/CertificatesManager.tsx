"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Award,
  EyeOff,
  MapPin,
  Pencil,
  Plus,
  Rocket,
  RotateCcw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { FileUploader } from "@/components/admin/FileUploader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import type { CertificateRecord, FileMeta } from "@/lib/types";
import { getPublishState } from "@/lib/types";

const EMPTY_FORM = {
  title: "",
  issuer: "",
  location: "",
  issue_date: "",
  credential_id: "",
  credential_url: "",
  description: "",
  file_id: null as string | null,
  sort_order: 0,
};

export function CertificatesManager() {
  const [items, setItems] = useState<CertificateRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploadedFile, setUploadedFile] = useState<FileMeta | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null,
  );

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/certificates", { cache: "no-store" });
      const data = (await res.json()) as { items?: CertificateRecord[] };
      setItems(data.items ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setUploadedFile(null);
    setShowForm(true);
    setNotice(null);
  };

  const openEdit = (item: CertificateRecord) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      issuer: item.issuer,
      location: item.location,
      issue_date: item.issue_date ?? "",
      credential_id: item.credential_id,
      credential_url: item.credential_url,
      description: item.description,
      file_id: item.file_id,
      sort_order: item.sort_order,
    });
    setUploadedFile(item.file ?? null);
    setShowForm(true);
    setNotice(null);
  };

  const saveDraft = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const url = editingId
        ? `/api/admin/certificates/${editingId}`
        : "/api/admin/certificates";
      const method = editingId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          issue_date: form.issue_date || null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({ type: "err", text: data.error || "Failed to save draft." });
        return;
      }
      setShowForm(false);
      setEditingId(null);
      await load();
      setNotice({
        type: "ok",
        text: "Certificate saved as Draft. Click Publish to make it visible on the live site.",
      });
    } finally {
      setBusy(false);
    }
  };

  const runAction = async (
    id: string,
    action: "publish" | "unpublish" | "discard",
  ) => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/certificates/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({ type: "err", text: data.error || "Action failed." });
        return;
      }
      await load();
      setNotice({
        type: "ok",
        text:
          action === "publish"
            ? "Certificate published to the live portfolio."
            : action === "unpublish"
              ? "Certificate unpublished and hidden from visitors."
              : "Draft edits discarded.",
      });
    } finally {
      setBusy(false);
    }
  };

  const removeItem = async (id: string, title: string) => {
    if (!window.confirm(`Delete certificate "${title}" permanently?`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/certificates/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await load();
        setNotice({ type: "ok", text: `Deleted "${title}".` });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Certificates
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Upload certificates with location tags. All additions and edits save as Draft first.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" />
          Add Certificate (Draft)
        </button>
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

      {showForm && (
        <form
          onSubmit={saveDraft}
          className="space-y-4 rounded-2xl border border-teal-200 bg-white p-6 shadow-md"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              {editingId ? "Edit Certificate (Saves as Draft)" : "New Certificate Draft"}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Title *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Embedded C & STM32 Workshop"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Issuing Organization *
              </label>
              <input
                type="text"
                required
                value={form.issuer}
                onChange={(e) => setForm({ ...form, issuer: e.target.value })}
                placeholder="IEEE Student Branch / NPTEL"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Location Tag
              </label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Chennai, India / Online"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Issue Date
              </label>
              <input
                type="date"
                value={form.issue_date}
                onChange={(e) => setForm({ ...form, issue_date: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Credential ID
              </label>
              <input
                type="text"
                value={form.credential_id}
                onChange={(e) =>
                  setForm({ ...form, credential_id: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Verification URL
              </label>
              <input
                type="url"
                value={form.credential_url}
                onChange={(e) =>
                  setForm({ ...form, credential_url: e.target.value })
                }
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
            />
          </div>

          <FileUploader
            category="certificate"
            label="Certificate File (Image or PDF)"
            accept="image/png,image/jpeg,image/webp,application/pdf"
            hint="PNG, JPG, WebP, or PDF (max 10 MB)."
            currentFile={uploadedFile}
            onUploaded={(f) => {
              setUploadedFile(f);
              setForm((prev) => ({ ...prev, file_id: f.id }));
            }}
            onClear={() => {
              setUploadedFile(null);
              setForm((prev) => ({ ...prev, file_id: null }));
            }}
          />

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              Save as Draft
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-slate-200/70" />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Award className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-800">
            No certificates added yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Add your first certificate draft above to get started.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const state = getPublishState(item);
            return (
              <div
                key={item.id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-900">
                      {item.title}
                    </h3>
                    <StatusBadge state={state} />
                    {item.location && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                        <MapPin className="h-3 w-3" />
                        {item.location}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600">
                    {item.issuer}
                    {item.issue_date ? ` · ${item.issue_date}` : ""}
                    {item.file ? ` · File: ${item.file.original_name}` : " · No file attached"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {state !== "published" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => runAction(item.id, "publish")}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      <Rocket className="h-3.5 w-3.5" />
                      Publish
                    </button>
                  )}
                  {item.is_published && item.has_unpublished_changes && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => runAction(item.id, "discard")}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Discard
                    </button>
                  )}
                  {item.is_published && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => runAction(item.id, "unpublish")}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      Unpublish
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id, item.title)}
                    aria-label="Delete certificate"
                    className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
