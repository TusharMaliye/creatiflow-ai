import { createFalClient, type AgentClient, type FalClient } from "@fal-ai/client";

export const FAL_AGENT_SDK_VERSION = "@fal-ai/client@1.11.0-alpha.4";

export function isFalConfigured(): boolean {
  const key = process.env.FAL_KEY;
  return typeof key === "string" && key.trim().length > 0;
}

export class MissingFalKeyError extends Error {
  readonly code = "MISSING_API_KEY";
  readonly status = 503;

  constructor() {
    super(
      "FAL_KEY is not configured on the server. Add your fal.ai API key (with the AGENT permission preset) to .env.local and restart the server."
    );
    this.name = "MissingFalKeyError";
  }
}

let cachedClient: FalClient | null = null;
let cachedKey: string | null = null;

/**
 * Returns a server-only FalClient configured with FAL_KEY.
 * Re-creates the client automatically if FAL_KEY changes between reloads.
 */
export function getFalClient(): FalClient {
  const key = process.env.FAL_KEY?.trim();
  if (!key) {
    throw new MissingFalKeyError();
  }
  if (!cachedClient || cachedKey !== key) {
    cachedClient = createFalClient({ credentials: key });
    cachedKey = key;
  }
  return cachedClient;
}

/**
 * Returns the official fal Agent SDK (Alpha) client instance.
 */
export function getFalAgent(): AgentClient {
  return getFalClient().agent;
}
