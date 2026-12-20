import type { AgentGenerationPreferences } from "@fal-ai/client";
import type { AgentModelOption, AspectRatio, CreativeStyle } from "@/types";
import { getFalAgent, isFalConfigured } from "./client";

/**
 * Aspect ratios directly supported by fal Agent SDK's
 * AgentGenerationPreferences["aspect_ratio"] union type.
 */
export const SDK_SUPPORTED_ASPECT_RATIOS = [
  "1:1",
  "16:9",
  "9:16",
  "4:3",
  "3:4",
  "3:2",
  "2:3",
  "21:9",
] as const;

export function toSdkAspectRatio(
  ratio?: AspectRatio
): AgentGenerationPreferences["aspect_ratio"] | undefined {
  if (!ratio) return undefined;
  if ((SDK_SUPPORTED_ASPECT_RATIOS as readonly string[]).includes(ratio)) {
    return ratio as AgentGenerationPreferences["aspect_ratio"];
  }
  // Note: "4:5" is passed explicitly in prompt context when chosen; omit from strict enum field.
  return undefined;
}

export const ASPECT_RATIO_OPTIONS: Array<{ value: AspectRatio; label: string; hint: string }> = [
  { value: "1:1", label: "1:1", hint: "Square" },
  { value: "16:9", label: "16:9", hint: "Widescreen" },
  { value: "9:16", label: "9:16", hint: "Vertical / Reel" },
  { value: "4:5", label: "4:5", hint: "Instagram Portrait" },
  { value: "4:3", label: "4:3", hint: "Classic" },
  { value: "3:4", label: "3:4", hint: "Poster" },
  { value: "21:9", label: "21:9", hint: "Ultra-wide" },
];

export const STYLE_OPTIONS: Array<{ value: CreativeStyle; label: string; descriptor: string }> = [
  { value: "auto", label: "Auto", descriptor: "Let the agent decide" },
  { value: "cinematic", label: "Cinematic", descriptor: "Dramatic lighting, filmic depth" },
  { value: "minimalist", label: "Minimalist", descriptor: "Clean composition, subtle tones" },
  { value: "commercial", label: "Commercial", descriptor: "Polished ad-ready finish" },
  { value: "futuristic", label: "Futuristic", descriptor: "Sleek sci-fi & neon ambience" },
  { value: "realistic", label: "Realistic", descriptor: "Natural photographic detail" },
  { value: "editorial", label: "Editorial", descriptor: "Magazine-grade art direction" },
  { value: "3d-render", label: "3D Render", descriptor: "Sculpted stylized CGI look" },
];

export const DURATION_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 5, label: "5s" },
  { value: 8, label: "8s" },
  { value: 10, label: "10s" },
];

/**
 * Fetches live Agent model choices directly from the fal Agent SDK.
 */
export async function listAvailableAgentModels(): Promise<{
  models: AgentModelOption[];
  configured: boolean;
}> {
  if (!isFalConfigured()) {
    return { models: [], configured: false };
  }
  const agent = getFalAgent();
  const models = await agent.models.listAgentModels();
  return {
    configured: true,
    models: models.map((m) => ({
      id: m.id,
      label: m.label,
      tag: m.tag,
    })),
  };
}
