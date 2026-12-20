"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Download,
  Film,
  Image as ImageIcon,
  MessageSquare,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { cn, downloadMediaFile, formatRelativeTime } from "@/lib/utils";
import type { GenerationItem } from "@/types";
import { useApp } from "./AppProvider";
import { VideoPreview } from "./VideoPreview";

export function CreationGallery() {
  const router = useRouter();
  const { creations, deleteGeneration, selectConversation } = useApp();

  const [typeFilter, setTypeFilter] = useState<"all" | "image" | "video">("all");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [searchQuery, setSearchQuery] = useState("");
  const [selected, setSelected] = useState<GenerationItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return creations
      .filter((item) => {
        if (typeFilter !== "all" && item.type !== typeFilter) return false;
        if (!q) return true;
        return (
          item.prompt.toLowerCase().includes(q) ||
          item.model.toLowerCase().includes(q) ||
          item.type.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        return sortOrder === "newest" ? diff : -diff;
      });
  }, [creations, typeFilter, sortOrder, searchQuery]);

  const handleOpenConversation = (conversationId: string) => {
    selectConversation(conversationId);
    setSelected(null);
    router.push("/");
  };

  const handleDelete = async (id: string) => {
    await deleteGeneration(id);
    setConfirmDeleteId(null);
    if (selected?.id === id) setSelected(null);
  };

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Heading */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
              My Creations
            </h2>
            <p className="text-sm text-text-secondary">
              Every image and video generated across your creative agent sessions.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-accent px-4 py-2 text-xs font-semibold text-white shadow-glow-sm hover:opacity-95"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Create New
          </Link>
        </div>

        {/* Filters & Search */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {(["all", "image", "video"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setTypeFilter(tab)}
                className={cn(
                  "rounded-xl border px-3 py-1.5 text-xs font-semibold capitalize transition-all",
                  typeFilter === tab
                    ? "border-accent-purple bg-gradient-accent text-white shadow-glow-sm"
                    : "border-border-subtle bg-bg-surface text-text-secondary hover:text-text-primary"
                )}
              >
                {tab === "all" ? `All (${creations.length})` : `${tab}s`}
              </button>
            ))}

            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as "newest" | "oldest")}
              className="rounded-xl border border-border-subtle bg-bg-surface px-3 py-1.5 text-xs font-medium text-text-secondary focus:border-accent-purple focus:outline-none cursor-pointer"
              aria-label="Sort creations"
            >
              <option value="newest">Recent first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search prompts or models..."
              className="w-full rounded-xl border border-border-subtle bg-bg-surface py-2 pl-9 pr-3 text-xs text-text-primary placeholder:text-text-muted focus:border-accent-purple focus:outline-none"
            />
          </div>
        </div>

        {/* Empty state */}
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-bg-surface/50 px-6 py-20 text-center space-y-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-accent-soft border border-accent-purple/30">
              <ImageIcon className="h-5 w-5 text-accent-violet" />
            </div>
            <div className="space-y-1 max-w-sm">
              <p className="text-sm font-semibold text-text-primary">
                {creations.length === 0 ? "No creations yet" : "No matching creations"}
              </p>
              <p className="text-xs text-text-muted leading-relaxed">
                {creations.length === 0
                  ? "Start a conversation with the CreatiFlow AI agent to generate images and videos. They will appear here automatically."
                  : "Try adjusting your search query or switching media filters."}
              </p>
            </div>
            {creations.length === 0 && (
              <Link
                href="/"
                className="mt-2 rounded-xl bg-gradient-accent px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
              >
                Open Creative Studio
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pb-8">
            {filtered.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelected(item)}
                className="group flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-bg-surface cursor-pointer transition-all hover:border-accent-purple/40 hover:shadow-glow-sm"
              >
                <div className="relative aspect-[4/3] bg-black/40 overflow-hidden">
                  {item.type === "video" ? (
                    <video
                      src={item.url}
                      muted
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <img
                      src={item.url}
                      alt={item.prompt}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-md">
                    {item.type === "video" ? (
                      <Film className="h-3 w-3 text-accent-blue" />
                    ) : (
                      <ImageIcon className="h-3 w-3 text-accent-violet" />
                    )}
                    {item.type}
                  </span>
                </div>

                <div className="p-3.5 space-y-2.5 flex-1 flex flex-col">
                  <p className="text-xs text-text-primary line-clamp-2 leading-relaxed flex-1">
                    {item.prompt}
                  </p>
                  <div className="flex items-center justify-between text-[10px] text-text-muted pt-2 border-t border-border-subtle">
                    <span className="font-mono truncate max-w-[140px]">{item.model}</span>
                    <span>{formatRelativeTime(item.createdAt)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Detailed Preview Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md animate-fade-in"
          onClick={() => setSelected(null)}
        >
          <div
            className="relative flex max-h-[90vh] w-full max-w-4xl flex-col lg:flex-row overflow-hidden rounded-2xl border border-border-strong bg-bg-surface shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex-1 bg-black/50 flex items-center justify-center p-4 min-h-[260px]">
              {selected.type === "video" ? (
                <VideoPreview url={selected.url} className="max-h-[70vh]" />
              ) : (
                <img
                  src={selected.url}
                  alt={selected.prompt}
                  className="max-h-[70vh] w-auto rounded-xl object-contain"
                />
              )}
            </div>

            <div className="w-full lg:w-80 shrink-0 border-t lg:border-t-0 lg:border-l border-border-subtle p-5 flex flex-col justify-between gap-4 overflow-y-auto">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-accent-soft border border-accent-purple/30 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-accent-violet">
                    {selected.type}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="rounded-lg p-1 text-text-muted hover:bg-bg-hover hover:text-text-primary"
                    aria-label="Close preview"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                    Prompt
                  </p>
                  <p className="text-xs text-text-primary leading-relaxed">{selected.prompt}</p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-[10px] uppercase text-text-muted">Model</p>
                    <p className="font-mono text-text-primary truncate">{selected.model}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-text-muted">Created</p>
                    <p className="text-text-primary">
                      {new Date(selected.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  {selected.aspectRatio && (
                    <div>
                      <p className="text-[10px] uppercase text-text-muted">Aspect</p>
                      <p className="font-mono text-text-primary">{selected.aspectRatio}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-[10px] uppercase text-text-muted">Status</p>
                    <p className="capitalize text-emerald-400">{selected.status}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-4 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() =>
                    void downloadMediaFile(
                      selected.url,
                      `creatiflow-${selected.type}-${selected.id.slice(0, 8)}.${
                        selected.type === "video" ? "mp4" : "png"
                      }`
                    )
                  }
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-accent py-2 text-xs font-semibold text-white hover:opacity-95"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenConversation(selected.conversationId)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-bg-elevated py-2 text-xs font-medium text-text-primary hover:bg-bg-hover"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Open Conversation
                </button>

                {confirmDeleteId === selected.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleDelete(selected.id)}
                      className="flex-1 rounded-xl bg-rose-600 py-2 text-xs font-semibold text-white hover:bg-rose-500"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="flex-1 rounded-xl border border-border-subtle py-2 text-xs text-text-secondary hover:text-text-primary"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(selected.id)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/25 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Creation
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
