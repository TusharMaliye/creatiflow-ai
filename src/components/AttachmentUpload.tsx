"use client";

import React, { useRef, useState } from "react";
import {
  AlertCircle,
  Film,
  Image as ImageIcon,
  Link2,
  Loader2,
  Plus,
  Upload,
  X,
} from "lucide-react";
import { formatBytes, generateId } from "@/lib/utils";
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_ATTACHMENTS,
  validateAttachmentFile,
  validateExternalUrl,
} from "@/lib/validation";
import type { Attachment } from "@/types";

export function AttachmentPanel({
  attachments,
  onChange,
  onClose,
}: {
  attachments: Attachment[];
  onChange: React.Dispatch<React.SetStateAction<Attachment[]>>;
  onClose: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (fileList: FileList | File[]) => {
    setError(null);
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const remaining = MAX_ATTACHMENTS - attachments.length;
    if (remaining <= 0) {
      setError(`You can attach up to ${MAX_ATTACHMENTS} references per message.`);
      return;
    }

    for (const file of files.slice(0, remaining)) {
      const check = validateAttachmentFile(file);
      if (!check.valid) {
        setError(check.error);
        continue;
      }

      const id = generateId();
      const previewUrl = URL.createObjectURL(file);

      onChange((prev) => [
        ...prev,
        {
          id,
          kind: check.kind,
          name: file.name,
          url: "",
          previewUrl,
          sizeBytes: file.size,
          mimeType: file.type,
          status: "uploading",
        },
      ]);

      try {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Upload failed.");
        }

        onChange((prev) =>
          prev.map((a) =>
            a.id === id
              ? {
                  ...a,
                  url: data.url,
                  status: "ready",
                }
              : a
          )
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Upload failed.";
        setError(msg);
        onChange((prev) =>
          prev.map((a) => (a.id === id ? { ...a, status: "error", error: msg } : a))
        );
      }
    }
  };

  const handleAddUrl = () => {
    setError(null);
    if (attachments.length >= MAX_ATTACHMENTS) {
      setError(`You can attach up to ${MAX_ATTACHMENTS} references per message.`);
      return;
    }

    const check = validateExternalUrl(urlInput);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    const lower = check.normalized.toLowerCase();
    const isImage = /\.(png|jpe?g|webp|gif)(\?.*)?$/.test(lower);
    const isVideo = /\.(mp4|webm|mov)(\?.*)?$/.test(lower);

    onChange((prev) => [
      ...prev,
      {
        id: generateId(),
        kind: isImage ? "image" : isVideo ? "video" : "url",
        name: check.normalized.replace(/^https?:\/\//, "").slice(0, 48),
        url: check.normalized,
        previewUrl: isImage ? check.normalized : undefined,
        status: "ready",
      },
    ]);
    setUrlInput("");
  };

  return (
    <div className="rounded-2xl border border-border-subtle bg-bg-surface p-3.5 space-y-3 animate-slide-up">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-text-primary">
          Attach Reference Media or URL ({attachments.length}/{MAX_ATTACHMENTS})
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-text-muted hover:bg-bg-hover hover:text-text-primary"
          aria-label="Close attachment panel"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center transition-colors ${
          dragging
            ? "border-accent-purple bg-gradient-accent-soft"
            : "border-border-strong bg-bg-elevated/50 hover:border-accent-purple/50"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={ALLOWED_UPLOAD_MIME_TYPES.join(",")}
          className="hidden"
          onChange={(e) => {
            if (e.target.files) void handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <Upload className="h-5 w-5 text-accent-violet mb-1.5" />
        <p className="text-xs font-medium text-text-primary">
          Drop images or videos here, or click to browse
        </p>
        <p className="mt-0.5 text-[11px] text-text-muted">
          JPG, PNG, WebP, GIF (max 10 MB) · MP4, WebM, MOV (max 50 MB) · Stored securely in Supabase
        </p>
      </div>

      {/* URL Input */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Link2 className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-muted" />
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddUrl();
              }
            }}
            placeholder="Or paste a public image, video, or reference URL (https://...)"
            className="w-full rounded-xl border border-border-subtle bg-bg-elevated py-2 pl-9 pr-3 text-xs text-text-primary placeholder:text-text-muted focus:border-accent-purple focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={handleAddUrl}
          className="inline-flex items-center gap-1 rounded-xl border border-border-subtle bg-bg-elevated px-3 py-2 text-xs font-medium text-text-primary hover:bg-bg-hover transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-rose-400" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

export function AttachmentChips({
  attachments,
  onRemove,
}: {
  attachments: Attachment[];
  onRemove?: (id: string) => void;
}) {
  if (attachments.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {attachments.map((att) => (
        <div
          key={att.id}
          className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs ${
            att.status === "error"
              ? "border-rose-500/40 bg-rose-500/10 text-rose-200"
              : "border-border-subtle bg-bg-elevated text-text-primary"
          }`}
        >
          {att.kind === "image" && (att.previewUrl || att.url) ? (
            <img
              src={att.previewUrl || att.url}
              alt={att.name}
              className="h-7 w-7 rounded-lg object-cover shrink-0"
            />
          ) : att.kind === "video" ? (
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-blue/15 text-accent-blue shrink-0">
              <Film className="h-3.5 w-3.5" />
            </div>
          ) : (
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-purple/15 text-accent-violet shrink-0">
              {att.kind === "image" ? (
                <ImageIcon className="h-3.5 w-3.5" />
              ) : (
                <Link2 className="h-3.5 w-3.5" />
              )}
            </div>
          )}

          <div className="min-w-0 max-w-[160px]">
            <p className="truncate text-[11px] font-medium leading-tight">{att.name}</p>
            <p className="text-[10px] text-text-muted">
              {att.status === "uploading"
                ? "Uploading..."
                : att.status === "error"
                  ? "Failed"
                  : att.sizeBytes
                    ? formatBytes(att.sizeBytes)
                    : "Reference URL"}
            </p>
          </div>

          {att.status === "uploading" && (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-accent-violet shrink-0" />
          )}

          {onRemove && (
            <button
              type="button"
              onClick={() => onRemove(att.id)}
              className="rounded-md p-0.5 text-text-muted hover:text-text-primary hover:bg-bg-hover"
              aria-label={`Remove ${att.name}`}
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
