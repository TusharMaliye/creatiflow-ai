import type { AppSettings, Conversation, GenerationItem } from "@/types";

const STORAGE_KEYS = {
  conversations: "creatiflow_conversations_v1",
  creations: "creatiflow_creations_v1",
  settings: "creatiflow_settings_v1",
  pendingPrompt: "creatiflow_pending_prompt_v1",
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  displayName: "Creative Director",
  role: "Designer & Builder",
  theme: "dark",
  defaultMode: "image",
  defaultAspectRatio: "16:9",
  defaultStyle: "cinematic",
  askBeforeGenerating: true,
  reviewBeforeGenerating: false,
  selectedAgentModel: null,
};

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/**
 * Storage repository interface — keeps MVP localStorage persistence cleanly
 * decoupled so a future database (e.g. Postgres / Supabase) can drop in here.
 */
export const storage = {
  loadConversations(): Conversation[] {
    if (!isBrowser()) return [];
    const items = safeParse<Conversation[]>(window.localStorage.getItem(STORAGE_KEYS.conversations), []);
    return Array.isArray(items) ? items : [];
  },

  saveConversations(conversations: Conversation[]): void {
    if (!isBrowser()) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.conversations, JSON.stringify(conversations));
    } catch {
      // Ignore storage quota errors gracefully
    }
  },

  clearConversations(): void {
    if (!isBrowser()) return;
    window.localStorage.removeItem(STORAGE_KEYS.conversations);
  },

  loadCreations(): GenerationItem[] {
    if (!isBrowser()) return [];
    const items = safeParse<GenerationItem[]>(window.localStorage.getItem(STORAGE_KEYS.creations), []);
    return Array.isArray(items) ? items : [];
  },

  saveCreations(creations: GenerationItem[]): void {
    if (!isBrowser()) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.creations, JSON.stringify(creations));
    } catch {
      // Ignore storage quota errors gracefully
    }
  },

  clearCreations(): void {
    if (!isBrowser()) return;
    window.localStorage.removeItem(STORAGE_KEYS.creations);
  },

  loadSettings(): AppSettings {
    if (!isBrowser()) return DEFAULT_SETTINGS;
    const saved = safeParse<Partial<AppSettings>>(window.localStorage.getItem(STORAGE_KEYS.settings), {});
    return { ...DEFAULT_SETTINGS, ...saved };
  },

  saveSettings(settings: AppSettings): void {
    if (!isBrowser()) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors gracefully
    }
  },

  setPendingPrompt(prompt: { text: string; mode?: "image" | "video"; aspectRatio?: string; style?: string }): void {
    if (!isBrowser()) return;
    window.sessionStorage.setItem(STORAGE_KEYS.pendingPrompt, JSON.stringify(prompt));
  },

  consumePendingPrompt(): { text: string; mode?: "image" | "video"; aspectRatio?: string; style?: string } | null {
    if (!isBrowser()) return null;
    const raw = window.sessionStorage.getItem(STORAGE_KEYS.pendingPrompt);
    if (!raw) return null;
    window.sessionStorage.removeItem(STORAGE_KEYS.pendingPrompt);
    return safeParse(raw, null);
  },
};
