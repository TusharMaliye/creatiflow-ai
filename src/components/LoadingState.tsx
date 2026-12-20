"use client";

import { Film, Loader2, Sparkles } from "lucide-react";

export function TypingIndicator({ label = "Thinking..." }: { label?: string }) {
  return (
    <div className="inline-flex items-center gap-2.5 rounded-xl border border-border-subtle bg-bg-elevated/70 px-3 py-2 text-xs text-text-secondary">
      <Sparkles className="h-3.5 w-3.5 text-accent-violet animate-pulse" />
      <span>{label}</span>
      <span className="inline-flex items-center gap-1 ml-0.5">
        <span className="typing-dot h-1.5 w-1.5 rounded-full bg-accent-purple" />
        <span className="typing-dot h-1.5 w-1.5 rounded-full bg-accent-indigo" />
        <span className="typing-dot h-1.5 w-1.5 rounded-full bg-accent-blue" />
      </span>
    </div>
  );
}

export function GenerationSkeleton({
  type,
  label,
}: {
  type: "image" | "video";
  label?: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border-subtle bg-bg-elevated p-4">
      <div className="skeleton-shimmer aspect-video w-full rounded-xl flex flex-col items-center justify-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-bg-surface/80 border border-border-strong shadow-glow-sm">
          {type === "video" ? (
            <Film className="h-5 w-5 text-accent-blue animate-pulse" />
          ) : (
            <Loader2 className="h-5 w-5 text-accent-violet animate-spin" />
          )}
        </div>
        <div className="text-center space-y-1 px-4">
          <p className="text-xs font-semibold text-text-primary">
            {label ?? (type === "video" ? "Generating video with fal Agent..." : "Generating image with fal Agent...")}
          </p>
          <p className="text-[11px] text-text-muted">
            {type === "video"
              ? "Video generation runs asynchronously and may take a minute."
              : "Orchestrating model selection and prompt refinement."}
          </p>
        </div>
      </div>
    </div>
  );
}
