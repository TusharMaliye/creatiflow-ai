"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { storage } from "@/lib/storage";
import { generateId } from "@/lib/utils";
import type {
  AspectRatio,
  Attachment,
  ChatMessage,
  CreativeStyle,
  GenerationItem,
  GenerationMode,
  NormalizedAgentSnapshot,
  StreamEvent,
} from "@/types";
import { useApp } from "./AppProvider";
import { ChatMessageView } from "./ChatMessage";
import { EmptyState } from "./EmptyState";
import { PromptInput } from "./PromptInput";

function snapshotToGenerations(
  snapshot: NormalizedAgentSnapshot,
  conversationId: string,
  messageId: string,
  fallbackPrompt: string,
  mode: GenerationMode,
  aspectRatio: AspectRatio,
  style: CreativeStyle,
  durationSeconds?: number
): GenerationItem[] {
  const now = new Date().toISOString();
  return snapshot.artifacts.map((art) => ({
    id: art.id,
    conversationId,
    messageId,
    type: art.type,
    status: "completed",
    url: art.url,
    mimeType: art.mimeType,
    prompt: art.prompt || fallbackPrompt,
    model: art.model || "fal Agent",
    aspectRatio,
    style,
    durationSeconds: mode === "video" ? durationSeconds : undefined,
    artifactId: art.id,
    createdAt: now,
  }));
}

