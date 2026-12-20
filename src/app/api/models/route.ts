import { NextResponse } from "next/server";
import { isFalConfigured } from "@/lib/fal/client";
import { classifyFalError } from "@/lib/fal/errors";
import { listAvailableAgentModels } from "@/lib/fal/models";

export async function GET() {
  try {
    const result = await listAvailableAgentModels();
    return NextResponse.json(result);
  } catch (error) {
    const friendly = classifyFalError(error, "Could not load available agent models.");
    return NextResponse.json(
      {
        error: friendly.message,
        code: friendly.code,
        models: [],
        configured: isFalConfigured(),
      },
      { status: friendly.status }
    );
  }
}
