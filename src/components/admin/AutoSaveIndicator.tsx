"use client";

import { AlertCircle, CheckCircle2, Cloud, Loader2 } from "lucide-react";
import type { AutoSaveStatus } from "@/hooks/useAutoSave";

export function AutoSaveIndicator({
  status,
  lastSavedAt,
}: {
  status: AutoSaveStatus;
  lastSavedAt: string | null;
}) {
  if (status === "saving") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200">
        <Loader2 className="h-3 w-3 animate-spin" />
        Saving draft...
      </span>
    );
  }
  if (status === "saved" && lastSavedAt) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200">
        <CheckCircle2 className="h-3 w-3" />
        Auto-saved at {lastSavedAt}
      </span>
    );
  }
  if (status === "error") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-medium text-rose-700 ring-1 ring-rose-200">
        <AlertCircle className="h-3 w-3" />
        Auto-save failed — use Save button
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-600">
      <Cloud className="h-3 w-3" />
      Draft auto-save active
    </span>
  );
}
