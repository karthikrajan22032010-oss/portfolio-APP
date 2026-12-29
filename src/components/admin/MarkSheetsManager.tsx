"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Calculator,
  Camera,
  EyeOff,
  FileCheck2,
  Pencil,
  Plus,
  Rocket,
  RotateCcw,
  Save,
  ScanText,
  Trash2,
  X,
} from "lucide-react";
import { FileUploader } from "@/components/admin/FileUploader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import type {
  FileMeta,
  InstitutionLevel,
  MarkSheetRecord,
  MarkSheetSubject,
} from "@/lib/types";
import { getPublishState, institutionLabel } from "@/lib/types";

interface BatchResult {
  fileName: string;
  ok: boolean;
  summary?: string;
  ocrSource?: string;
  ocrConfidence?: number | null;
  error?: string;
}

const GRADE_MAP: Record<string, number> = {
  O: 10,
  S: 10,
  "A+": 9,
  A: 8,
  "B+": 7,
  B: 6,
  "C+": 5,
  C: 5,
  D: 4,
  P: 4,
};

function computeTotalsClient(subjects: MarkSheetSubject[]) {
  let obs = 0;
  let max = 0;
  let mc = 0;
  let gp = 0;
  let gc = 0;
  for (const s of subjects) {
    if (s.marks_obtained != null && s.max_marks != null && s.max_marks > 0) {
      obs += Number(s.marks_obtained);
      max += Number(s.max_marks);
      mc += 1;
    }
    if (s.grade_point != null) {
      gp += Number(s.grade_point);
      gc += 1;
    } else if (s.grade && s.grade.trim().toUpperCase() in GRADE_MAP) {
      gp += GRADE_MAP[s.grade.trim().toUpperCase()];
      gc += 1;
    }
  }
  return {
    total_marks: mc > 0 ? Math.round(obs * 100) / 100 : null,
    max_total_marks: mc > 0 ? Math.round(max * 100) / 100 : null,
    percentage: mc > 0 && max > 0 ? `${((obs / max) * 100).toFixed(2)}%` : "",
    sgpa: gc > 0 ? (gp / gc).toFixed(2) : "",
  };
}

