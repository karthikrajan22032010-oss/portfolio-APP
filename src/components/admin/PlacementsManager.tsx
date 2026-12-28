"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  BriefcaseBusiness,
  EyeOff,
  Info,
  Pencil,
  Plus,
  Rocket,
  RotateCcw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { StatusBadge } from "@/components/admin/StatusBadge";
import type { PlacementRecord } from "@/lib/types";
import { getPublishState } from "@/lib/types";

const EMPTY_FORM = {
  company_name: "",
  role: "",
  package_lpa: "",
  location: "",
  placement_date: "",
  employment_type: "Full-Time",
  status_note: "",
};

export function PlacementsManager() {
  const [items, setItems] = useState<PlacementRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null,
  );

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/placements", { cache: "no-store" });
      const data = (await res.json()) as { items?: PlacementRecord[] };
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
    setShowForm(true);
    setNotice(null);
  };

  const openEdit = (item: PlacementRecord) => {
    setEditingId(item.id);
    setForm({
      company_name: item.company_name,
      role: item.role,
      package_lpa: item.package_lpa,
      location: item.location,
      placement_date: item.placement_date ?? "",
      employment_type: item.employment_type,
      status_note: item.status_note,
    });
    setShowForm(true);
    setNotice(null);
  };

  const saveDraft = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const url = editingId
        ? `/api/admin/placements/${editingId}`
        : "/api/admin/placements";
      const res = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          placement_date: form.placement_date || null,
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
        text: "Placement saved as Draft. The entire Placement section stays hidden on the live site until published.",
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
      const res = await fetch(`/api/admin/placements/${id}`, {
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
            ? "Placement published! The Placement Status section is now visible on the live site."
            : action === "unpublish"
              ? "Placement unpublished. If none remain published, the section is automatically hidden."
              : "Draft edits discarded.",
      });
    } finally {
      setBusy(false);
    }
  };

  const removeItem = async (id: string, company: string) => {
    if (!window.confirm(`Delete placement "${company}" permanently?`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/placements/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await load();
        setNotice({ type: "ok", text: `Deleted "${company}".` });
      }
    } finally {
      setBusy(false);
    }
  };

  const anyPublished = items.some((i) => i.is_published);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Placement Status
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Add Company Name and Role. Strictly hidden from the public site unless published.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" />
          Add Placement (Draft)
        </button>
      </div>

      <div
        className={`flex items-start gap-3 rounded-2xl border p-4 text-xs ${
          anyPublished
            ? "border-emerald-200 bg-emerald-50 text-emerald-900"
            : "border-slate-200 bg-slate-100 text-slate-700"
        }`}
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          <strong>Live Visibility Status:</strong>{" "}
          {anyPublished
            ? "VISIBLE — At least one placement entry is currently published."
            : "HIDDEN — No placement entry is published, so the Placement section and navigation link are completely hidden on the public portfolio."}
        </p>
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
              {editingId ? "Edit Placement (Draft)" : "New Placement Draft"}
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
                Company Name *
              </label>
              <input
                type="text"
                required
                value={form.company_name}
                onChange={(e) =>
                  setForm({ ...form, company_name: e.target.value })
                }
                placeholder="Texas Instruments / Bosch / L&T"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Role *
              </label>
              <input
                type="text"
                required
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                placeholder="Diploma Engineer Trainee (ECE)"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Employment Type
              </label>
              <input
                type="text"
                value={form.employment_type}
                onChange={(e) =>
                  setForm({ ...form, employment_type: e.target.value })
                }
                placeholder="Full-Time / Apprenticeship"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Location
              </label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Bengaluru / Chennai"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Package (Optional)
              </label>
              <input
                type="text"
                value={form.package_lpa}
                onChange={(e) =>
                  setForm({ ...form, package_lpa: e.target.value })
                }
                placeholder="3.6 LPA"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Offer / Joining Date
              </label>
              <input
                type="date"
                value={form.placement_date}
                onChange={(e) =>
                  setForm({ ...form, placement_date: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Notes
            </label>
            <textarea
              rows={2}
              value={form.status_note}
              onChange={(e) =>
                setForm({ ...form, status_note: e.target.value })
              }
              placeholder="Selected through campus placement drive..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
            />
          </div>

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
          <BriefcaseBusiness className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-800">
            No placement records added yet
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
                      {item.company_name}
                    </h3>
                    <StatusBadge state={state} />
                  </div>
                  <p className="text-xs font-medium text-teal-800">
                    {item.role}
                    {item.location ? ` · ${item.location}` : ""}
                    {item.package_lpa ? ` · ${item.package_lpa}` : ""}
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
                    onClick={() => removeItem(item.id, item.company_name)}
                    aria-label="Delete placement"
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
