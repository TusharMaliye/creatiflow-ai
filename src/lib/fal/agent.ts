import type {
  AgentArtifact,
  AgentInputContent,
  AgentRequest,
  AgentResponseView,
} from "@fal-ai/client";
import type {
  AspectRatio,
  Attachment,
  CreativeStyle,
  GenerationMode,
  NormalizedAgentSnapshot,
  PendingInput,
  StreamEvent,
} from "@/types";
import { STYLE_OPTIONS, toSdkAspectRatio } from "./models";

export interface BuildAgentRequestParams {
  prompt: string;
  mode: GenerationMode;
  aspectRatio?: AspectRatio;
  style?: CreativeStyle;
  durationSeconds?: number;
  attachments?: Attachment[];
  falConversationId?: string;
  askOnAmbiguity?: boolean;
  reviewBeforeGenerating?: boolean;
  agentModel?: string;
}

function buildCreativeInstruction(params: BuildAgentRequestParams): string {
  const directives: string[] = [];

  directives.push(
    params.mode === "video"
      ? "Target modality: video generation (use image-to-video if a reference image is provided and fits the request)."
      : "Target modality: image generation (or image editing if the user asks to modify a previous/reference image)."
  );

  if (params.aspectRatio) {
    directives.push(`Preferred aspect ratio: ${params.aspectRatio}.`);
  }

  if (params.style && params.style !== "auto") {
    const match = STYLE_OPTIONS.find((s) => s.value === params.style);
    directives.push(
      `Visual style: ${match ? `${match.label} (${match.descriptor})` : params.style}.`
    );
  }

  if (params.mode === "video" && params.durationSeconds) {
    directives.push(`Target duration: approximately ${params.durationSeconds} seconds (respect selected model limits).`);
  }

  const urlAttachments = (params.attachments ?? []).filter((a) => a.kind === "url");
  if (urlAttachments.length > 0) {
    directives.push(
      `Reference URLs supplied by user:\n${urlAttachments.map((a) => `- ${a.url}`).join("\n")}`
    );
  }

  // Keep user prompt front-and-center, appending concise studio preferences
  return `${params.prompt.trim()}\n\n[CreatiFlow Studio Preferences]\n${directives.join("\n")}`;
}

/**
 * Builds a typed fal Agent SDK AgentRequest payload using verified SDK fields.
 */
export function buildAgentRequest(params: BuildAgentRequestParams): AgentRequest {
  const textContent = buildCreativeInstruction(params);
  const content: AgentInputContent[] = [{ type: "input_text", text: textContent }];

  for (const attachment of params.attachments ?? []) {
    if (attachment.kind === "image" && /^https?:\/\//.test(attachment.url)) {
      content.push({
        type: "input_image",
        image_url: attachment.url,
      });
    } else if (attachment.kind === "video" && /^https?:\/\//.test(attachment.url)) {
      content.push({
        type: "input_file",
        file_url: attachment.url,
        mime_type: attachment.mimeType ?? "video/mp4",
      });
    }
  }

  const sdkAspect = toSdkAspectRatio(params.aspectRatio);
  const preferences: NonNullable<
    NonNullable<NonNullable<AgentRequest["fal"]>["generation_settings_overrides"]>["preferences"]
  > = {};

  if (sdkAspect) {
    preferences.aspect_ratio = sdkAspect;
  }
  if (params.mode === "video" && params.durationSeconds) {
    preferences.duration = params.durationSeconds;
  }

  const falOptions: NonNullable<AgentRequest["fal"]> = {};
  if (params.askOnAmbiguity) {
    falOptions.on_ambiguity = "ask";
  }

  if (Object.keys(preferences).length > 0 || typeof params.reviewBeforeGenerating === "boolean") {
    falOptions.generation_settings_overrides = {
      ...(Object.keys(preferences).length > 0 ? { preferences } : {}),
      ...(typeof params.reviewBeforeGenerating === "boolean"
        ? { reviewBeforeGenerating: params.reviewBeforeGenerating }
        : {}),
    };
  }

  const request: AgentRequest = {
    input: content.length === 1 ? textContent : [{ role: "user", content }],
    ...(params.agentModel ? { model: params.agentModel } : {}),
    ...(Object.keys(falOptions).length > 0 ? { fal: falOptions } : {}),
    ...(params.falConversationId ? { conversation: params.falConversationId } : {}),
  };

  return request;
}

