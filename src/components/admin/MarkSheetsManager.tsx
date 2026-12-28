"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  EyeOff,
  FileCheck2,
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
import type { FileMeta, MarkSheetRecord } from "@/lib/types";
import { getPublishState } from "@/lib/types";

const EMPTY_FORM = {
  title: "",
  semester: "",
  academic_year: "",
  sgpa: "",
  percentage: "",
  remarks: "",
  file_id: null as string | null,
  sort_order: 0,
};

export function MarkSheetsManager() {
  const [items, setItems] = useState<MarkSheetRecord[]>([]);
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
      const res = await fetch("/api/admin/mark-sheets", { cache: "no-store" });
      const data = (await res.json()) as { items?: MarkSheetRecord[] };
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

  const openEdit = (item: MarkSheetRecord) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      semester: item.semester,
      academic_year: item.academic_year,
      sgpa: item.sgpa,
      percentage: item.percentage,
      remarks: item.remarks,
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
        ? `/api/admin/mark-sheets/${editingId}`
        : "/api/admin/mark-sheets";
      const res = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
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
        text: "Mark sheet saved as Draft. File remains private until Publish.",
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
      const res = await fetch(`/api/admin/mark-sheets/${id}`, {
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
            ? "Mark sheet published to live site."
            : action === "unpublish"
              ? "Mark sheet unpublished and file access locked."
              : "Draft edits discarded.",
      });
    } finally {
      setBusy(false);
    }
  };

  const removeItem = async (id: string, title: string) => {
    if (!window.confirm(`Delete mark sheet "${title}" permanently?`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/mark-sheets/${id}`, {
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
            College Mark Sheets
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Upload semester mark sheets securely. Unpublished files cannot be accessed by public URLs.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" />
          Add Mark Sheet (Draft)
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
              {editingId ? "Edit Mark Sheet (Draft)" : "New Mark Sheet Draft"}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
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
                placeholder="Diploma ECE Semester IV Statement"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Semester *
              </label>
              <input
                type="text"
                required
                value={form.semester}
                onChange={(e) => setForm({ ...form, semester: e.target.value })}
                placeholder="Semester 4"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Academic Year
              </label>
              <input
                type="text"
                value={form.academic_year}
                onChange={(e) =>
                  setForm({ ...form, academic_year: e.target.value })
                }
                placeholder="2024–2025"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                SGPA / GPA
              </label>
              <input
                type="text"
                value={form.sgpa}
                onChange={(e) => setForm({ ...form, sgpa: e.target.value })}
                placeholder="8.9 / 10"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Percentage
              </label>
              <input
                type="text"
                value={form.percentage}
                onChange={(e) => setForm({ ...form, percentage: e.target.value })}
                placeholder="86.5%"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Sort Order
              </label>
              <input
                type="number"
                min={0}
                value={form.sort_order}
                onChange={(e) =>
                  setForm({ ...form, sort_order: Number(e.target.value) || 0 })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Remarks
            </label>
            <textarea
              rows={2}
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              placeholder="First Class with Distinction"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
            />
          </div>

          <FileUploader
            category="marksheet"
            label="Mark Sheet Document (PDF or Image)"
            accept="application/pdf,image/png,image/jpeg,image/webp"
            hint="PDF, PNG, JPG, or WebP (max 10 MB)."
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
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
          <FileCheck2 className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-800">
            No mark sheets uploaded yet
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
                    <span className="rounded bg-teal-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-teal-800">
                      {item.semester}
                    </span>
                    <h3 className="text-base font-semibold text-slate-900">
                      {item.title}
                    </h3>
                    <StatusBadge state={state} />
                  </div>
                  <p className="text-xs text-slate-600">
                    {[
                      item.academic_year,
                      item.sgpa ? `SGPA: ${item.sgpa}` : "",
                      item.percentage ? `Score: ${item.percentage}` : "",
                      item.file ? item.file.original_name : "No file attached",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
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
                    aria-label="Delete mark sheet"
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
