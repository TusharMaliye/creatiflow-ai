import { createFalClient } from "@fal-ai/client";

const key = process.env.FAL_KEY;
console.log("key loaded:", !!key, "| length:", key?.length, "| has colon:", key?.includes(":"));

try {
  const agent = createFalClient({ credentials: key }).agent;
  const r = await agent.responses.create({ input: "Say hi" });
  console.log("OK:", r.id, r.status);
} catch (e) {
  console.log(e.name, "| status:", e.status ?? e.response?.status);
  console.log(e.message);
  console.log(JSON.stringify(e.body ?? e.response ?? {}).slice(0, 500));
}