export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface ProfileRow {
  id: string;
  email: string | null;
  display_name: string;
  role: string;
  avatar_url: string | null;
  default_mode: "image" | "video";
  default_aspect_ratio: string;
  default_style: string;
  ask_before_generating: boolean;
  review_before_generating: boolean;
  selected_agent_model: string | null;
  theme: "dark" | "light";
  created_at: string;
  updated_at: string;
}

export interface ConversationRow {
  id: string;
  user_id: string;
  title: string;
  mode: "image" | "video";
  fal_conversation_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface MessageRow {
  id: string;
  conversation_id: string;
  user_id: string;
  role: "user" | "assistant";
  content: string;
  mode: "image" | "video" | null;
  aspect_ratio: string | null;
  style: string | null;
  attachments: Json;
  fal_response_id: string | null;
  status: string | null;
  phase: string | null;
  activities: Json;
  pending_inputs: Json;
  usage: Json | null;
  error: string | null;
  error_code: string | null;
  created_at: string;
}

export interface GenerationRow {
  id: string;
  user_id: string;
  conversation_id: string;
  message_id: string | null;
  generation_type: "image" | "video";
  prompt: string;
  model_name: string;
  output_url: string;
  mime_type: string | null;
  aspect_ratio: string | null;
  style: string | null;
  duration_seconds: number | null;
  artifact_id: string | null;
  status: "queued" | "in_progress" | "completed" | "failed" | "cancelled";
  error: string | null;
  created_at: string;
}
