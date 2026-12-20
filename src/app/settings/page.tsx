"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Database,
  Info,
  Moon,
  Save,
  ShieldCheck,
  Sliders,
  Sun,
  Trash2,
  User,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { ASPECT_RATIO_OPTIONS, STYLE_OPTIONS } from "@/lib/fal/models";
import type { AspectRatio, CreativeStyle, GenerationMode } from "@/types";

export default function SettingsPage() {
  const {
    user,
    storageMode,
    supabaseConfigured,
    health,
    agentModels,
    settings,
    conversations,
    creations,
    updateSettings,
    clearAllConversations,
    clearAllCreations,
    showToast,
  } = useApp();

  const [displayName, setDisplayName] = useState(settings.displayName);
  const [role, setRole] = useState(settings.role);
  const [confirmClearChats, setConfirmClearChats] = useState(false);
  const [confirmClearCreations, setConfirmClearCreations] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setDisplayName(settings.displayName);
    setRole(settings.role);
  }, [settings.displayName, settings.role]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    await updateSettings({
      displayName: displayName.trim() || "Creative Director",
      role: role.trim() || "Designer & Builder",
    });
    setSavingProfile(false);
    showToast("Profile updated.", "success");
  };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="mx-auto max-w-3xl space-y-6 pb-10">
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
              Settings
            </h2>
            <p className="text-sm text-text-secondary">
              Manage your profile, creative agent defaults, storage, and connection status.
            </p>
          </div>

          {/* Connection Status */}
          <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-accent-violet" />
              <h3 className="text-sm font-semibold text-text-primary">Service Status</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-border-subtle bg-bg-elevated p-3">
                <div>
                  <p className="font-medium text-text-primary">fal Agent SDK (Alpha)</p>
                  <p className="text-[11px] font-mono text-text-muted">{health.sdkPackage}</p>
                </div>
                {health.configured ? (
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Connected
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                    <XCircle className="h-3.5 w-3.5" /> Key Missing
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border-subtle bg-bg-elevated p-3">
                <div>
                  <p className="font-medium text-text-primary">Supabase Auth & DB</p>
                  <p className="text-[11px] text-text-muted">
                    {storageMode === "supabase" ? "Cloud Postgres + Storage" : "Local browser MVP"}
                  </p>
                </div>
                {supabaseConfigured ? (
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {user ? "Signed In" : "Configured"}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                    <XCircle className="h-3.5 w-3.5" /> Not Set
                  </span>
                )}
              </div>
            </div>
            <p className="text-[11px] text-text-muted">
              API credentials (<code className="font-mono">FAL_KEY</code>) are read exclusively on
              the server and never exposed to the browser.
            </p>
          </section>

          {/* General / Profile */}
          <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 space-y-4">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-accent-violet" />
              <h3 className="text-sm font-semibold text-text-primary">General & Profile</h3>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-text-secondary">Display name</label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full rounded-xl border border-border-subtle bg-bg-elevated px-3.5 py-2 text-sm text-text-primary focus:border-accent-purple focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-text-secondary">Role</label>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full rounded-xl border border-border-subtle bg-bg-elevated px-3.5 py-2 text-sm text-text-primary focus:border-accent-purple focus:outline-none"
                  />
                </div>
              </div>

              {user?.email && (
                <div className="text-xs text-text-muted">
                  Signed in as <span className="font-medium text-text-primary">{user.email}</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-text-secondary">Theme</span>
                  <div className="inline-flex rounded-xl border border-border-subtle bg-bg-elevated p-0.5">
                    <button
                      type="button"
                      onClick={() => void updateSettings({ theme: "dark" })}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                        settings.theme === "dark"
                          ? "bg-gradient-accent text-white"
                          : "text-text-secondary hover:text-text-primary"
                      }`}
                    >
                      <Moon className="h-3 w-3" /> Dark
                    </button>
                    <button
                      type="button"
                      onClick={() => void updateSettings({ theme: "light" })}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                        settings.theme === "light"
                          ? "bg-gradient-accent text-white"
                          : "text-text-secondary hover:text-text-primary"
                      }`}
                    >
                      <Sun className="h-3 w-3" /> Light
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-accent px-4 py-2 text-xs font-semibold text-white shadow-glow-sm hover:opacity-95 disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Profile
                </button>
              </div>
            </form>
          </section>

          {/* Generation Preferences */}
          <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-accent-violet" />
              <h3 className="text-sm font-semibold text-text-primary">Generation Preferences</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-text-secondary">Default mode</label>
                <select
                  value={settings.defaultMode}
                  onChange={(e) =>
                    void updateSettings({ defaultMode: e.target.value as GenerationMode })
                  }
                  className="w-full rounded-xl border border-border-subtle bg-bg-elevated px-3 py-2 text-xs text-text-primary focus:border-accent-purple focus:outline-none"
                >
                  <option value="image">Image Generation</option>
                  <option value="video">Video Generation</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-text-secondary">Default aspect ratio</label>
                <select
                  value={settings.defaultAspectRatio}
                  onChange={(e) =>
                    void updateSettings({ defaultAspectRatio: e.target.value as AspectRatio })
                  }
                  className="w-full rounded-xl border border-border-subtle bg-bg-elevated px-3 py-2 text-xs text-text-primary focus:border-accent-purple focus:outline-none"
                >
                  {ASPECT_RATIO_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label} ({opt.hint})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-text-secondary">Default style</label>
                <select
                  value={settings.defaultStyle}
                  onChange={(e) =>
                    void updateSettings({ defaultStyle: e.target.value as CreativeStyle })
                  }
                  className="w-full rounded-xl border border-border-subtle bg-bg-elevated px-3 py-2 text-xs text-text-primary focus:border-accent-purple focus:outline-none"
                >
                  {STYLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {agentModels.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-text-secondary">Agent model</label>
                <select
                  value={settings.selectedAgentModel ?? ""}
                  onChange={(e) =>
                    void updateSettings({ selectedAgentModel: e.target.value || null })
                  }
                  className="w-full rounded-xl border border-border-subtle bg-bg-elevated px-3 py-2 text-xs text-text-primary focus:border-accent-purple focus:outline-none"
                >
                  <option value="">Auto (Recommended)</option>
                  {agentModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label} {m.tag ? `(${m.tag})` : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-3 pt-2 border-t border-border-subtle">
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <p className="text-xs font-medium text-text-primary">
                    Ask clarifying questions on ambiguous prompts
                  </p>
                  <p className="text-[11px] text-text-muted">
                    Sets <code className="font-mono">fal.on_ambiguity: &quot;ask&quot;</code> on the Agent SDK.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.askBeforeGenerating}
                  onChange={(e) =>
                    void updateSettings({ askBeforeGenerating: e.target.checked })
                  }
                  className="h-4 w-4 accent-violet-500 rounded"
                />
              </label>

              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <p className="text-xs font-medium text-text-primary">
                    Review plan before generating media
                  </p>
                  <p className="text-[11px] text-text-muted">
                    Requests explicit approval before running generation tools.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.reviewBeforeGenerating}
                  onChange={(e) =>
                    void updateSettings({ reviewBeforeGenerating: e.target.checked })
                  }
                  className="h-4 w-4 accent-violet-500 rounded"
                />
              </label>
            </div>
          </section>

          {/* Storage Management */}
          <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-accent-violet" />
              <h3 className="text-sm font-semibold text-text-primary">Data & Storage</h3>
            </div>

            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-elevated p-3.5">
                <div>
                  <p className="text-xs font-medium text-text-primary">
                    Clear conversation history ({conversations.length})
                  </p>
                  <p className="text-[11px] text-text-muted">
                    Removes all saved chats and associated messages permanently.
                  </p>
                </div>
                {confirmClearChats ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        void clearAllConversations();
                        setConfirmClearChats(false);
                      }}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearChats(false)}
                      className="rounded-lg border border-border-subtle px-3 py-1.5 text-xs text-text-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={conversations.length === 0}
                    onClick={() => setConfirmClearChats(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 px-3 py-1.5 text-xs font-medium text-rose-400 hover:bg-rose-500/10 disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear Chats
                  </button>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-elevated p-3.5">
                <div>
                  <p className="text-xs font-medium text-text-primary">
                    Clear saved creations ({creations.length})
                  </p>
                  <p className="text-[11px] text-text-muted">
                    Removes generated image and video records from My Creations.
                  </p>
                </div>
                {confirmClearCreations ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        void clearAllCreations();
                        setConfirmClearCreations(false);
                      }}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearCreations(false)}
                      className="rounded-lg border border-border-subtle px-3 py-1.5 text-xs text-text-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={creations.length === 0}
                    onClick={() => setConfirmClearCreations(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 px-3 py-1.5 text-xs font-medium text-rose-400 hover:bg-rose-500/10 disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear Creations
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* About */}
          <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 space-y-2.5">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-accent-violet" />
              <h3 className="text-sm font-semibold text-text-primary">About CreatiFlow AI</h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
              <div>
                <p className="text-[10px] uppercase text-text-muted">Version</p>
                <p className="font-mono text-text-primary">1.0.0</p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-text-muted">Framework</p>
                <p className="text-text-primary">Next.js 15</p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-text-muted">AI Runtime</p>
                <p className="text-text-primary">fal Agent SDK</p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-text-muted">Backend</p>
                <p className="text-text-primary">Supabase</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
