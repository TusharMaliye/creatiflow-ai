"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Cpu,
  Menu,
  Moon,
  Settings,
  Sparkles,
  Sun,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useApp } from "./AppProvider";

export function Header() {
  const pathname = usePathname();
  const {
    user,
    supabaseConfigured,
    health,
    settings,
    activeConversation,
    creations,
    setMobileMenuOpen,
    updateSettings,
  } = useApp();

  const workspaceTitle = pathname.startsWith("/explore")
    ? "Explore Inspiration"
    : pathname.startsWith("/creations")
      ? "My Creations"
      : pathname.startsWith("/settings")
        ? "Settings"
        : activeConversation?.title ?? "Creative Studio";

  const toggleTheme = () => {
    void updateSettings({ theme: settings.theme === "dark" ? "light" : "dark" });
  };

  const initials = (settings.displayName || user?.email || "C")
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border-subtle bg-bg-surface/80 px-4 lg:px-6 backdrop-blur-xl">
      {/* Left: Mobile toggle + Branding/Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="rounded-lg p-2 text-text-secondary hover:bg-bg-hover hover:text-text-primary lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 lg:hidden">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-accent">
            <Sparkles className="h-3.5 w-3.5 text-white" />
          </div>
        </div>

        <div className="min-w-0">
          <h1 className="truncate text-sm sm:text-[15px] font-semibold text-text-primary">
            {workspaceTitle}
          </h1>
          <p className="hidden sm:block text-[11px] text-text-muted truncate">
            CreatiFlow AI · Powered by fal Agent SDK (Alpha)
          </p>
        </div>
      </div>

      {/* Right: Indicators + Actions */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Agent connection indicator */}
        <Link
          href="/settings"
          className={cn(
            "hidden md:flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
            health.configured
              ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/15"
              : "border-amber-500/25 bg-amber-500/10 text-amber-400 hover:bg-amber-500/15"
          )}
          title={
            health.configured
              ? "fal Agent SDK connected"
              : "Configure FAL_KEY in .env.local to enable live generation"
          }
        >
          <Cpu className="h-3 w-3" />
          <span className="truncate max-w-[140px]">
            {health.configured
              ? settings.selectedAgentModel || "fal Agent · Auto"
              : "Setup API Key"}
          </span>
        </Link>

        {/* Generations usage counter */}
        <Link
          href="/creations"
          className="hidden sm:flex items-center gap-1.5 rounded-full border border-border-subtle bg-bg-elevated px-3 py-1 text-xs font-medium text-text-secondary hover:text-text-primary hover:border-border-strong transition-colors"
          title="Saved creations"
        >
          <Zap className="h-3 w-3 text-accent-violet" />
          <span className="font-mono">{creations.length}</span>
          <span className="hidden xl:inline text-text-muted">creations</span>
        </Link>

        {/* Theme toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-bg-elevated text-text-secondary hover:text-text-primary hover:border-border-strong transition-colors"
          aria-label={`Switch to ${settings.theme === "dark" ? "light" : "dark"} mode`}
          title={`Switch to ${settings.theme === "dark" ? "light" : "dark"} mode`}
        >
          {settings.theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Settings shortcut */}
        <Link
          href="/settings"
          className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-bg-elevated text-text-secondary hover:text-text-primary hover:border-border-strong transition-colors"
          aria-label="Settings"
          title="Settings"
        >
          <Settings className="h-4 w-4" />
        </Link>

        {/* Avatar / Auth CTA */}
        {supabaseConfigured && !user ? (
          <Link
            href="/login"
            className="rounded-xl bg-gradient-accent px-3.5 py-2 text-xs font-semibold text-white shadow-glow-sm hover:opacity-95 transition-opacity"
          >
            Sign In
          </Link>
        ) : (
          <Link
            href="/settings"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-accent text-xs font-semibold text-white shadow-glow-sm hover:opacity-95 transition-opacity"
            title={settings.displayName}
          >
            {initials}
          </Link>
        )}
      </div>
    </header>
  );
}