const EMPTY_FORM = {
  title: "",
  semester: "",
  academic_year: "",
  institution_level: "college" as InstitutionLevel,
  sgpa: "",
  cgpa: "",
  percentage: "",
  total_marks: "" as string,
  max_total_marks: "" as string,
  subjects: [] as MarkSheetSubject[],
  auto_calculated: false,
  ocr_raw_text: "",
  ocr_confidence: null as number | null,
  ocr_source: "manual",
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

  const handleBatchUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setOcrBusy(true);
    setBatchResults(null);
    setNotice(null);

    try {
      const formData = new FormData();
      formData.append("type", "marksheet");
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
        text: `Processed ${data.succeeded ?? 0}/${data.total ?? 0} mark sheet(s) into Drafts. Review subjects, totals & GPA before publishing.`,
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

  const openEdit = (item: MarkSheetRecord) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      semester: item.semester,
      academic_year: item.academic_year,
      institution_level: item.institution_level,
      sgpa: item.sgpa,
      cgpa: item.cgpa,
      percentage: item.percentage,
      total_marks: item.total_marks != null ? String(item.total_marks) : "",
      max_total_marks:
        item.max_total_marks != null ? String(item.max_total_marks) : "",
      subjects: item.subjects ?? [],
      auto_calculated: item.auto_calculated,
      ocr_raw_text: item.ocr_raw_text,
      ocr_confidence: item.ocr_confidence,
      ocr_source: item.ocr_source,
      remarks: item.remarks,
      file_id: item.file_id,
      sort_order: item.sort_order,
    });
    setUploadedFile(item.file ?? null);
    setShowForm(true);
    setNotice(null);
  };

  const recalc = () => {
    const calc = computeTotalsClient(form.subjects);
    setForm((prev) => {
      const nextPct = calc.percentage || prev.percentage;
      const pctNum = nextPct ? Number(nextPct.replace("%", "")) : NaN;
      const nextSgpa =
        calc.sgpa ||
        (Number.isFinite(pctNum) && pctNum > 0
          ? Math.min(10, pctNum / 9.5).toFixed(2)
          : "") ||
        prev.sgpa;
      return {
        ...prev,
        total_marks:
          calc.total_marks != null ? String(calc.total_marks) : prev.total_marks,
        max_total_marks:
          calc.max_total_marks != null
            ? String(calc.max_total_marks)
            : prev.max_total_marks,
        percentage: nextPct,
        sgpa: nextSgpa,
        cgpa: prev.cgpa || nextSgpa,
        auto_calculated: true,
      };
    });
  };

  const updateSubject = (idx: number, patch: Partial<MarkSheetSubject>) => {
    setForm((prev) => {
      const next = [...prev.subjects];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, subjects: next };
    });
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
        body: JSON.stringify({
          title: form.title,
          semester: form.semester,
          academic_year: form.academic_year,
          institution_level: form.institution_level,
          sgpa: form.sgpa,
          cgpa: form.cgpa,
          percentage: form.percentage,
          total_marks: form.total_marks ? Number(form.total_marks) : null,
          max_total_marks: form.max_total_marks
            ? Number(form.max_total_marks)
            : null,
          subjects: form.subjects.filter((s) => s.name.trim().length > 0),
          auto_calculated: form.auto_calculated,
          ocr_raw_text: form.ocr_raw_text,
          ocr_confidence: form.ocr_confidence,
          ocr_source: form.ocr_source,
          remarks: form.remarks,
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
            Mark Sheets &amp; Auto-GPA OCR
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Scan semester mark sheets in batch. Subjects, totals, percentages, and GPA are auto-extracted and auto-calculated into Drafts.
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
                Batch OCR Mark-Sheet Scanner (Up to 10 Files)
              </h2>
              <p className="text-xs text-slate-600">
                Extracts subjects, marks, totals, percentages &amp; SGPA/CGPA automatically. Review &amp; override before Publish.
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
              {ocrBusy ? "Scanning & Calculating..." : "Upload Batch (Images / PDF)"}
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
                  {r.ok ? "✓" : "✕"} {r.fileName} — {r.ok ? r.summary : r.error}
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
              {editingId ? "Review / Edit Mark Sheet (Draft)" : "New Mark Sheet Draft"}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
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
                Level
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
                <option value="diploma">Diploma</option>
                <option value="polytechnic">Polytechnic</option>
                <option value="hsc">12th / HSC</option>
                <option value="sslc">10th / SSLC</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Semester / Board *
              </label>
              <input
                type="text"
                required
                value={form.semester}
                onChange={(e) => setForm({ ...form, semester: e.target.value })}
                placeholder="Semester 4 / HSC"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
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
                placeholder="2024-2025"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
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
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Total Marks
              </label>
              <input
                type="number"
                step="0.01"
                value={form.total_marks}
                onChange={(e) => setForm({ ...form, total_marks: e.target.value })}
                placeholder="430"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Max Total Marks
              </label>
              <input
                type="number"
                step="0.01"
                value={form.max_total_marks}
                onChange={(e) =>
                  setForm({ ...form, max_total_marks: e.target.value })
                }
                placeholder="500"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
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
                placeholder="86.00%"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                SGPA
              </label>
              <input
                type="text"
                value={form.sgpa}
                onChange={(e) => setForm({ ...form, sgpa: e.target.value })}
                placeholder="8.90"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                CGPA
              </label>
              <input
                type="text"
                value={form.cgpa}
                onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
                placeholder="8.75"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={recalc}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100"
              >
                <Calculator className="h-3.5 w-3.5" />
                Auto-Calculate Totals
              </button>
            </div>
          </div>

          {/* Interactive Subjects Breakdown Table */}
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Subjects Breakdown ({form.subjects.length})
              </h3>
              <button
                type="button"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    subjects: [
                      ...prev.subjects,
                      {
                        code: "",
                        name: "",
                        marks_obtained: null,
                        max_marks: 100,
                        grade: "",
                        grade_point: null,
                        status: "Pass",
                      },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-teal-700 ring-1 ring-slate-200 hover:bg-teal-50"
              >
                <Plus className="h-3 w-3" />
                Add Subject
              </button>
            </div>

            {form.subjects.map((sub, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-[80px_1fr_75px_75px_65px_36px]">
                <input
                  type="text"
                  placeholder="Code"
                  value={sub.code}
                  onChange={(e) => updateSubject(idx, { code: e.target.value })}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs"
                />
                <input
                  type="text"
                  placeholder="Subject name"
                  value={sub.name}
                  onChange={(e) => updateSubject(idx, { name: e.target.value })}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                />
                <input
                  type="number"
                  placeholder="Marks"
                  value={sub.marks_obtained ?? ""}
                  onChange={(e) =>
                    updateSubject(idx, {
                      marks_obtained: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs"
                />
                <input
                  type="number"
                  placeholder="Max"
                  value={sub.max_marks ?? ""}
                  onChange={(e) =>
                    updateSubject(idx, {
                      max_marks: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs"
                />
                <input
                  type="text"
                  placeholder="Grade"
                  value={sub.grade}
                  onChange={(e) => updateSubject(idx, { grade: e.target.value })}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs uppercase"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      subjects: prev.subjects.filter((_, i) => i !== idx),
                    }))
                  }
                  className="flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Remarks
            </label>
            <textarea
              rows={2}
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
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
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                      {institutionLabel(item.institution_level)}
                    </span>
                    <h3 className="text-base font-semibold text-slate-900">
                      {item.title}
                    </h3>
                    <StatusBadge state={state} />
                  </div>
                  <p className="text-xs text-slate-600">
                    {[
                      item.academic_year,
                      item.total_marks != null && item.max_total_marks != null
                        ? `${item.total_marks}/${item.max_total_marks}`
                        : "",
                      item.sgpa ? `SGPA: ${item.sgpa}` : "",
                      item.cgpa ? `CGPA: ${item.cgpa}` : "",
                      item.percentage ? `${item.percentage}` : "",
                      item.subjects.length > 0
                        ? `${item.subjects.length} subjects`
                        : "",
                      item.ocr_source !== "manual" ? `OCR: ${item.ocr_source}` : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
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
