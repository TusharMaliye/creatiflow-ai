import type { AgentAnswer } from "@fal-ai/client";
import type { AspectRatio, CreativeStyle, NormalizedAgentSnapshot } from "@/types";
import { buildAgentRequest, normalizeAgentResponse } from "./agent";
import { getFalAgent } from "./client";

export interface DedicatedGenerationInput {
  prompt: string;
  aspectRatio?: AspectRatio;
  style?: CreativeStyle;
  durationSeconds?: number;
  referenceImageUrls?: string[];
  falConversationId?: string;
  agentModel?: string;
  async?: boolean;
}

/**
 * Executes image generation strictly through the official fal Agent SDK (Alpha).
 */
export async function runImageGeneration(
  input: DedicatedGenerationInput
): Promise<NormalizedAgentSnapshot> {
  const agent = getFalAgent();
  const request = buildAgentRequest({
    prompt: input.prompt,
    mode: "image",
    aspectRatio: input.aspectRatio,
    style: input.style,
    falConversationId: input.falConversationId,
    agentModel: input.agentModel,
    attachments: (input.referenceImageUrls ?? []).map((url, idx) => ({
      id: `ref_img_${idx}`,
      kind: "image" as const,
      name: `Reference image ${idx + 1}`,
      url,
      status: "ready" as const,
    })),
    askOnAmbiguity: false,
  });

  if (input.async) {
    const accepted = await agent.responses.create(request);
    return normalizeAgentResponse(accepted);
  }

  const completed = await agent.run(request, { timeoutMs: 120_000 });
  return normalizeAgentResponse(completed);
}

/**
 * Executes video generation strictly through the official fal Agent SDK (Alpha).
 * Defaults to asynchronous response creation (non-blocking) for long-running video tasks.
 */
export async function runVideoGeneration(
  input: DedicatedGenerationInput
): Promise<NormalizedAgentSnapshot> {
  const agent = getFalAgent();
  const request = buildAgentRequest({
    prompt: input.prompt,
    mode: "video",
    aspectRatio: input.aspectRatio,
    style: input.style,
    durationSeconds: input.durationSeconds,
    falConversationId: input.falConversationId,
    agentModel: input.agentModel,
    attachments: (input.referenceImageUrls ?? []).map((url, idx) => ({
      id: `ref_img_${idx}`,
      kind: "image" as const,
      name: `Reference image ${idx + 1}`,
      url,
      status: "ready" as const,
    })),
    askOnAmbiguity: false,
  });

  // For video generation, default to non-blocking async creation so HTTP requests never hang
  if (input.async !== false) {
    const accepted = await agent.responses.create(request);
    return normalizeAgentResponse(accepted);
  }

  const completed = await agent.run(request, { timeoutMs: 300_000 });
  return normalizeAgentResponse(completed);
}

export async function retrieveAgentResponse(responseId: string): Promise<NormalizedAgentSnapshot> {
  const agent = getFalAgent();
  const view = await agent.responses.retrieve(responseId);
  return normalizeAgentResponse(view);
}

export async function cancelAgentResponse(responseId: string): Promise<NormalizedAgentSnapshot> {
  const agent = getFalAgent();
  const view = await agent.responses.cancel(responseId);
  return normalizeAgentResponse(view);
}

export async function submitAgentAnswer(
  responseId: string,
  inputRequestId: string,
  answer: AgentAnswer
): Promise<NormalizedAgentSnapshot> {
  const agent = getFalAgent();
  const view = await agent.responses.answer(responseId, {
    input_request_id: inputRequestId,
    answer,
  });
  return normalizeAgentResponse(view);
}
