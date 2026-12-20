"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Film, Image as ImageIcon, Info, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { EXPLORE_CATEGORIES, EXPLORE_ITEMS, type ExploreInspirationItem } from "@/lib/explore-data";
import { storage } from "@/lib/storage";
import { cn } from "@/lib/utils";

export default function ExplorePage() {
  const router = useRouter();
  const { setActiveMode, selectConversation } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const filtered = useMemo(() => {
    if (selectedCategory === "All") return EXPLORE_ITEMS;
    return EXPLORE_ITEMS.filter((item) => item.category === selectedCategory);
  }, [selectedCategory]);

  const handleTryPrompt = (item: ExploreInspirationItem) => {
    storage.setPendingPrompt({
      text: item.prompt,
      mode: item.mode,
      aspectRatio: item.aspectRatio,
      style: item.style,
    });
    setActiveMode(item.mode);
    selectConversation(null);
    router.push("/");
  };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="mx-auto max-w-6xl space-y-6">
          {/* Header banner */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-accent-purple/30 bg-gradient-accent-soft px-3 py-1 text-[11px] font-medium text-accent-violet">
                <Sparkles className="h-3 w-3" />
                Curated Sample Inspiration
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
                Explore Creative Prompts
              </h2>
              <p className="text-sm text-text-secondary max-w-xl">
                Jump-start your next campaign with tested creative directions. Pick any card to
                load it into the CreatiFlow AI studio.
              </p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-xl border border-border-subtle bg-bg-surface px-3 py-2 text-[11px] text-text-muted shrink-0">
              <Info className="h-3.5 w-3.5 text-accent-blue shrink-0" />
              <span>Sample inspiration cards — not user-generated outputs</span>
            </div>
          </div>

          {/* Category filter pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {EXPLORE_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all",
                  selectedCategory === category
                    ? "border-accent-purple bg-gradient-accent text-white shadow-glow-sm"
                    : "border-border-subtle bg-bg-surface text-text-secondary hover:border-border-strong hover:text-text-primary"
                )}
              >
                {category}
              </button>
            ))}
          </div>

          {/* Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-8">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-border-subtle bg-bg-surface transition-all hover:border-accent-purple/40 hover:shadow-glow-sm"
              >
                <div className={`relative aspect-[4/3] overflow-hidden bg-gradient-to-br ${item.gradient}`}>
                  <img
                    src={item.previewUrl}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  <div className="absolute left-3 top-3 flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-md">
                      {item.mode === "video" ? (
                        <Film className="h-3 w-3 text-accent-blue" />
                      ) : (
                        <ImageIcon className="h-3 w-3 text-accent-violet" />
                      )}
                      {item.mode}
                    </span>
                  </div>
                  <span className="absolute bottom-2.5 left-3 rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-md">
                    {item.category}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-4 space-y-3">
                  <div className="flex-1 space-y-1.5">
                    <h3 className="text-sm font-semibold text-text-primary leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs text-text-secondary line-clamp-3 leading-relaxed">
                      {item.prompt}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
                    <span className="font-mono text-[10px] text-text-muted">
                      {item.aspectRatio} · {item.style}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleTryPrompt(item)}
                      className="inline-flex items-center gap-1 rounded-lg bg-gradient-accent px-2.5 py-1.5 text-[11px] font-semibold text-white hover:opacity-95 transition-opacity"
                    >
                      Try This Prompt
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
