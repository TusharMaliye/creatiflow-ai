"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  FolderKanban,
  Home,
  Image as ImageIcon,
  LogIn,
  LogOut,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Sparkles,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { cn, formatRelativeTime } from "@/lib/utils";
import { useApp } from "./AppProvider";

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    supabaseConfigured,
    settings,
    conversations,
    activeConversationId,
    sidebarOpen,
    mobileMenuOpen,
    setSidebarOpen,
    setMobileMenuOpen,
    activeMode,
    setActiveMode,
    selectConversation,
    deleteConversation,
    signOut,
  } = useApp();

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleNewChat = (mode?: "image" | "video") => {
    if (mode) setActiveMode(mode);
    selectConversation(null);
    router.push("/");
  };

  const handleOpenConversation = (id: string) => {
    selectConversation(id);
    router.push("/");
  };

  const handleDeleteConfirm = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    await deleteConversation(id);
    setConfirmDeleteId(null);
  };

  const navItems = [
    {
      label: "Home",
      href: "/",
      icon: Home,
      active: pathname === "/" && !activeConversationId,
      onClick: () => selectConversation(null),
    },
    {
      label: "Explore",
      href: "/explore",
      icon: Compass,
      active: pathname.startsWith("/explore"),
    },
    {
      label: "My Creations",
      href: "/creations",
      icon: FolderKanban,
      active: pathname.startsWith("/creations"),
    },
  ];

  const modeItems = [
    {
      label: "Image Generation",
      icon: ImageIcon,
      mode: "image" as const,
      active: pathname === "/" && activeMode === "image",
    },
    {
      label: "Video Generation",
      icon: Video,
      mode: "video" as const,
      active: pathname === "/" && activeMode === "video",
    },
  ];

  const initials = (settings.displayName || user?.email || "C")
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const sidebarContent = (isMobile: boolean) => (
    <aside
      className={cn(
        "flex h-full flex-col border-r border-border-subtle bg-bg-surface transition-all duration-200 ease-out",
        !isMobile && (sidebarOpen ? "w-[264px]" : "w-[72px]"),
        isMobile && "w-[280px] shadow-2xl"
      )}
    >
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center justify-between px-4 border-b border-border-subtle">
        <Link
          href="/"
          onClick={() => selectConversation(null)}
          className={cn(
            "flex items-center gap-2.5 overflow-hidden",
            !sidebarOpen && !isMobile && "justify-center w-full"
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-accent shadow-glow-sm">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          {(sidebarOpen || isMobile) && (
            <div className="flex flex-col leading-none">
              <span className="text-[15px] font-semibold tracking-tight text-text-primary">
                CreatiFlow <span className="text-gradient font-bold">AI</span>
              </span>
              <span className="text-[10px] text-text-muted mt-0.5 font-medium tracking-wide uppercase">
                Creative Agent
              </span>
            </div>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-text-secondary hover:bg-bg-hover hover:text-text-primary transition-colors"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          sidebarOpen && (
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="rounded-lg p-1.5 text-text-muted hover:bg-bg-hover hover:text-text-primary transition-colors"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {/* New Chat Button */}
      <div className="p-3">
        <button
          type="button"
          onClick={() => handleNewChat()}
          className={cn(
            "flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-accent px-3 py-2.5 text-sm font-medium text-white shadow-glow-sm transition-all hover:opacity-95 active:scale-[0.99]",
            !sidebarOpen && !isMobile && "px-0"
          )}
          title="New Chat"
        >
          <Plus className="h-4 w-4 shrink-0" />
          {(sidebarOpen || isMobile) && <span>New Chat</span>}
        </button>

        {!sidebarOpen && !isMobile && (
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="mt-2 flex w-full items-center justify-center rounded-xl border border-border-subtle p-2 text-text-secondary hover:bg-bg-hover hover:text-text-primary transition-colors"
            aria-label="Expand sidebar"
            title="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Scrollable Navigation + Conversations */}
      <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-5">
        {/* Main Nav */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  item.onClick?.();
                  setMobileMenuOpen(false);
                }}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  item.active
                    ? "bg-bg-elevated text-text-primary border border-border-subtle"
                    : "text-text-secondary hover:bg-bg-hover hover:text-text-primary border border-transparent",
                  !sidebarOpen && !isMobile && "justify-center px-0"
                )}
                title={item.label}
              >
                <Icon className={cn("h-4 w-4 shrink-0", item.active && "text-accent-purple")} />
                {(sidebarOpen || isMobile) && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Generation Modes */}
        <div className="space-y-1">
          {(sidebarOpen || isMobile) && (
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-1.5">
              Studio Modes
            </p>
          )}
          {modeItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.mode}
                type="button"
                onClick={() => handleNewChat(item.mode)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  item.active
                    ? "bg-gradient-accent-soft text-text-primary border border-accent-purple/30"
                    : "text-text-secondary hover:bg-bg-hover hover:text-text-primary border border-transparent",
                  !sidebarOpen && !isMobile && "justify-center px-0"
                )}
                title={item.label}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    item.active ? "text-accent-violet" : "text-text-muted"
                  )}
                />
                {(sidebarOpen || isMobile) && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </div>

        {/* Recent Conversations */}
        {(sidebarOpen || isMobile) && (
          <div className="space-y-1">
            <div className="flex items-center justify-between px-3 mb-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                Recent Chats
              </p>
              {conversations.length > 0 && (
                <span className="text-[10px] font-mono text-text-muted">
                  {conversations.length}
                </span>
              )}
            </div>

            {conversations.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border-subtle px-3 py-4 text-center">
                <p className="text-xs text-text-muted">
                  {supabaseConfigured && !user
                    ? "Sign in to sync your chats across sessions."
                    : "Your recent conversations will appear here."}
                </p>
              </div>
            ) : (
              <div className="space-y-0.5">
                {conversations.slice(0, 25).map((conv) => {
                  const isActive = pathname === "/" && activeConversationId === conv.id;
                  const isConfirming = confirmDeleteId === conv.id;
                  return (
                    <div
                      key={conv.id}
                      onClick={() => handleOpenConversation(conv.id)}
                      className={cn(
                        "group flex items-center gap-2 rounded-xl px-2.5 py-2 cursor-pointer transition-colors border",
                        isActive
                          ? "bg-bg-elevated border-border-subtle text-text-primary"
                          : "border-transparent text-text-secondary hover:bg-bg-hover hover:text-text-primary"
                      )}
                    >
                      <MessageSquare
                        className={cn(
                          "h-3.5 w-3.5 shrink-0",
                          isActive ? "text-accent-purple" : "text-text-muted"
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium leading-tight">
                          {conv.title}
                        </p>
                        <p className="text-[10px] text-text-muted mt-0.5">
                          {formatRelativeTime(conv.updatedAt)}
                        </p>
                      </div>

                      {isConfirming ? (
                        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteConfirm(e, conv.id)}
                            className="rounded-md bg-rose-600 px-1.5 py-0.5 text-[10px] font-medium text-white hover:bg-rose-500"
                          >
                            Del
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-md bg-bg-base px-1.5 py-0.5 text-[10px] text-text-secondary hover:text-text-primary"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteId(conv.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 rounded-lg p-1 text-text-muted hover:text-rose-400 hover:bg-rose-500/10 transition-all"
                          aria-label="Delete conversation"
                          title="Delete conversation"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Settings + Profile */}
      <div className="shrink-0 border-t border-border-subtle p-3 space-y-2">
        <Link
          href="/settings"
          onClick={() => setMobileMenuOpen(false)}
          className={cn(
            "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
            pathname.startsWith("/settings")
              ? "bg-bg-elevated text-text-primary border border-border-subtle"
              : "text-text-secondary hover:bg-bg-hover hover:text-text-primary border border-transparent",
            !sidebarOpen && !isMobile && "justify-center px-0"
          )}
          title="Settings"
        >
          <Settings className="h-4 w-4 shrink-0" />
          {(sidebarOpen || isMobile) && <span>Settings</span>}
        </Link>

        {supabaseConfigured && !user ? (
          <Link
            href="/login"
            onClick={() => setMobileMenuOpen(false)}
            className={cn(
              "flex items-center gap-2.5 rounded-xl border border-accent-purple/30 bg-gradient-accent-soft px-3 py-2 text-sm font-medium text-text-primary hover:opacity-90 transition-opacity",
              !sidebarOpen && !isMobile && "justify-center px-0"
            )}
          >
            <LogIn className="h-4 w-4 shrink-0 text-accent-violet" />
            {(sidebarOpen || isMobile) && <span>Sign In</span>}
          </Link>
        ) : (
          <div
            className={cn(
              "flex items-center gap-2.5 rounded-xl bg-bg-elevated/60 border border-border-subtle p-2",
              !sidebarOpen && !isMobile && "justify-center p-1.5"
            )}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-accent text-xs font-semibold text-white">
              {initials}
            </div>
            {(sidebarOpen || isMobile) && (
              <>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-text-primary">
                    {settings.displayName}
                  </p>
                  <p className="truncate text-[10px] text-text-muted">
                    {user?.email ?? settings.role}
                  </p>
                </div>
                {user && (
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="rounded-lg p-1.5 text-text-muted hover:text-text-primary hover:bg-bg-hover transition-colors"
                    aria-label="Sign out"
                    title="Sign out"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <div className="hidden lg:block h-full shrink-0">{sidebarContent(false)}</div>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 h-full">{sidebarContent(true)}</div>
        </div>
      )}
    </>
  );
}
