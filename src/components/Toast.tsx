"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ToastItem {
  id: string;
  type: "success" | "error" | "info";
  message: string;
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      role="status"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            "pointer-events-auto flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm shadow-card backdrop-blur-xl animate-slide-up",
            t.type === "success" && "bg-emerald-950/90 border-emerald-500/30 text-emerald-100",
            t.type === "error" && "bg-rose-950/90 border-rose-500/30 text-rose-100",
            t.type === "info" && "bg-bg-elevated/95 border-border-strong text-text-primary"
          )}
        >
          {t.type === "success" && <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" />}
          {t.type === "error" && <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />}
          {t.type === "info" && <Info className="h-4 w-4 shrink-0 mt-0.5 text-accent-purple" />}
          <span className="flex-1 leading-snug">{t.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            className="opacity-70 hover:opacity-100 transition-opacity p-0.5"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
