import { z } from "zod";

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export const ALLOWED_VIDEO_MIME_TYPES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
] as const;

export const ALLOWED_UPLOAD_MIME_TYPES = [
  ...ALLOWED_IMAGE_MIME_TYPES,
  ...ALLOWED_VIDEO_MIME_TYPES,
] as const;

export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB
export const MAX_PROMPT_LENGTH = 2500;
export const MAX_ATTACHMENTS = 5;

export function validateAttachmentFile(file: File): { valid: true; kind: "image" | "video" } | { valid: false; error: string } {
  if (!file || file.size === 0) {
    return { valid: false, error: "This file appears to be empty. Please choose a valid image or video file." };
  }

  const isImage = (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type);
  const isVideo = (ALLOWED_VIDEO_MIME_TYPES as readonly string[]).includes(file.type);

  if (!isImage && !isVideo) {
    return {
      valid: false,
      error: `Unsupported file format (${file.type || "unknown"}). Allowed: JPG, PNG, WebP, GIF, MP4, WebM, MOV.`,
    };
  }

  if (isImage && file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: `Image is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum size is 10 MB.`,
    };
  }

  if (isVideo && file.size > MAX_VIDEO_SIZE_BYTES) {
    return {
      valid: false,
      error: `Video is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum size is 50 MB.`,
    };
  }

  return { valid: true, kind: isImage ? "image" : "video" };
}

export function validateExternalUrl(raw: string): { valid: true; normalized: string } | { valid: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: "Please enter a URL." };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return { valid: false, error: "Only http:// and https:// URLs are supported." };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return { valid: false, error: "Please enter a valid URL starting with https:// or http://." };
  }
}

export const attachmentSchema = z.object({
  id: z.string(),
  kind: z.enum(["image", "video", "url"]),
  name: z.string().min(1).max(300),
  url: z.string().url(),
  mimeType: z.string().optional(),
  sizeBytes: z.number().nonnegative().optional(),
});

export const aspectRatioSchema = z.enum([
  "1:1",
  "16:9",
  "9:16",
  "4:5",
  "4:3",
  "3:4",
  "3:2",
  "2:3",
  "21:9",
]);

export const styleSchema = z.enum([
  "auto",
  "cinematic",
  "minimalist",
  "commercial",
  "futuristic",
  "realistic",
  "editorial",
  "3d-render",
]);

export const chatRequestSchema = z.object({
  prompt: z.string().trim().min(1, "Please enter a prompt.").max(MAX_PROMPT_LENGTH, `Prompt cannot exceed ${MAX_PROMPT_LENGTH} characters.`),
  mode: z.enum(["image", "video"]).default("image"),
  aspectRatio: aspectRatioSchema.optional(),
  style: styleSchema.optional(),
  durationSeconds: z.number().int().min(2).max(15).optional(),
  falConversationId: z.string().min(1).optional(),
  attachments: z.array(attachmentSchema).max(MAX_ATTACHMENTS).optional(),
  askOnAmbiguity: z.boolean().optional(),
  reviewBeforeGenerating: z.boolean().optional(),
  agentModel: z.string().min(1).optional(),
});

export const answerRequestSchema = z.object({
  responseId: z.string().min(1, "Missing responseId."),
  inputRequestId: z.string().min(1, "Missing inputRequestId."),
  answer: z.discriminatedUnion("kind", [
    z.object({
      kind: z.literal("answers"),
      answers: z.array(
        z.object({
          question_id: z.string().min(1),
          selected_option_ids: z.array(z.string()),
          text: z.string().optional(),
        })
      ).min(1),
    }),
    z.object({
      kind: z.literal("approval"),
      decision: z.enum(["approve", "reject"]),
    }),
  ]),
});

export const cancelRequestSchema = z.object({
  responseId: z.string().min(1, "Missing responseId."),
});

export const generateImageRequestSchema = z.object({
  prompt: z.string().trim().min(1, "Please enter an image prompt.").max(MAX_PROMPT_LENGTH),
  aspectRatio: aspectRatioSchema.optional(),
  style: styleSchema.optional(),
  referenceImageUrls: z.array(z.string().url()).max(MAX_ATTACHMENTS).optional(),
  falConversationId: z.string().min(1).optional(),
  agentModel: z.string().min(1).optional(),
  async: z.boolean().optional(),
});

export const generateVideoRequestSchema = z.object({
  prompt: z.string().trim().min(1, "Please enter a video prompt.").max(MAX_PROMPT_LENGTH),
  aspectRatio: aspectRatioSchema.optional(),
  style: styleSchema.optional(),
  durationSeconds: z.number().int().min(2).max(15).optional(),
  referenceImageUrls: z.array(z.string().url()).max(MAX_ATTACHMENTS).optional(),
  falConversationId: z.string().min(1).optional(),
  agentModel: z.string().min(1).optional(),
  async: z.boolean().optional(),
});
