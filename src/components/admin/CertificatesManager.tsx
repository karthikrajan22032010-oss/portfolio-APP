"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Award,
  Camera,
  EyeOff,
  GraduationCap,
  MapPin,
  Pencil,
  Plus,
  Rocket,
  RotateCcw,
  Save,
  ScanText,
  School,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { FileUploader } from "@/components/admin/FileUploader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import type {
  AwardTier,
  CertificateRecord,
  FileMeta,
  InstitutionLevel,
} from "@/lib/types";
import {
  awardTierLabel,
  getPublishState,
  institutionLabel,
} from "@/lib/types";

interface BatchResult {
  fileName: string;
  ok: boolean;
  summary?: string;
  ocrSource?: string;
  ocrConfidence?: number | null;
  error?: string;
  note?: string;
}

const EMPTY_FORM = {
  title: "",
  issuer: "",
  location: "",
  issue_date: "",
  credential_id: "",
  credential_url: "",
  description: "",
  institution_level: "college" as InstitutionLevel,
  award_tier: "participation" as AwardTier,
  category: "General",
  tagsText: "",
  ocr_raw_text: "",
  ocr_confidence: null as number | null,
  ocr_source: "manual",
  file_id: null as string | null,
  sort_order: 0,
};

export function CertificatesManager() {
  const [items, setItems] = useState<CertificateRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState<
    "all" | "college" | "school" | "first_prize"
  >("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploadedFile, setUploadedFile] = useState<FileMeta | null>(null);
  const [busy, setBusy] = useState(false);
  const [ocrBusy, setOcrBusy] = useState(false);
  const [batchResults, setBatchResults] = useState<BatchResult[] | null>(null);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null,
  );
  const batchInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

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

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (filterTab === "college") return item.institution_level === "college";
      if (filterTab === "school") return item.institution_level === "school";
      if (filterTab === "first_prize") return item.award_tier === "first_prize";
      return true;
    });
  }, [items, filterTab]);

  const handleBatchUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setOcrBusy(true);
    setBatchResults(null);
    setNotice(null);

    try {
      const formData = new FormData();
      formData.append("type", "certificate");
      for (const file of Array.from(fileList).slice(0, 10)) {
        formData.append("files", file);
      }

      const res = await fetch("/api/admin/ocr/batch", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as {
        total?: number;
        succeeded?: number;
        results?: BatchResult[];
        error?: string;
      };
      if (!res.ok) {
        setNotice({ type: "err", text: data.error || "Batch OCR upload failed." });
        return;
      }
      setBatchResults(data.results ?? []);
      setNotice({
        type: "ok",
        text: `Processed ${data.succeeded ?? 0}/${data.total ?? 0} file(s) via OCR into Drafts. Review each entry and click Publish when ready.`,
      });
      await load();
    } catch {
      setNotice({ type: "err", text: "Network error during batch OCR upload." });
    } finally {
      setOcrBusy(false);
      if (batchInputRef.current) batchInputRef.current.value = "";
      if (cameraInputRef.current) cameraInputRef.current.value = "";
    }
  };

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
      institution_level: item.institution_level,
      award_tier: item.award_tier,
      category: item.category,
      tagsText: item.tags.join(", "),
      ocr_raw_text: item.ocr_raw_text,
      ocr_confidence: item.ocr_confidence,
      ocr_source: item.ocr_source,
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
    const tags = form.tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 12);

    try {
      const url = editingId
        ? `/api/admin/certificates/${editingId}`
        : "/api/admin/certificates";
      const res = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title,
          issuer: form.issuer,
          location: form.location,
          issue_date: form.issue_date || null,
          credential_id: form.credential_id,
          credential_url: form.credential_url,
          description: form.description,
          institution_level: form.institution_level,
          award_tier: form.award_tier,
          category: form.category,
          tags,
          ocr_raw_text: form.ocr_raw_text,
          ocr_confidence: form.ocr_confidence,
          ocr_source: form.ocr_source,
          file_id: form.file_id,
          sort_order: form.sort_order,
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
            Certificates &amp; Auto-OCR Pipeline
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Batch-upload photos, scans, or PDFs — OCR auto-extracts title, issuer, date, location &amp; classifies School/College and First Prize honors into Drafts.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" />
          Manual Draft
        </button>
      </div>

      {/* Zero-Manual-Entry Batch OCR Uploader */}
      <div className="rounded-2xl border border-dashed border-teal-300 bg-teal-50/50 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white">
              <ScanText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Batch OCR Auto-Scan (Up to 10 Files)
              </h2>
              <p className="text-xs text-slate-600">
                Accepts PNG, JPG, WebP, or PDF. Extracts date, issuer, title &amp; prize tier strictly into <strong>Drafts</strong> for review before Publish.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              disabled={ocrBusy}
              onClick={() => batchInputRef.current?.click()}
              className="rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
            >
              {ocrBusy ? "Scanning via OCR..." : "Upload Batch (Images / PDF)"}
            </button>
            <button
              type="button"
              disabled={ocrBusy}
              onClick={() => cameraInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-white px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-60"
            >
              <Camera className="h-3.5 w-3.5" />
              Scan Camera
            </button>
          </div>
        </div>

        <input
          ref={batchInputRef}
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,application/pdf"
          onChange={(e) => void handleBatchUpload(e.target.files)}
          className="hidden"
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => void handleBatchUpload(e.target.files)}
          className="hidden"
        />

        {batchResults && (
          <div className="mt-4 space-y-1.5 rounded-xl bg-white p-3 ring-1 ring-teal-200/70">
            {batchResults.map((r, i) => (
              <div
                key={`${r.fileName}-${i}`}
                className="flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <span className={r.ok ? "font-medium text-emerald-800" : "text-rose-700"}>
                  {r.ok ? "✓" : "✕"} {r.fileName} —{" "}
                  {r.ok ? r.summary : r.error}
                </span>
                {r.ok && r.ocrSource && (
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600">
                    {r.ocrSource}
                    {r.ocrConfidence != null ? ` (${r.ocrConfidence}%)` : ""}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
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
              {editingId ? "Review / Edit Certificate (Saves as Draft)" : "New Certificate Draft"}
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
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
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
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Institution Level
              </label>
              <select
                value={form.institution_level}
                onChange={(e) =>
                  setForm({
                    ...form,
                    institution_level: e.target.value as InstitutionLevel,
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
              >
                <option value="college">College</option>
                <option value="school">School</option>
                <option value="external">External / Online</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Award Tier
              </label>
              <select
                value={form.award_tier}
                onChange={(e) =>
                  setForm({ ...form, award_tier: e.target.value as AwardTier })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
              >
                <option value="first_prize">First Prize (1st)</option>
                <option value="second_prize">Second Prize (2nd)</option>
                <option value="third_prize">Third Prize (3rd)</option>
                <option value="merit">Merit / Distinction</option>
                <option value="completion">Course Completion</option>
                <option value="participation">Participation</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Category
              </label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="Embedded & ECE / Workshop / Sports"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={form.tagsText}
                onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
                placeholder="First Prize, College, IoT"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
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
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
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
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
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
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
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
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Description
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </div>

          {form.ocr_raw_text && (
            <details className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
              <summary className="cursor-pointer font-semibold text-slate-700">
                View Raw OCR Text ({form.ocr_source}
                {form.ocr_confidence != null ? `, ${form.ocr_confidence}% confidence` : ""})
              </summary>
              <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap font-mono text-[11px] text-slate-600">
                {form.ocr_raw_text}
              </pre>
            </details>
          )}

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

      {/* Filter Tabs */}
      {items.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", `All (${items.length})`],
              [
                "college",
                `College (${items.filter((i) => i.institution_level === "college").length})`,
              ],
              [
                "school",
                `School (${items.filter((i) => i.institution_level === "school").length})`,
              ],
              [
                "first_prize",
                `First Prize (${items.filter((i) => i.award_tier === "first_prize").length})`,
              ],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilterTab(key)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                filterTab === key
                  ? "bg-teal-700 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-slate-200/70" />
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Award className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-800">
            No certificates in this view
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => {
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
                    {item.award_tier === "first_prize" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                        <Trophy className="h-3 w-3" />
                        1st Prize
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700">
                      {item.institution_level === "school" ? (
                        <School className="h-3 w-3" />
                      ) : (
                        <GraduationCap className="h-3 w-3" />
                      )}
                      {institutionLabel(item.institution_level)}
                    </span>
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
                    {` · ${awardTierLabel(item.award_tier)}`}
                    {item.ocr_source !== "manual" ? ` · OCR: ${item.ocr_source}` : ""}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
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
                    Review / Edit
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
