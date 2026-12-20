import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AgentActivityItem,
  AppSettings,
  AspectRatio,
  Attachment,
  ChatMessage,
  Conversation,
  CreativeStyle,
  GenerationItem,
  GenerationMode,
  PendingInput,
} from "@/types";
import { SUPABASE_REFERENCES_BUCKET } from "./config";
import type { ConversationRow, GenerationRow, MessageRow, ProfileRow } from "./database.types";

function mapGenerationRow(row: GenerationRow): GenerationItem {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    messageId: row.message_id ?? "",
    type: row.generation_type,
    status: row.status,
    url: row.output_url,
    mimeType: row.mime_type ?? undefined,
    prompt: row.prompt,
    model: row.model_name,
    aspectRatio: (row.aspect_ratio as AspectRatio | null) ?? undefined,
    style: (row.style as CreativeStyle | null) ?? undefined,
    durationSeconds: row.duration_seconds ?? undefined,
    artifactId: row.artifact_id ?? undefined,
    error: row.error ?? undefined,
    createdAt: row.created_at,
  };
}

function mapMessageRow(row: MessageRow, generations: GenerationItem[]): ChatMessage {
  const attachedGenerations = generations.filter((g) => g.messageId === row.id);
  return {
    id: row.id,
    role: row.role,
    content: row.content,
    createdAt: row.created_at,
    mode: row.mode ?? undefined,
    aspectRatio: (row.aspect_ratio as AspectRatio | null) ?? undefined,
    style: (row.style as CreativeStyle | null) ?? undefined,
    attachments: Array.isArray(row.attachments) ? (row.attachments as unknown as Attachment[]) : [],
    falResponseId: row.fal_response_id ?? undefined,
    status: (row.status as ChatMessage["status"]) ?? "completed",
    phase: (row.phase as ChatMessage["phase"]) ?? undefined,
    activities: Array.isArray(row.activities)
      ? (row.activities as unknown as AgentActivityItem[])
      : [],
    pendingInputs: Array.isArray(row.pending_inputs)
      ? (row.pending_inputs as unknown as PendingInput[])
      : [],
    usage: (row.usage as unknown as ChatMessage["usage"]) ?? undefined,
    error: row.error ?? undefined,
    errorCode: row.error_code ?? undefined,
    generations: attachedGenerations.length > 0 ? attachedGenerations : undefined,
  };
}

export function mapProfileToSettings(profile: ProfileRow): AppSettings {
  return {
    displayName: profile.display_name,
    role: profile.role,
    theme: profile.theme,
    defaultMode: profile.default_mode,
    defaultAspectRatio: (profile.default_aspect_ratio as AspectRatio) || "16:9",
    defaultStyle: (profile.default_style as CreativeStyle) || "cinematic",
    askBeforeGenerating: profile.ask_before_generating,
    reviewBeforeGenerating: profile.review_before_generating,
    selectedAgentModel: profile.selected_agent_model,
  };
}

export async function fetchUserProfile(
  supabase: SupabaseClient,
  userId: string
): Promise<ProfileRow | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    console.error("Failed to fetch profile:", error.message);
    return null;
  }
  return (data as ProfileRow | null) ?? null;
}

export async function upsertUserProfile(
  supabase: SupabaseClient,
  userId: string,
  email: string | undefined,
  settings: AppSettings
): Promise<void> {
  const { error } = await supabase.from("profiles").upsert({
    id: userId,
    email: email ?? null,
    display_name: settings.displayName,
    role: settings.role,
    theme: settings.theme,
    default_mode: settings.defaultMode,
    default_aspect_ratio: settings.defaultAspectRatio,
    default_style: settings.defaultStyle,
    ask_before_generating: settings.askBeforeGenerating,
    review_before_generating: settings.reviewBeforeGenerating,
    selected_agent_model: settings.selectedAgentModel,
  });
  if (error) throw new Error(error.message);
}

export async function fetchUserWorkspaceData(
  supabase: SupabaseClient,
  userId: string
): Promise<{ conversations: Conversation[]; creations: GenerationItem[] }> {
  const [convRes, msgRes, genRes] = await Promise.all([
    supabase
      .from("conversations")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("messages")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: true }),
    supabase
      .from("generations")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
  ]);

  if (convRes.error) throw new Error(convRes.error.message);
  if (msgRes.error) throw new Error(msgRes.error.message);
  if (genRes.error) throw new Error(genRes.error.message);

  const convRows = (convRes.data ?? []) as ConversationRow[];
  const msgRows = (msgRes.data ?? []) as MessageRow[];
  const genRows = (genRes.data ?? []) as GenerationRow[];

  const generations = genRows.map(mapGenerationRow);

  const conversations: Conversation[] = convRows.map((c) => {
    const convGens = generations.filter((g) => g.conversationId === c.id);
    const messages = msgRows
      .filter((m) => m.conversation_id === c.id)
      .map((m) => mapMessageRow(m, convGens));

    return {
      id: c.id,
      title: c.title,
      falConversationId: c.fal_conversation_id ?? undefined,
      mode: c.mode,
      messages,
      createdAt: c.created_at,
      updatedAt: c.updated_at,
    };
  });

  return { conversations, creations: generations };
}

