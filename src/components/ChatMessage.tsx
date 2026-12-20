"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { cn, copyToClipboard, formatMessageTime } from "@/lib/utils";
import type { ChatMessage, GenerationItem, PendingInput } from "@/types";
import { AttachmentChips } from "./AttachmentUpload";
import { GenerationResult } from "./GenerationResult";
import { TypingIndicator } from "./LoadingState";

function ClarificationCard({
  input,
  disabled,
  onSubmitAnswer,
}: {
  input: PendingInput;
  disabled: boolean;
  onSubmitAnswer: (
    inputRequestId: string,
    payload:
      | {
          kind: "answers";
          answers: Array<{ question_id: string; selected_option_ids: string[]; text?: string }>;
        }
      | { kind: "approval"; decision: "approve" | "reject" }
  ) => void;
}) {
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [freeText, setFreeText] = useState<Record<string, string>>({});

  if (input.status !== "pending") {
    return (
      <div className="rounded-xl border border-border-subtle bg-bg-elevated/50 px-3 py-2 text-xs text-text-muted">
        {input.kind === "approval" ? "Approval" : "Clarification"} {input.status}.
      </div>
    );
  }

  if (input.kind === "approval") {
    return (
      <div className="rounded-2xl border border-accent-purple/35 bg-gradient-accent-soft p-4 space-y-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-accent-violet" />
          <div>
            <p className="text-xs font-semibold text-text-primary">Confirmation Requested</p>
            <p className="text-xs text-text-secondary mt-0.5">{input.prompt}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onSubmitAnswer(input.id, { kind: "approval", decision: "approve" })}
            className="rounded-lg bg-gradient-accent px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
          >
            Approve & Continue
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onSubmitAnswer(input.id, { kind: "approval", decision: "reject" })}
            className="rounded-lg border border-border-strong bg-bg-surface px-3.5 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary disabled:opacity-50"
          >
            Reject
          </button>
        </div>
      </div>
    );
  }

  const toggleOption = (qId: string, optId: string, multiple: boolean) => {
    setSelections((prev) => {
      const current = prev[qId] ?? [];
      if (multiple) {
        return {
          ...prev,
          [qId]: current.includes(optId)
            ? current.filter((x) => x !== optId)
            : [...current, optId],
        };
      }
      return { ...prev, [qId]: [optId] };
    });
  };

  const handleSubmit = () => {
    const answers = input.questions.map((q) => ({
      question_id: q.id,
      selected_option_ids: selections[q.id] ?? [],
      ...(freeText[q.id]?.trim() ? { text: freeText[q.id].trim() } : {}),
    }));
    onSubmitAnswer(input.id, { kind: "answers", answers });
  };

  return (
    <div className="rounded-2xl border border-accent-purple/35 bg-bg-elevated/90 p-4 space-y-4">
      <div className="space-y-0.5">
        <p className="text-xs font-semibold text-accent-violet uppercase tracking-wider">
          Creative Agent Question
        </p>
        <p className="text-sm text-text-primary">{input.prompt}</p>
      </div>

      <div className="space-y-3">
        {input.questions.map((q) => {
          const picked = selections[q.id] ?? [];
          return (
            <div key={q.id} className="space-y-2">
              <p className="text-xs font-medium text-text-primary">{q.text}</p>
              {q.options.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {q.options.map((opt) => {
                    const active = picked.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => toggleOption(q.id, opt.id, q.multiple)}
                        className={cn(
                          "rounded-xl border px-3 py-1.5 text-xs font-medium transition-all",
                          active
                            ? "border-accent-purple bg-gradient-accent text-white shadow-glow-sm"
                            : "border-border-subtle bg-bg-surface text-text-secondary hover:border-accent-purple/40 hover:text-text-primary"
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}
              {q.allowText && (
                <input
                  type="text"
                  disabled={disabled}
                  value={freeText[q.id] ?? ""}
                  onChange={(e) => setFreeText((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder="Or type your own preference..."
                  className="w-full rounded-xl border border-border-subtle bg-bg-surface px-3 py-2 text-xs text-text-primary placeholder:text-text-muted focus:border-accent-purple focus:outline-none"
                />
              )}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        disabled={disabled}
        onClick={handleSubmit}
        className="rounded-xl bg-gradient-accent px-4 py-2 text-xs font-semibold text-white shadow-glow-sm hover:opacity-95 disabled:opacity-50"
      >
        Send Preferences
      </button>
    </div>
  );
}

export function ChatMessageView({
  message,
  onRegenerateMessage,
  onRegenerateItem,
  onVariationItem,
  onAnswerPending,
  isBusy,
}: {
  message: ChatMessage;
  onRegenerateMessage?: (message: ChatMessage) => void;
  onRegenerateItem?: (item: GenerationItem) => void;
  onVariationItem?: (item: GenerationItem) => void;
  onAnswerPending?: (
    responseId: string,
    inputRequestId: string,
    answer:
      | {
          kind: "answers";
          answers: Array<{ question_id: string; selected_option_ids: string[]; text?: string }>;
        }
      | { kind: "approval"; decision: "approve" | "reject" }
  ) => void;
  isBusy: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [showActivities, setShowActivities] = useState(false);

  const isUser = message.role === "user";

  const handleCopy = async () => {
    const ok = await copyToClipboard(message.content);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  if (isUser) {
    return (
      <div className="flex justify-end animate-slide-up">
        <div className="max-w-[85%] sm:max-w-[75%] space-y-2">
          {message.attachments && message.attachments.length > 0 && (
            <div className="flex justify-end">
              <AttachmentChips attachments={message.attachments} />
            </div>
          )}

          <div className="rounded-2xl rounded-tr-sm bg-gradient-accent px-4 py-3 text-sm text-white shadow-glow-sm">
            <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
          </div>

          <div className="flex items-center justify-end gap-2 px-1 text-[10px] text-text-muted">
            {message.mode && <span className="uppercase font-semibold">{message.mode}</span>}
            {message.aspectRatio && <span className="font-mono">{message.aspectRatio}</span>}
            <span>{formatMessageTime(message.createdAt)}</span>
            <button
              type="button"
              onClick={handleCopy}
              className="hover:text-text-primary transition-colors"
              aria-label="Copy prompt"
              title="Copy"
            >
              {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isActive =
    message.status === "streaming" ||
    message.status === "queued" ||
    message.status === "in_progress";

  return (
    <div className="flex items-start gap-3 animate-slide-up">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-accent shadow-glow-sm mt-0.5">
        <Sparkles className="h-4 w-4 text-white" />
      </div>

      <div className="min-w-0 flex-1 max-w-[92%] sm:max-w-[82%] space-y-3">
        {/* Live Agent Activities (collapsible) */}
        {message.activities && message.activities.length > 0 && (
          <div className="rounded-xl border border-border-subtle bg-bg-surface/70 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowActivities((v) => !v)}
              className="flex w-full items-center justify-between px-3 py-2 text-xs text-text-secondary hover:bg-bg-hover transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Wrench className="h-3 w-3 text-accent-violet" />
                <span className="font-medium">
                  Agent activity ({message.activities.length} step
                  {message.activities.length === 1 ? "" : "s"})
                </span>
              </span>
              {showActivities ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
            {showActivities && (
              <div className="border-t border-border-subtle px-3 py-2 space-y-1.5">
                {message.activities.map((act) => (
                  <div key={act.id} className="flex items-start gap-2 text-[11px]">
                    <span
                      className={cn(
                        "mt-1 h-1.5 w-1.5 rounded-full shrink-0",
                        act.status === "running"
                          ? "bg-accent-violet animate-pulse"
                          : "bg-emerald-400"
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-text-primary font-medium">{act.label}</p>
                      {act.content && (
                        <p className="text-text-muted line-clamp-3 mt-0.5">{act.content}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Text response */}
        {message.content ? (
          <div className="rounded-2xl rounded-tl-sm border border-border-subtle bg-bg-surface px-4 py-3 text-sm text-text-primary leading-relaxed">
            <p className="whitespace-pre-wrap">{message.content}</p>
          </div>
        ) : isActive ? (
          <TypingIndicator
            label={
              message.phase === "queued"
                ? "Queued in fal Agent..."
                : "Creative agent is thinking..."
            }
          />
        ) : null}

        {/* Interactive Clarification / Approval inputs */}
        {message.pendingInputs && message.pendingInputs.length > 0 && message.falResponseId && (
          <div className="space-y-2.5">
            {message.pendingInputs.map((req) => (
              <ClarificationCard
                key={req.id}
                input={req}
                disabled={isBusy}
                onSubmitAnswer={(reqId, answer) =>
                  onAnswerPending?.(message.falResponseId!, reqId, answer)
                }
              />
            ))}
          </div>
        )}

        {/* Generated Images / Videos */}
        {message.generations && message.generations.length > 0 && (
          <div className="grid grid-cols-1 gap-3 max-w-2xl">
            {message.generations.map((gen) => (
              <GenerationResult
                key={gen.id}
                item={gen}
                onRegenerate={onRegenerateItem}
                onVariation={onVariationItem}
              />
            ))}
          </div>
        )}

        {/* Error state */}
        {message.error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200 leading-relaxed">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
            <div className="flex-1 space-y-2">
              <p>{message.error}</p>
              {onRegenerateMessage && (
                <button
                  type="button"
                  onClick={() => onRegenerateMessage(message)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/15 px-2.5 py-1 font-medium hover:bg-rose-500/25 transition-colors"
                >
                  <RefreshCw className="h-3 w-3" />
                  Try again
                </button>
              )}
            </div>
          </div>
        )}

        {/* Footer metadata + actions */}
        <div className="flex flex-wrap items-center gap-3 px-1 text-[10px] text-text-muted">
          <span>{formatMessageTime(message.createdAt)}</span>
          {message.usage?.costUsd != null && (
            <span className="font-mono">Est. ${message.usage.costUsd.toFixed(4)}</span>
          )}
          {message.content && (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 hover:text-text-primary transition-colors"
              title="Copy response"
            >
              {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          )}
          {!isActive && onRegenerateMessage && (
            <button
              type="button"
              onClick={() => onRegenerateMessage(message)}
              className="inline-flex items-center gap-1 hover:text-text-primary transition-colors"
              title="Regenerate response"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Regenerate</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
