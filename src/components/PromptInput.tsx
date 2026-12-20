"use client";

import React, { useRef, useState } from "react";
import {
  ArrowUp,
  Film,
  Image as ImageIcon,
  Paperclip,
  RotateCcw,
  Square,
} from "lucide-react";
import { ASPECT_RATIO_OPTIONS, DURATION_OPTIONS, STYLE_OPTIONS } from "@/lib/fal/models";
import { cn } from "@/lib/utils";
import { MAX_PROMPT_LENGTH } from "@/lib/validation";
import type { AspectRatio, Attachment, CreativeStyle, GenerationMode } from "@/types";
import { AttachmentChips, AttachmentPanel } from "./AttachmentUpload";

export function PromptInput({
  value,
  onChange,
  mode,
  onModeChange,
  aspectRatio,
  onAspectRatioChange,
  style,
  onStyleChange,
  durationSeconds,
  onDurationChange,
  attachments,
  onAttachmentsChange,
  onSubmit,
  onCancel,
  isBusy,
}: {
  value: string;
  onChange: (value: string) => void;
  mode: GenerationMode;
  onModeChange: (mode: GenerationMode) => void;
  aspectRatio: AspectRatio;
  onAspectRatioChange: (ratio: AspectRatio) => void;
  style: CreativeStyle;
  onStyleChange: (style: CreativeStyle) => void;
  durationSeconds: number;
  onDurationChange: (sec: number) => void;
  attachments: Attachment[];
  onAttachmentsChange: React.Dispatch<React.SetStateAction<Attachment[]>>;
  onSubmit: () => void;
  onCancel?: () => void;
  isBusy: boolean;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [showAttachments, setShowAttachments] = useState(false);

  const hasUploading = attachments.some((a) => a.status === "uploading");
  const canSubmit = value.trim().length > 0 && !isBusy && !hasUploading;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (canSubmit) onSubmit();
    }
  };

  const adjustHeight = (el: HTMLTextAreaElement) => {
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  };

  return (
    <div className="shrink-0 border-t border-border-subtle bg-bg-base/90 px-3 sm:px-6 py-3 sm:py-4 backdrop-blur-xl">
      <div className="mx-auto max-w-4xl space-y-2.5">
        {showAttachments && (
          <AttachmentPanel
            attachments={attachments}
            onChange={onAttachmentsChange}
            onClose={() => setShowAttachments(false)}
          />
        )}

        <div className="rounded-2xl border border-border-strong bg-bg-surface shadow-card transition-all focus-within:border-accent-purple/60 focus-within:shadow-glow-sm">
          {/* Attached reference chips */}
          {attachments.length > 0 && (
            <div className="px-3.5 pt-3">
              <AttachmentChips
                attachments={attachments}
                onRemove={(id) =>
                  onAttachmentsChange((prev) => prev.filter((item) => item.id !== id))
                }
              />
            </div>
          )}

          {/* Multiline prompt input */}
          <textarea
            ref={textareaRef}
            rows={2}
            value={value}
            maxLength={MAX_PROMPT_LENGTH}
            onChange={(e) => {
              onChange(e.target.value);
              adjustHeight(e.target);
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              mode === "video"
                ? "Describe the video scene, motion, mood, and camera movement..."
                : "Describe the image you want to create, or ask to edit a previous generation..."
            }
            className="w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-sm text-text-primary placeholder:text-text-muted focus:outline-none leading-relaxed"
          />

          {/* Bottom Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-3 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Mode selector */}
              <div className="inline-flex rounded-xl border border-border-subtle bg-bg-elevated p-0.5">
                <button
                  type="button"
                  onClick={() => onModeChange("image")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all",
                    mode === "image"
                      ? "bg-gradient-accent text-white shadow-glow-sm"
                      : "text-text-secondary hover:text-text-primary"
                  )}
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  IMAGE
                </button>
                <button
                  type="button"
                  onClick={() => onModeChange("video")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all",
                    mode === "video"
                      ? "bg-gradient-accent text-white shadow-glow-sm"
                      : "text-text-secondary hover:text-text-primary"
                  )}
                >
                  <Film className="h-3.5 w-3.5" />
                  VIDEO
                </button>
              </div>

              {/* Attach reference button */}
              <button
                type="button"
                onClick={() => setShowAttachments((prev) => !prev)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors",
                  showAttachments || attachments.length > 0
                    ? "border-accent-purple/40 bg-gradient-accent-soft text-text-primary"
                    : "border-border-subtle bg-bg-elevated text-text-secondary hover:text-text-primary"
                )}
                title="Attach reference image, video, or URL"
              >
                <Paperclip className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Attach</span>
                {attachments.length > 0 && (
                  <span className="font-mono text-[10px] text-accent-violet">
                    ({attachments.length})
                  </span>
                )}
              </button>

              {/* Aspect Ratio */}
              <select
                value={aspectRatio}
                onChange={(e) => onAspectRatioChange(e.target.value as AspectRatio)}
                className="rounded-xl border border-border-subtle bg-bg-elevated px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary focus:border-accent-purple focus:outline-none cursor-pointer"
                aria-label="Aspect ratio"
              >
                {ASPECT_RATIO_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-bg-surface text-text-primary">
                    {opt.label} · {opt.hint}
                  </option>
                ))}
              </select>

              {/* Style selector */}
              <select
                value={style}
                onChange={(e) => onStyleChange(e.target.value as CreativeStyle)}
                className="rounded-xl border border-border-subtle bg-bg-elevated px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary focus:border-accent-purple focus:outline-none cursor-pointer"
                aria-label="Creative style"
              >
                {STYLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-bg-surface text-text-primary">
                    {opt.label}
                  </option>
                ))}
              </select>

              {/* Duration selector — VIDEO mode only */}
              {mode === "video" && (
                <select
                  value={durationSeconds}
                  onChange={(e) => onDurationChange(Number(e.target.value))}
                  className="rounded-xl border border-border-subtle bg-bg-elevated px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary focus:border-accent-purple focus:outline-none cursor-pointer"
                  aria-label="Target video duration"
                >
                  {DURATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-bg-surface text-text-primary">
                      ~{opt.label}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Right controls */}
            <div className="flex items-center gap-2 ml-auto">
              <span className="hidden md:inline font-mono text-[10px] text-text-muted">
                {value.length}/{MAX_PROMPT_LENGTH}
              </span>

              {value.length > 0 && !isBusy && (
                <button
                  type="button"
                  onClick={() => onChange("")}
                  className="rounded-lg p-1.5 text-text-muted hover:bg-bg-hover hover:text-text-primary transition-colors"
                  title="Clear prompt"
                  aria-label="Clear prompt"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}

              {isBusy && onCancel ? (
                <button
                  type="button"
                  onClick={onCancel}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 transition-colors"
                >
                  <Square className="h-3 w-3 fill-current" />
                  Stop
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canSubmit}
                  onClick={onSubmit}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-accent px-3.5 py-1.5 text-xs font-semibold text-white shadow-glow-sm transition-all hover:opacity-95 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                  Generate
                </button>
              )}
            </div>
          </div>
        </div>

        <p className="text-center text-[10px] text-text-muted">
          Press <kbd className="rounded bg-bg-elevated px-1 py-0.5 font-mono">Enter</kbd> to send ·{" "}
          <kbd className="rounded bg-bg-elevated px-1 py-0.5 font-mono">Shift + Enter</kbd> for new line
        </p>
      </div>
    </div>
  );
}