export async function createConversationRecord(
  supabase: SupabaseClient,
  userId: string,
  conv: { id: string; title: string; mode: GenerationMode; falConversationId?: string }
): Promise<void> {
  const { error } = await supabase.from("conversations").insert({
    id: conv.id,
    user_id: userId,
    title: conv.title,
    mode: conv.mode,
    fal_conversation_id: conv.falConversationId ?? null,
  });
  if (error) throw new Error(error.message);
}

export async function updateConversationRecord(
  supabase: SupabaseClient,
  userId: string,
  conversationId: string,
  patch: { title?: string; mode?: GenerationMode; falConversationId?: string }
): Promise<void> {
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.title !== undefined) update.title = patch.title;
  if (patch.mode !== undefined) update.mode = patch.mode;
  if (patch.falConversationId !== undefined) update.fal_conversation_id = patch.falConversationId;

  const { error } = await supabase
    .from("conversations")
    .update(update)
    .eq("id", conversationId)
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
}

export async function deleteConversationRecord(
  supabase: SupabaseClient,
  userId: string,
  conversationId: string
): Promise<void> {
  const { error } = await supabase
    .from("conversations")
    .delete()
    .eq("id", conversationId)
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
}

export async function upsertMessageRecord(
  supabase: SupabaseClient,
  userId: string,
  conversationId: string,
  message: ChatMessage
): Promise<void> {
  const { error } = await supabase.from("messages").upsert({
    id: message.id,
    conversation_id: conversationId,
    user_id: userId,
    role: message.role,
    content: message.content,
    mode: message.mode ?? null,
    aspect_ratio: message.aspectRatio ?? null,
    style: message.style ?? null,
    attachments: (message.attachments ?? []).map((a) => ({
      id: a.id,
      kind: a.kind,
      name: a.name,
      url: a.url,
      mimeType: a.mimeType,
      sizeBytes: a.sizeBytes,
      status: a.status,
    })),
    fal_response_id: message.falResponseId ?? null,
    status: message.status ?? "completed",
    phase: message.phase ?? null,
    activities: message.activities ?? [],
    pending_inputs: message.pendingInputs ?? [],
    usage: message.usage ?? null,
    error: message.error ?? null,
    error_code: message.errorCode ?? null,
    created_at: message.createdAt,
  });
  if (error) throw new Error(error.message);
}

export async function upsertGenerationRecord(
  supabase: SupabaseClient,
  userId: string,
  gen: GenerationItem
): Promise<void> {
  const { error } = await supabase.from("generations").upsert({
    id: gen.id,
    user_id: userId,
    conversation_id: gen.conversationId,
    message_id: gen.messageId || null,
    generation_type: gen.type,
    prompt: gen.prompt,
    model_name: gen.model,
    output_url: gen.url,
    mime_type: gen.mimeType ?? null,
    aspect_ratio: gen.aspectRatio ?? null,
    style: gen.style ?? null,
    duration_seconds: gen.durationSeconds ?? null,
    artifact_id: gen.artifactId ?? null,
    status: gen.status,
    error: gen.error ?? null,
    created_at: gen.createdAt,
  });
  if (error) throw new Error(error.message);
}

export async function deleteGenerationRecord(
  supabase: SupabaseClient,
  userId: string,
  generationId: string
): Promise<void> {
  const { error } = await supabase
    .from("generations")
    .delete()
    .eq("id", generationId)
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
}

export async function clearAllUserConversations(
  supabase: SupabaseClient,
  userId: string
): Promise<void> {
  const { error } = await supabase.from("conversations").delete().eq("user_id", userId);
  if (error) throw new Error(error.message);
}

export async function clearAllUserGenerations(
  supabase: SupabaseClient,
  userId: string
): Promise<void> {
  const { error } = await supabase.from("generations").delete().eq("user_id", userId);
  if (error) throw new Error(error.message);
}

export async function uploadReferenceToSupabase(
  supabase: SupabaseClient,
  userId: string,
  file: File
): Promise<{ url: string; path: string }> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;

  const arrayBuffer = await file.arrayBuffer();
  const { error } = await supabase.storage
    .from(SUPABASE_REFERENCES_BUCKET)
    .upload(path, arrayBuffer, {
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    throw new Error(error.message);
  }

  const { data } = supabase.storage.from(SUPABASE_REFERENCES_BUCKET).getPublicUrl(path);
  return { url: data.publicUrl, path };
}
