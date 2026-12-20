"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { AuthChangeEvent, Session, User } from "@supabase/supabase-js";
import { DEFAULT_SETTINGS, storage } from "@/lib/storage";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  clearAllUserConversations,
  clearAllUserGenerations,
  createConversationRecord,
  deleteConversationRecord,
  deleteGenerationRecord,
  fetchUserProfile,
  fetchUserWorkspaceData,
  mapProfileToSettings,
  updateConversationRecord,
  upsertGenerationRecord,
  upsertMessageRecord,
  upsertUserProfile,
} from "@/lib/supabase/repository";
import { buildConversationTitle, generateId } from "@/lib/utils";
import type {
  AgentModelOption,
  ApiHealthStatus,
  AppSettings,
  ChatMessage,
  Conversation,
  GenerationItem,
  GenerationMode,
} from "@/types";
import { ToastContainer, type ToastItem } from "./Toast";

interface AppContextValue {
  hydrated: boolean;
  user: User | null;
  authLoading: boolean;
  storageMode: "supabase" | "local";
  supabaseConfigured: boolean;
  health: ApiHealthStatus & { supabaseConfigured?: boolean };
  agentModels: AgentModelOption[];
  settings: AppSettings;
  conversations: Conversation[];
  activeConversationId: string | null;
  activeConversation: Conversation | null;
  creations: GenerationItem[];
  sidebarOpen: boolean;
  mobileMenuOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  setMobileMenuOpen: (open: boolean) => void;
  activeMode: GenerationMode;
  setActiveMode: (mode: GenerationMode) => void;
  createConversation: (initialTitle?: string, mode?: GenerationMode) => Promise<Conversation>;
  selectConversation: (id: string | null) => void;
  deleteConversation: (id: string) => Promise<void>;
  updateConversationMeta: (
    id: string,
    patch: { title?: string; mode?: GenerationMode; falConversationId?: string }
  ) => Promise<void>;
  saveMessage: (conversationId: string, message: ChatMessage, persist?: boolean) => Promise<void>;
  clearConversationMessages: (conversationId: string) => Promise<void>;
  upsertGeneration: (generation: GenerationItem, persist?: boolean) => Promise<void>;
  deleteGeneration: (id: string) => Promise<void>;
  clearAllConversations: () => Promise<void>;
  clearAllCreations: () => Promise<void>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  signOut: () => Promise<void>;
  refreshWorkspace: () => Promise<void>;
  refreshHealth: () => Promise<void>;
  showToast: (message: string, type?: ToastItem["type"]) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const supabaseConfigured = isSupabaseConfigured();
  const storageMode: "supabase" | "local" = supabaseConfigured ? "supabase" : "local";

  const [hydrated, setHydrated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(supabaseConfigured);

  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [creations, setCreations] = useState<GenerationItem[]>([]);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeMode, setActiveMode] = useState<GenerationMode>("image");
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [health, setHealth] = useState<ApiHealthStatus & { supabaseConfigured?: boolean }>({
    configured: false,
    supabaseConfigured,
    sdkPackage: "@fal-ai/client@1.11.0-alpha.4",
    sdkMode: "alpha",
  });
  const [agentModels, setAgentModels] = useState<AgentModelOption[]>([]);

