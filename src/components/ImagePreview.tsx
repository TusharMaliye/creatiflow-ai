"use client";

import React, { useEffect } from "react";
import { Download, X } from "lucide-react";
import { downloadMediaFile } from "@/lib/utils";

export function ImagePreviewModal({
  url,
  prompt,
  model,
  onClose,
}: {
  url: string;
  prompt?: string;
  model?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-border-strong bg-bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-border-subtle px-4 py-3">
          <div className="min-w-0">
            {model && (
              <span className="inline-block rounded-md bg-gradient-accent-soft border border-accent-purple/30 px-2 py-0.5 text-[10px] font-mono text-accent-violet mb-1">
                {model}
              </span>
            )}
            {prompt && <p className="truncate text-xs text-text-secondary">{prompt}</p>}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void downloadMediaFile(url, `creatiflow-image-${Date.now()}.png`)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-accent px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-text-secondary hover:bg-bg-hover hover:text-text-primary"
              aria-label="Close preview"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center bg-black/40 p-4 overflow-auto">
          <img
            src={url}
            alt={prompt ?? "Generated image"}
            className="max-h-[75vh] w-auto rounded-xl object-contain"
          />
        </div>
      </div>
    </div>
  );
}
