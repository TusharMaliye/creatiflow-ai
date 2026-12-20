"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Download,
  Film,
  Image as ImageIcon,
  Maximize2,
  RefreshCw,
  Wand2,
} from "lucide-react";
import { cn, downloadMediaFile } from "@/lib/utils";
import type { GenerationItem } from "@/types";
import { ImagePreviewModal } from "./ImagePreview";
import { GenerationSkeleton } from "./LoadingState";
import { VideoPreview } from "./VideoPreview";

export function GenerationResult({
  item,
  onRegenerate,
  onVariation,
  compact = false,
}: {
  item: GenerationItem;
  onRegenerate?: (item: GenerationItem) => void;
  onVariation?: (item: GenerationItem) => void;
  compact?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);

  if (item.status === "queued" || item.status === "in_progress") {
    return <GenerationSkeleton type={item.type} />;
  }

  if (item.status === "failed") {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 space-y-2">
        <div className="flex items-start gap-2.5 text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
          <div className="space-y-1">
            <p className="text-xs font-semibold">
              {item.type === "video" ? "Video generation failed" : "Image generation failed"}
            </p>
            <p className="text-xs opacity-90">
              {item.error ?? "Please check your connection and try again."}
            </p>
          </div>
        </div>
        {onRegenerate && (
          <button
            type="button"
            onClick={() => onRegenerate(item)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/15 px-3 py-1.5 text-xs font-medium text-rose-100 hover:bg-rose-500/25 transition-colors"
          >
            <RefreshCw className="h-3 w-3" />
            Retry
          </button>
        )}
      </div>
    );
  }

  const filename = `creatiflow-${item.type}-${item.id.slice(0, 8)}.${
    item.type === "video" ? "mp4" : "png"
  }`;

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-border-subtle bg-bg-surface shadow-card transition-all hover:border-border-strong">
        {/* Media surface */}
        <div className="relative bg-black/35 group">
          {item.type === "video" ? (
            <VideoPreview url={item.url} className={compact ? "max-h-64" : "max-h-[460px]"} />
          ) : (
            <div className="relative cursor-zoom-in" onClick={() => setExpanded(true)}>
              <img
                src={item.url}
                alt={item.prompt}
                className={cn(
                  "w-full object-cover transition-transform duration-300",
                  compact ? "aspect-square" : "max-h-[520px] object-contain mx-auto"
                )}
              />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setExpanded(true);
                }}
                className="absolute right-3 top-3 rounded-lg bg-black/60 p-2 text-white opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-md hover:bg-black/80"
                aria-label="Expand image"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Type + Status badge */}
          <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-md">
              {item.type === "video" ? (
                <Film className="h-3 w-3 text-accent-blue" />
              ) : (
                <ImageIcon className="h-3 w-3 text-accent-violet" />
              )}
              {item.type}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 px-2 py-1 text-[10px] font-medium text-emerald-300 backdrop-blur-md">
              <CheckCircle2 className="h-2.5 w-2.5" />
              Ready
            </span>
          </div>
        </div>

        {/* Metadata & actions */}
        <div className="p-3.5 space-y-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md border border-accent-purple/25 bg-gradient-accent-soft px-2 py-0.5 text-[10px] font-mono text-accent-violet">
                <Cpu className="h-2.5 w-2.5" />
                {item.model || "fal Agent"}
              </span>
              {item.aspectRatio && (
                <span className="rounded-md bg-bg-elevated border border-border-subtle px-2 py-0.5 text-[10px] font-mono text-text-secondary">
                  {item.aspectRatio}
                </span>
              )}
              {item.style && item.style !== "auto" && (
                <span className="rounded-md bg-bg-elevated border border-border-subtle px-2 py-0.5 text-[10px] capitalize text-text-secondary">
                  {item.style}
                </span>
              )}
            </div>
            <p className="text-xs text-text-secondary line-clamp-2 leading-relaxed">{item.prompt}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => void downloadMediaFile(item.url, filename)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-accent px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95 transition-opacity"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </button>

            {onRegenerate && (
              <button
                type="button"
                onClick={() => onRegenerate(item)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-elevated px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-bg-hover transition-colors"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Regenerate
              </button>
            )}

            {onVariation && (
              <button
                type="button"
                onClick={() => onVariation(item)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-elevated px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-bg-hover transition-colors"
              >
                <Wand2 className="h-3.5 w-3.5 text-accent-violet" />
                Variation
              </button>
            )}
          </div>
        </div>
      </div>

      {expanded && item.type === "image" && (
        <ImagePreviewModal
          url={item.url}
          prompt={item.prompt}
          model={item.model}
          onClose={() => setExpanded(false)}
        />
      )}
    </>
  );
}