export function ChatInterface() {
  const router = useRouter();
  const {
    user,
    supabaseConfigured,
    settings,
    activeConversation,
    activeMode,
    setActiveMode,
    createConversation,
    updateConversationMeta,
    saveMessage,
    clearConversationMessages,
    upsertGeneration,
    showToast,
  } = useApp();

  const [prompt, setPrompt] = useState("");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(settings.defaultAspectRatio);
  const [style, setStyle] = useState<CreativeStyle>(settings.defaultStyle);
  const [durationSeconds, setDurationSeconds] = useState<number>(5);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isBusy, setIsBusy] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const activeResponseIdRef = useRef<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  // Sync defaults when settings finish loading
  useEffect(() => {
    setAspectRatio(settings.defaultAspectRatio);
    setStyle(settings.defaultStyle);
  }, [settings.defaultAspectRatio, settings.defaultStyle]);

  // Consume prompt passed from Explore page ("Try This Prompt")
  useEffect(() => {
    const pending = storage.consumePendingPrompt();
    if (pending) {
      setPrompt(pending.text);
      if (pending.mode) setActiveMode(pending.mode);
      if (pending.aspectRatio) setAspectRatio(pending.aspectRatio as AspectRatio);
      if (pending.style) setStyle(pending.style as CreativeStyle);
    }
  }, [setActiveMode]);

  // Auto-scroll to latest message
  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConversation?.messages]);

  const consumeSseStream = useCallback(
    async (
      response: Response,
      conversationId: string,
      assistantMsg: ChatMessage,
      originalPrompt: string,
      genMode: GenerationMode,
      genAspect: AspectRatio,
      genStyle: CreativeStyle,
      genDuration?: number
    ) => {
      if (!response.body) {
        throw new Error("Empty streaming response from server.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let latestMessage = assistantMsg;
      const persistedGenIds = new Map<string, string>();

      const applySnapshot = async (snapshot: NormalizedAgentSnapshot, persistNow: boolean) => {
        activeResponseIdRef.current = snapshot.responseId;

        if (snapshot.conversationId) {
          await updateConversationMeta(conversationId, {
            falConversationId: snapshot.conversationId,
          });
        }

        const generations = snapshotToGenerations(
          snapshot,
          conversationId,
          assistantMsg.id,
          originalPrompt,
          genMode,
          genAspect,
          genStyle,
          genDuration
        ).map((g) => {
          // Ensure stable RFC-4122 UUIDs per artifact for Supabase storage
          const existingUuid = persistedGenIds.get(g.artifactId ?? g.id);
          const stableId = existingUuid ?? generateId();
          persistedGenIds.set(g.artifactId ?? g.id, stableId);
          return { ...g, id: stableId };
        });

        const mappedStatus: ChatMessage["status"] =
          snapshot.phase === "waiting_for_input"
            ? "waiting_for_input"
            : snapshot.status === "completed"
              ? "completed"
              : snapshot.status === "failed"
                ? "failed"
                : snapshot.status === "cancelled"
                  ? "cancelled"
                  : snapshot.status === "queued"
                    ? "queued"
                    : "in_progress";

        latestMessage = {
          ...latestMessage,
          falResponseId: snapshot.responseId,
          content: snapshot.outputText || latestMessage.content,
          status: mappedStatus,
          phase: snapshot.phase,
          activities: snapshot.activities,
          pendingInputs: snapshot.pendingInputs,
          generations: generations.length > 0 ? generations : undefined,
          error: snapshot.error?.message,
          errorCode: snapshot.error?.code,
          usage: snapshot.usage ?? undefined,
        };

        await saveMessage(conversationId, latestMessage, persistNow);

        for (const gen of generations) {
          await upsertGeneration(gen, persistNow);
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";

        for (const frame of frames) {
          const line = frame
            .split("\n")
            .find((l) => l.startsWith("data:"));
          if (!line) continue;

          const jsonStr = line.replace(/^data:\s*/, "").trim();
          if (!jsonStr) continue;

          const event = JSON.parse(jsonStr) as StreamEvent;

          if (event.type === "accepted") {
            await applySnapshot(event.snapshot, false);
          } else if (event.type === "snapshot") {
            await applySnapshot(event.snapshot, false);
          } else if (event.type === "done") {
            await applySnapshot(event.snapshot, true);
          } else if (event.type === "error") {
            latestMessage = {
              ...latestMessage,
              status: "failed",
              phase: "finished",
              error: event.message,
              errorCode: event.code,
            };
            await saveMessage(conversationId, latestMessage, true);
            showToast(event.message, "error");
          }
        }
      }
    },
    [saveMessage, updateConversationMeta, upsertGeneration, showToast]
  );

  const sendPrompt = useCallback(
    async (override?: {
      text: string;
      mode?: GenerationMode;
      aspectRatio?: AspectRatio;
      style?: CreativeStyle;
      durationSeconds?: number;
      useAttachments?: boolean;
    }) => {
      const text = (override?.text ?? prompt).trim();
      if (!text || isBusy) return;

      if (supabaseConfigured && !user) {
        showToast("Please sign in to run the AI creative agent and save your work.", "info");
        router.push("/login");
        return;
      }

      const targetMode = override?.mode ?? activeMode;
      const targetAspect = override?.aspectRatio ?? aspectRatio;
      const targetStyle = override?.style ?? style;
      const targetDuration = targetMode === "video" ? (override?.durationSeconds ?? durationSeconds) : undefined;
      const readyAttachments =
        override?.useAttachments === false
          ? []
          : attachments.filter((a) => a.status === "ready" && a.url);

      if (!override) {
        setPrompt("");
        setAttachments([]);
      }

      setIsBusy(true);
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        let conv = activeConversation;
        if (!conv) {
          conv = await createConversation(text, targetMode);
        }

        const userMsg: ChatMessage = {
          id: generateId(),
          role: "user",
          content: text,
          createdAt: new Date().toISOString(),
          mode: targetMode,
          aspectRatio: targetAspect,
          style: targetStyle,
          attachments: readyAttachments.length > 0 ? readyAttachments : undefined,
          status: "completed",
        };
        await saveMessage(conv.id, userMsg, true);

        const assistantMsg: ChatMessage = {
          id: generateId(),
          role: "assistant",
          content: "",
          createdAt: new Date().toISOString(),
          mode: targetMode,
          aspectRatio: targetAspect,
          style: targetStyle,
          status: "streaming",
          phase: "queued",
        };
        await saveMessage(conv.id, assistantMsg, false);

        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            prompt: text,
            mode: targetMode,
            aspectRatio: targetAspect,
            style: targetStyle,
            durationSeconds: targetDuration,
            falConversationId: conv.falConversationId,
            attachments: readyAttachments.map((a) => ({
              id: a.id,
              kind: a.kind,
              name: a.name,
              url: a.url,
              mimeType: a.mimeType,
              sizeBytes: a.sizeBytes,
            })),
            askOnAmbiguity: settings.askBeforeGenerating,
            reviewBeforeGenerating: settings.reviewBeforeGenerating,
            agentModel: settings.selectedAgentModel ?? undefined,
          }),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          const friendlyMsg =
            errData.error ||
            "Generation request failed. Please check your configuration and try again.";
          await saveMessage(
            conv.id,
            {
              ...assistantMsg,
              status: "failed",
              phase: "finished",
              error: friendlyMsg,
              errorCode: errData.code,
            },
            true
          );
          showToast(friendlyMsg, "error");
          return;
        }

        await consumeSseStream(
          res,
          conv.id,
          assistantMsg,
          text,
          targetMode,
          targetAspect,
          targetStyle,
          targetDuration
        );
      } catch (err) {
        if ((err as Error)?.name === "AbortError") {
          showToast("Generation stopped.", "info");
        } else {
          const msg =
            err instanceof Error
              ? err.message
              : "Network error while contacting the creative agent.";
          showToast(msg, "error");
        }
      } finally {
        setIsBusy(false);
        abortRef.current = null;
        activeResponseIdRef.current = null;
      }
    },
    [
      prompt,
      isBusy,
      supabaseConfigured,
      user,
      activeMode,
      aspectRatio,
      style,
      durationSeconds,
      attachments,
      activeConversation,
      createConversation,
      saveMessage,
      settings,
      consumeSseStream,
      showToast,
      router,
    ]
  );

  const handleAnswerPending = useCallback(
    async (
      responseId: string,
      inputRequestId: string,
      answer:
        | {
            kind: "answers";
            answers: Array<{ question_id: string; selected_option_ids: string[]; text?: string }>;
          }
        | { kind: "approval"; decision: "approve" | "reject" }
    ) => {
      if (!activeConversation || isBusy) return;
      const targetMsg = activeConversation.messages.find(
        (m) => m.falResponseId === responseId
      );
      if (!targetMsg) return;

      setIsBusy(true);
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch("/api/agent/answer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({ responseId, inputRequestId, answer }),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          showToast(data.error || "Failed to submit answer.", "error");
          return;
        }

        await consumeSseStream(
          res,
          activeConversation.id,
          targetMsg,
          activeConversation.title,
          targetMsg.mode ?? activeMode,
          targetMsg.aspectRatio ?? aspectRatio,
          targetMsg.style ?? style,
          durationSeconds
        );
      } catch (err) {
        if ((err as Error)?.name !== "AbortError") {
          showToast("Could not resume the creative agent.", "error");
        }
      } finally {
        setIsBusy(false);
        abortRef.current = null;
      }
    },
    [activeConversation, isBusy, consumeSseStream, activeMode, aspectRatio, style, durationSeconds, showToast]
  );

  const handleCancel = useCallback(async () => {
    abortRef.current?.abort();
    const respId = activeResponseIdRef.current;
    if (respId) {
      await fetch("/api/agent/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ responseId: respId }),
      }).catch(() => {});
    }
    setIsBusy(false);
  }, []);

  const handleRegenerateMessage = useCallback(
    (assistantMsg: ChatMessage) => {
      if (!activeConversation) return;
      const idx = activeConversation.messages.findIndex((m) => m.id === assistantMsg.id);
      const prevUser = [...activeConversation.messages.slice(0, idx)]
        .reverse()
        .find((m) => m.role === "user");
      if (prevUser) {
        void sendPrompt({
          text: prevUser.content,
          mode: prevUser.mode ?? activeMode,
          aspectRatio: prevUser.aspectRatio ?? aspectRatio,
          style: prevUser.style ?? style,
          useAttachments: false,
        });
      }
    },
    [activeConversation, sendPrompt, activeMode, aspectRatio, style]
  );

  const handleRegenerateItem = useCallback(
    (item: GenerationItem) => {
      void sendPrompt({
        text: item.prompt,
        mode: item.type,
        aspectRatio: item.aspectRatio ?? aspectRatio,
        style: item.style ?? style,
        durationSeconds: item.durationSeconds,
        useAttachments: false,
      });
    },
    [sendPrompt, aspectRatio, style]
  );

  const handleVariationItem = useCallback(
    (item: GenerationItem) => {
      void sendPrompt({
        text: `Create a fresh creative variation of the previous ${item.type} with slightly refined lighting and composition: ${item.prompt}`,
        mode: item.type,
        aspectRatio: item.aspectRatio ?? aspectRatio,
        style: item.style ?? style,
        durationSeconds: item.durationSeconds,
        useAttachments: false,
      });
    },
    [sendPrompt, aspectRatio, style]
  );

  const hasMessages = (activeConversation?.messages.length ?? 0) > 0;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Chat area */}
      {!hasMessages ? (
        <EmptyState
          onSelectExample={(ex) => {
            setActiveMode(ex.mode);
            setAspectRatio(ex.aspectRatio);
            setStyle(ex.style);
            setPrompt(ex.prompt);
          }}
        />
      ) : (
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
          <div className="mx-auto max-w-4xl space-y-6">
            {/* Subtle conversation toolbar */}
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <p className="text-xs text-text-muted">
                {activeConversation?.messages.length} message
                {activeConversation?.messages.length === 1 ? "" : "s"} in this session
              </p>
              <button
                type="button"
                disabled={isBusy}
                onClick={() =>
                  activeConversation && void clearConversationMessages(activeConversation.id)
                }
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs text-text-muted hover:text-rose-400 hover:bg-rose-500/10 transition-colors disabled:opacity-40"
              >
                <Trash2 className="h-3 w-3" />
                Clear chat
              </button>
            </div>

            {activeConversation?.messages.map((msg) => (
              <ChatMessageView
                key={msg.id}
                message={msg}
                isBusy={isBusy}
                onRegenerateMessage={handleRegenerateMessage}
                onRegenerateItem={handleRegenerateItem}
                onVariationItem={handleVariationItem}
                onAnswerPending={handleAnswerPending}
              />
            ))}
            <div ref={scrollEndRef} />
          </div>
        </div>
      )}

      {/* Composer */}
      <PromptInput
        value={prompt}
        onChange={setPrompt}
        mode={activeMode}
        onModeChange={setActiveMode}
        aspectRatio={aspectRatio}
        onAspectRatioChange={setAspectRatio}
        style={style}
        onStyleChange={setStyle}
        durationSeconds={durationSeconds}
        onDurationChange={setDurationSeconds}
        attachments={attachments}
        onAttachmentsChange={setAttachments}
        onSubmit={() => void sendPrompt()}
        onCancel={handleCancel}
        isBusy={isBusy}
      />
    </div>
  );
}
