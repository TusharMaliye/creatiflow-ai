"use client";

import React from "react";
import Link from "next/link";
import { AlertCircle, ArrowUpRight, Film, Image as ImageIcon, Sparkles } from "lucide-react";
import { WELCOME_EXAMPLE_PROMPTS } from "@/lib/explore-data";
import type { AspectRatio, CreativeStyle, GenerationMode } from "@/types";
import { useApp } from "./AppProvider";

export function EmptyState({
  onSelectExample,
}: {
  onSelectExample: (example: {
    prompt: string;
    mode: GenerationMode;
    aspectRatio: AspectRatio;
    style: CreativeStyle;
  }) => void;
}) {
  const { health, supabaseConfigured, user } = useApp();

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-8 sm:py-12 hero-aura overflow-y-auto">
      <div className="w-full max-w-3xl space-y-8 animate-fade-in">
        {/* Badge + Headline */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-accent-purple/30 bg-gradient-accent-soft px-3.5 py-1 text-xs font-medium text-text-primary">
            <Sparkles className="h-3.5 w-3.5 text-accent-violet" />
            <span>Powered by fal Agent SDK (Alpha)</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-text-primary leading-[1.1]">
            Bring your creative ideas{" "}
            <span className="text-gradient">to life.</span>
          </h2>

          <p className="mx-auto max-w-xl text-sm sm:text-base text-text-secondary leading-relaxed">
            Describe your idea. Let your AI creative agent handle the rest — asking clarifying
            questions, choosing the right fal.ai model, and generating or refining images and videos.
          </p>
        </div>

        {/* Helpful setup notices (non-blocking) */}
        {(!health.configured || (supabaseConfigured && !user)) && (
          <div className="mx-auto flex flex-col sm:flex-row items-center justify-center gap-3 max-w-2xl">
            {supabaseConfigured && !user && (
              <Link
                href="/login"
                className="flex w-full sm:w-auto items-center gap-2 rounded-xl border border-accent-purple/30 bg-bg-surface/80 px-4 py-2.5 text-xs text-text-primary hover:border-accent-purple/60 transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5 text-accent-violet shrink-0" />
                <span>Sign in with Supabase to save chats & creations</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-text-muted shrink-0" />
              </Link>
            )}
            {!health.configured && (
              <Link
                href="/settings"
                className="flex w-full sm:w-auto items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-300 hover:bg-amber-500/15 transition-colors"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>Add FAL_KEY in .env.local to run live generations</span>
              </Link>
            )}
          </div>
        )}

        {/* Example prompt grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {WELCOME_EXAMPLE_PROMPTS.map((item) => (
            <button
              key={item.title}
              type="button"
              onClick={() => onSelectExample(item)}
              className="group flex flex-col items-start justify-between rounded-2xl border border-border-subtle bg-bg-surface/80 p-4 text-left transition-all hover:border-accent-purple/40 hover:bg-bg-elevated hover:shadow-glow-sm active:scale-[0.99]"
            >
              <div className="flex w-full items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-bg-elevated border border-border-subtle px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-text-secondary">
                  {item.mode === "video" ? (
                    <Film className="h-3 w-3 text-accent-blue" />
                  ) : (
                    <ImageIcon className="h-3 w-3 text-accent-violet" />
                  )}
                  {item.mode}
                </span>
                <ArrowUpRight className="h-4 w-4 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-violet" />
              </div>

              <div>
                <p className="text-sm font-semibold text-text-primary group-hover:text-white transition-colors">
                  {item.title}
                </p>
                <p className="mt-1 text-xs text-text-muted line-clamp-2 leading-relaxed">
                  {item.prompt}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