  const showToast = useCallback((message: string, type: ToastItem["type"] = "info") => {
    const id = generateId();
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Apply theme class to document element
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === "light") {
      root.classList.remove("dark");
      root.classList.add("light");
    } else {
      root.classList.remove("light");
      root.classList.add("dark");
    }
  }, [settings.theme]);

  const refreshHealth = useCallback(async () => {
    try {
      const res = await fetch("/api/health");
      if (res.ok) {
        const data = await res.json();
        setHealth(data);
        if (data.configured) {
          const modelsRes = await fetch("/api/models");
          if (modelsRes.ok) {
            const mData = await modelsRes.json();
            if (Array.isArray(mData.models)) {
              setAgentModels(mData.models);
            }
          }
        }
      }
    } catch {
      // Ignore network failure during health check
    }
  }, []);

  const loadSupabaseData = useCallback(async (currentUser: User) => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    try {
      const [profile, workspace] = await Promise.all([
        fetchUserProfile(supabase, currentUser.id),
        fetchUserWorkspaceData(supabase, currentUser.id),
      ]);

      if (profile) {
        const mapped = mapProfileToSettings(profile);
        setSettings(mapped);
        setActiveMode(mapped.defaultMode);
      } else {
        const fallbackName =
          currentUser.user_metadata?.display_name ||
          currentUser.email?.split("@")[0] ||
          "Creative Director";
        const initial = { ...DEFAULT_SETTINGS, displayName: fallbackName };
        setSettings(initial);
        await upsertUserProfile(supabase, currentUser.id, currentUser.email, initial).catch(() => {});
      }

      setConversations(workspace.conversations);
      setCreations(workspace.creations);
      setActiveConversationId((prev) =>
        prev && workspace.conversations.some((c) => c.id === prev) ? prev : null
      );
    } catch (err) {
      console.error("Supabase load failed:", err);
      showToast("Could not load your saved workspace from Supabase.", "error");
    }
  }, [showToast]);

  // Initial hydration & Supabase auth listener
  useEffect(() => {
    void refreshHealth();

    if (!supabaseConfigured) {
      const savedSettings = storage.loadSettings();
      const savedConversations = storage.loadConversations();
      const savedCreations = storage.loadCreations();
      setSettings(savedSettings);
      setActiveMode(savedSettings.defaultMode);
      setConversations(savedConversations);
      setCreations(savedCreations);
      setAuthLoading(false);
      setHydrated(true);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setAuthLoading(false);
      setHydrated(true);
      return;
    }

    let active = true;

    supabase.auth.getUser().then(({ data }: { data: { user: User | null } }) => {
      if (!active) return;
      const u = data.user ?? null;
      setUser(u);
      setAuthLoading(false);
      setHydrated(true);
      if (u) {
        void loadSupabaseData(u);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange(
      (_event: AuthChangeEvent, session: Session | null) => {
        const u = session?.user ?? null;
        setUser(u);
        if (u) {
          void loadSupabaseData(u);
        } else {
          setConversations([]);
          setCreations([]);
          setActiveConversationId(null);
        }
      }
    );

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [supabaseConfigured, loadSupabaseData, refreshHealth]);

  // LocalStorage sync only when Supabase is not configured
  useEffect(() => {
    if (!hydrated || supabaseConfigured) return;
    storage.saveConversations(conversations);
  }, [conversations, hydrated, supabaseConfigured]);

  useEffect(() => {
    if (!hydrated || supabaseConfigured) return;
    storage.saveCreations(creations);
  }, [creations, hydrated, supabaseConfigured]);

  useEffect(() => {
    if (!hydrated || supabaseConfigured) return;
    storage.saveSettings(settings);
  }, [settings, hydrated, supabaseConfigured]);

  const refreshWorkspace = useCallback(async () => {
    if (supabaseConfigured && user) {
      await loadSupabaseData(user);
    }
  }, [supabaseConfigured, user, loadSupabaseData]);

  const createConversation = useCallback(
    async (initialTitle?: string, mode?: GenerationMode): Promise<Conversation> => {
      const now = new Date().toISOString();
      const conv: Conversation = {
        id: generateId(),
        title: initialTitle ? buildConversationTitle(initialTitle) : "New creative session",
        mode: mode ?? activeMode,
        messages: [],
        createdAt: now,
        updatedAt: now,
      };

      setConversations((prev) => [conv, ...prev]);
      setActiveConversationId(conv.id);

      if (supabaseConfigured && user) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          try {
            await createConversationRecord(supabase, user.id, {
              id: conv.id,
              title: conv.title,
              mode: conv.mode,
            });
          } catch (err) {
            console.error("Failed to create conversation:", err);
            showToast("Failed to save conversation to Supabase.", "error");
          }
        }
      }

      return conv;
    },
    [activeMode, supabaseConfigured, user, showToast]
  );

  const selectConversation = useCallback((id: string | null) => {
    setActiveConversationId(id);
    setMobileMenuOpen(false);
  }, []);

  const updateConversationMeta = useCallback(
    async (
      id: string,
      patch: { title?: string; mode?: GenerationMode; falConversationId?: string }
    ) => {
      const updatedAt = new Date().toISOString();
      setConversations((prev) =>
        prev
          .map((c) => (c.id === id ? { ...c, ...patch, updatedAt } : c))
          .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      );

      if (supabaseConfigured && user) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          await updateConversationRecord(supabase, user.id, id, patch).catch((err) => {
            console.error("Failed to update conversation:", err);
          });
        }
      }
    },
    [supabaseConfigured, user]
  );

  const deleteConversation = useCallback(
    async (id: string) => {
      setConversations((prev) => prev.filter((c) => c.id !== id));
      setCreations((prev) => prev.filter((g) => g.conversationId !== id));
      if (activeConversationId === id) {
        setActiveConversationId(null);
      }

      if (supabaseConfigured && user) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          try {
            await deleteConversationRecord(supabase, user.id, id);
          } catch (err) {
            console.error("Delete conversation failed:", err);
            showToast("Failed to delete conversation.", "error");
            return;
          }
        }
      }
      showToast("Conversation deleted.", "success");
    },
    [activeConversationId, supabaseConfigured, user, showToast]
  );

  const saveMessage = useCallback(
    async (conversationId: string, message: ChatMessage, persist = true) => {
      const now = new Date().toISOString();
      setConversations((prev) =>
        prev
          .map((c) => {
            if (c.id !== conversationId) return c;
            const exists = c.messages.some((m) => m.id === message.id);
            const messages = exists
              ? c.messages.map((m) => (m.id === message.id ? message : m))
              : [...c.messages, message];
            return { ...c, messages, updatedAt: now };
          })
          .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      );

      if (persist && supabaseConfigured && user) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          await upsertMessageRecord(supabase, user.id, conversationId, message).catch((err) => {
            console.error("Failed to save message to Supabase:", err);
          });
        }
      }
    },
    [supabaseConfigured, user]
  );

  const clearConversationMessages = useCallback(
    async (conversationId: string) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === conversationId ? { ...c, messages: [] } : c))
      );
      if (supabaseConfigured && user) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          await supabase
            .from("messages")
            .delete()
            .eq("conversation_id", conversationId)
            .eq("user_id", user.id);
        }
      }
      showToast("Conversation cleared.", "info");
    },
    [supabaseConfigured, user, showToast]
  );

  const upsertGeneration = useCallback(
    async (generation: GenerationItem, persist = true) => {
      setCreations((prev) => {
        const idx = prev.findIndex((g) => g.id === generation.id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = generation;
          return copy;
        }
        return [generation, ...prev];
      });

      if (persist && supabaseConfigured && user) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          await upsertGenerationRecord(supabase, user.id, generation).catch((err) => {
            console.error("Failed to save generation to Supabase:", err);
          });
        }
      }
    },
    [supabaseConfigured, user]
  );

  const deleteGeneration = useCallback(
    async (id: string) => {
      setCreations((prev) => prev.filter((g) => g.id !== id));
      setConversations((prev) =>
        prev.map((c) => ({
          ...c,
          messages: c.messages.map((m) =>
            m.generations
              ? { ...m, generations: m.generations.filter((g) => g.id !== id) }
              : m
          ),
        }))
      );

      if (supabaseConfigured && user) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          try {
            await deleteGenerationRecord(supabase, user.id, id);
          } catch (err) {
            console.error("Delete generation failed:", err);
            showToast("Failed to delete creation.", "error");
            return;
          }
        }
      }
      showToast("Creation removed.", "success");
    },
    [supabaseConfigured, user, showToast]
  );

  const clearAllConversations = useCallback(async () => {
    setConversations([]);
    setCreations([]);
    setActiveConversationId(null);

    if (supabaseConfigured && user) {
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        await clearAllUserConversations(supabase, user.id);
      }
    } else {
      storage.clearConversations();
      storage.clearCreations();
    }
    showToast("All conversations cleared.", "success");
  }, [supabaseConfigured, user, showToast]);

  const clearAllCreations = useCallback(async () => {
    setCreations([]);
    setConversations((prev) =>
      prev.map((c) => ({
        ...c,
        messages: c.messages.map((m) => ({ ...m, generations: undefined })),
      }))
    );

    if (supabaseConfigured && user) {
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        await clearAllUserGenerations(supabase, user.id);
      }
    } else {
      storage.clearCreations();
    }
    showToast("All saved creations cleared.", "success");
  }, [supabaseConfigured, user, showToast]);

  const updateSettings = useCallback(
    async (patch: Partial<AppSettings>) => {
      const next = { ...settings, ...patch };
      setSettings(next);

      if (supabaseConfigured && user) {
        const supabase = createSupabaseBrowserClient();
        if (supabase) {
          try {
            await upsertUserProfile(supabase, user.id, user.email, next);
          } catch (err) {
            console.error("Failed to update profile:", err);
            showToast("Failed to save settings to Supabase.", "error");
            return;
          }
        }
      }
    },
    [settings, supabaseConfigured, user, showToast]
  );

  const signOut = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setConversations([]);
    setCreations([]);
    setActiveConversationId(null);
    showToast("Signed out successfully.", "info");
  }, [showToast]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId]
  );

  const value: AppContextValue = {
    hydrated,
    user,
    authLoading,
    storageMode,
    supabaseConfigured,
    health,
    agentModels,
    settings,
    conversations,
    activeConversationId,
    activeConversation,
    creations,
    sidebarOpen,
    mobileMenuOpen,
    setSidebarOpen,
    setMobileMenuOpen,
    activeMode,
    setActiveMode,
    createConversation,
    selectConversation,
    deleteConversation,
    updateConversationMeta,
    saveMessage,
    clearConversationMessages,
    upsertGeneration,
    deleteGeneration,
    clearAllConversations,
    clearAllCreations,
    updateSettings,
    signOut,
    refreshWorkspace,
    refreshHealth,
    showToast,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
