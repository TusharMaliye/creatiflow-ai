export type GenerationMode = "image" | "video";

export type AspectRatio = "1:1" | "16:9" | "9:16" | "4:5" | "4:3" | "3:4" | "3:2" | "2:3" | "21:9";

export type CreativeStyle =
  | "auto"
  | "cinematic"
  | "minimalist"
  | "commercial"
  | "futuristic"
  | "realistic"
  | "editorial"
  | "3d-render";

export type ThemeMode = "dark" | "light";

export type AttachmentKind = "image" | "video" | "url";

export interface Attachment {
  id: string;
  kind: AttachmentKind;
  name: string;
  url: string;
  /** Local object URL used for instant preview before/after upload */
  previewUrl?: string;
  sizeBytes?: number;
  mimeType?: string;
  status: "uploading" | "ready" | "error";
  error?: string;
}

export interface AgentActivityItem {
  id: string;
  kind: "tool" | "reasoning";
  label: string;
  status: "running" | "completed";
  content?: string;
  toolName?: string;
  durationMs?: number;
}

export interface PendingQuestionOption {
  id: string;
  label: string;
  description?: string;
}

export interface PendingQuestion {
  id: string;
  text: string;
  multiple: boolean;
  allowText: boolean;
  options: PendingQuestionOption[];
}

export type PendingInput =
  | {
      id: string;
      kind: "clarification";
      status: "pending" | "answered" | "rejected" | "expired" | "cancelled";
      prompt: string;
      questions: PendingQuestion[];
    }
  | {
      id: string;
      kind: "approval";
      status: "pending" | "answered" | "rejected" | "expired" | "cancelled";
      prompt: string;
      acceptedAnswers: Array<"approve" | "reject">;
    };

export interface GenerationItem {
  id: string;
  conversationId: string;
  messageId: string;
  type: "image" | "video";
  status: "queued" | "in_progress" | "completed" | "failed" | "cancelled";
  url: string;
  mimeType?: string;
  prompt: string;
  model: string;
  aspectRatio?: AspectRatio;
  style?: CreativeStyle;
  durationSeconds?: number;
  artifactId?: string;
  error?: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  mode?: GenerationMode;
  aspectRatio?: AspectRatio;
  style?: CreativeStyle;
  attachments?: Attachment[];
  /** Linked fal Agent response ID for resume/cancel/polling */
  falResponseId?: string;
  status?: "streaming" | "queued" | "in_progress" | "waiting_for_input" | "completed" | "failed" | "cancelled";
  phase?: "queued" | "running" | "waiting_for_input" | "cancelling" | "finished";
  activities?: AgentActivityItem[];
  pendingInputs?: PendingInput[];
  generations?: GenerationItem[];
  error?: string;
  errorCode?: string;
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
    costUsd?: number | null;
  };
}

export interface Conversation {
  id: string;
  title: string;
  falConversationId?: string;
  mode: GenerationMode;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  displayName: string;
  role: string;
  theme: ThemeMode;
  defaultMode: GenerationMode;
  defaultAspectRatio: AspectRatio;
  defaultStyle: CreativeStyle;
  askBeforeGenerating: boolean;
  reviewBeforeGenerating: boolean;
  selectedAgentModel: string | null;
}

export interface ApiHealthStatus {
  configured: boolean;
  sdkPackage: string;
  sdkMode: "alpha";
}

export interface AgentModelOption {
  id: string;
  label: string;
  tag?: "recommended" | "experimental";
}

export interface NormalizedAgentSnapshot {
  responseId: string;
  conversationId: string;
  status: "queued" | "in_progress" | "completed" | "incomplete" | "failed" | "cancelled";
  phase: "queued" | "running" | "waiting_for_input" | "cancelling" | "finished";
  sequenceNumber: number;
  outputText: string;
  activities: AgentActivityItem[];
  pendingInputs: PendingInput[];
  artifacts: Array<{
    id: string;
    type: "image" | "video";
    url: string;
    mimeType?: string;
    model?: string;
    prompt?: string;
    isFinal: boolean;
  }>;
  error: { code: string; message: string } | null;
  usage: {
    inputTokens?: number;
    outputTokens?: number;
    costUsd?: number | null;
  } | null;
}

export type StreamEvent =
  | { type: "accepted"; snapshot: NormalizedAgentSnapshot }
  | { type: "snapshot"; snapshot: NormalizedAgentSnapshot }
  | { type: "done"; snapshot: NormalizedAgentSnapshot }
  | { type: "error"; code: string; message: string; status?: number };