function extractStringMeta(artifact: AgentArtifact, keys: string[]): string | undefined {
  const meta = artifact.metadata;
  if (!meta) return undefined;
  for (const key of keys) {
    const val = meta[key];
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
  }
  return undefined;
}

function extractArtifactMedia(
  view: AgentResponseView
): NormalizedAgentSnapshot["artifacts"] {
  const finalIds = new Set(view.fal.final_artifact_ids ?? []);
  const results: NormalizedAgentSnapshot["artifacts"] = [];

  for (const artifact of view.artifacts ?? []) {
    if (artifact.kind !== "media" && artifact.kind !== "file") continue;
    const isVideo =
      artifact.media_type === "video" ||
      Boolean(artifact.files?.some((f) => f.mime_type?.startsWith("video/")));
    const isImage =
      artifact.media_type === "image" ||
      Boolean(artifact.files?.some((f) => f.mime_type?.startsWith("image/")));

    if (!isVideo && !isImage) continue;

    const primaryFile =
      artifact.files?.find((f) => f.role === "primary" || f.role === "output" || f.role === "original") ??
      artifact.files?.[0];

    if (!primaryFile?.url) continue;

    results.push({
      id: artifact.id,
      type: isVideo ? "video" : "image",
      url: primaryFile.url,
      mimeType: primaryFile.mime_type,
      model: extractStringMeta(artifact, ["model", "endpoint_id", "endpointId", "model_id", "modelId"]),
      prompt: extractStringMeta(artifact, ["prompt", "description", "caption"]),
      isFinal: finalIds.has(artifact.id),
    });
  }

  return results;
}

function normalizePendingInputs(view: AgentResponseView): PendingInput[] {
  return (view.pending_inputs ?? []).map((req): PendingInput => {
    if (req.kind === "clarification") {
      return {
        id: req.id,
        kind: "clarification",
        status: req.status,
        prompt: req.prompt,
        questions: (req.questions ?? []).map((q) => ({
          id: q.id,
          text: q.text,
          multiple: q.multiple,
          allowText: q.allow_text,
          options: (q.options ?? []).map((o) => ({
            id: o.id,
            label: o.label,
            description: o.description,
          })),
        })),
      };
    }
    return {
      id: req.id,
      kind: "approval",
      status: req.status,
      prompt: req.prompt,
      acceptedAnswers: req.accepted_answers ?? ["approve", "reject"],
    };
  });
}

/**
 * Converts a raw fal Agent SDK AgentResponseView into CreatiFlow's stable UI contract.
 */
export function normalizeAgentResponse(view: AgentResponseView): NormalizedAgentSnapshot {
  const activities = (view.fal.activities ?? []).map((act) => ({
    id: act.id,
    kind: act.kind,
    label: act.label,
    status: act.status,
    durationMs: act.duration_ms,
    ...(act.kind === "reasoning" ? { content: act.content } : { toolName: act.name ?? act.node }),
  }));

  const usage =
    view.usage || view.fal.model_usage
      ? {
          inputTokens: view.usage?.input_tokens ?? view.fal.model_usage?.input_tokens,
          outputTokens: view.usage?.output_tokens ?? view.fal.model_usage?.output_tokens,
          costUsd: view.usage?.cost?.settled ?? view.usage?.cost?.estimated ?? null,
        }
      : null;

  return {
    responseId: view.id,
    conversationId: view.fal.conversation_id,
    status: view.status,
    phase: view.fal.phase,
    sequenceNumber: view.fal.sequence_number,
    outputText: view.output_text ?? "",
    activities,
    pendingInputs: normalizePendingInputs(view),
    artifacts: extractArtifactMedia(view),
    error: view.error ? { code: view.error.code, message: view.error.message } : null,
    usage,
  };
}

/**
 * Encodes a StreamEvent as a Server-Sent Events (SSE) chunk.
 */
export function formatSseEvent(event: StreamEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

/**
 * Shared Response headers for SSE endpoints.
 */
export const SSE_HEADERS: HeadersInit = {
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
  Connection: "keep-alive",
  "X-Accel-Buffering": "no",
};
