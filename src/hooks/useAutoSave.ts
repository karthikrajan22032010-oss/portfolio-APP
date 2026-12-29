"use client";

import { useEffect, useRef, useState } from "react";

export type AutoSaveStatus = "idle" | "saving" | "saved" | "error";

/**
 * Debounced Draft Auto-Save hook for Admin forms.
 * Skips the initial hydration cycle and persists edits strictly to Draft endpoints.
 */
export function useAutoSave<T>(options: {
  data: T;
  enabled: boolean;
  debounceMs?: number;
  onSave: (payload: T) => Promise<boolean>;
}) {
  const { data, enabled, debounceMs = 1000, onSave } = options;
  const [status, setStatus] = useState<AutoSaveStatus>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const serialized = JSON.stringify(data);
  const prevSerializedRef = useRef<string | null>(null);
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  useEffect(() => {
    if (!enabled) {
      prevSerializedRef.current = serialized;
      return;
    }

    if (prevSerializedRef.current === null) {
      prevSerializedRef.current = serialized;
      return;
    }

    if (prevSerializedRef.current === serialized) {
      return;
    }

    setStatus("saving");
    const timer = window.setTimeout(async () => {
      try {
        const ok = await onSaveRef.current(data);
        if (ok) {
          prevSerializedRef.current = serialized;
          setStatus("saved");
          setLastSavedAt(
            new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            }),
          );
        } else {
          setStatus("error");
        }
      } catch {
        setStatus("error");
      }
    }, debounceMs);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serialized, enabled, debounceMs]);

  const markClean = (nextData?: T) => {
    prevSerializedRef.current =
      nextData !== undefined ? JSON.stringify(nextData) : serialized;
  };

  return { status, lastSavedAt, markClean };
}
