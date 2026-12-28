"use client";

import { useRef, useState } from "react";
import { Eye, FileText, Trash2, UploadCloud } from "lucide-react";
import type { FileCategory, FileMeta } from "@/lib/types";
import { formatBytes } from "@/lib/types";

interface FileUploaderProps {
  category: FileCategory;
  label: string;
  accept: string;
  hint: string;
  currentFile: FileMeta | null | undefined;
  onUploaded: (file: FileMeta) => void;
  onClear?: () => void;
}

export function FileUploader({
  category,
  label,
  accept,
  hint,
  currentFile,
  onUploaded,
  onClear,
}: FileUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("category", category);
      formData.append("file", file);

      const res = await fetch("/api/files", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { file?: FileMeta; error?: string };
      if (!res.ok || !data.file) {
        setError(data.error || "Upload failed.");
        return;
      }
      onUploaded(data.file);
    } catch {
      setError("Network error during upload.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const isImage = currentFile?.mime_type.startsWith("image/");

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-slate-700">{label}</label>
        <span className="font-mono text-[10px] text-amber-700">
          Saves as Draft until Published
        </span>
      </div>

      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 transition hover:border-teal-400">
        {currentFile ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              {isImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={currentFile.url}
                  alt={currentFile.original_name}
                  className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700 ring-1 ring-teal-200">
                  <FileText className="h-6 w-6" />
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-900">
                  {currentFile.original_name}
                </p>
                <p className="font-mono text-[11px] text-slate-500">
                  {formatBytes(currentFile.byte_size)} ·{" "}
                  {currentFile.is_published ? "Publicly visible" : "Draft only (private)"}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <a
                href={currentFile.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Eye className="h-3.5 w-3.5" />
                View
              </a>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {uploading ? "Uploading..." : "Replace"}
              </button>
              {onClear && (
                <button
                  type="button"
                  onClick={onClear}
                  aria-label="Remove file"
                  className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="flex w-full flex-col items-center justify-center py-3 text-center"
          >
            <UploadCloud className="h-7 w-7 text-teal-700" />
            <span className="mt-2 text-xs font-semibold text-slate-800">
              {uploading ? "Validating & uploading..." : "Click to upload file"}
            </span>
            <span className="mt-0.5 text-[11px] text-slate-500">{hint}</span>
          </button>
        )}

        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={(e) => handleFile(e.target.files?.[0])}
          className="hidden"
        />
      </div>

      {error && (
        <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 ring-1 ring-rose-200">
          {error}
        </p>
      )}
    </div>
  );
}
