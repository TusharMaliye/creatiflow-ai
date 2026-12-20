import { NextResponse } from "next/server";
import {
  FAL_AGENT_SDK_VERSION,
  getFalAgent,
  isFalConfigured,
} from "@/lib/fal/client";
import { classifyFalError } from "@/lib/fal/errors";

export const runtime = "nodejs";

export async function GET() {
  if (!isFalConfigured()) {
    return NextResponse.json(
      {
        configured: false,
        agentAccess: "unconfigured",
        sdkPackage: FAL_AGENT_SDK_VERSION,
        code: "MISSING_API_KEY",
      },
      { status: 503 }
    );
  }

  try {
    const models = await getFalAgent().models.listAgentModels();
    return NextResponse.json({
      configured: true,
      agentAccess: "authorized",
      sdkPackage: FAL_AGENT_SDK_VERSION,
      modelCount: models.length,
    });
  } catch (error) {
    const friendly = classifyFalError(
      error,
      "Could not verify fal Agent access."
    );
    return NextResponse.json(
      {
        configured: true,
        agentAccess:
          friendly.status === 401 || friendly.status === 403
            ? "denied"
            : "unverified",
        sdkPackage: FAL_AGENT_SDK_VERSION,
        code: friendly.code,
        error: friendly.message,
      },
      { status: friendly.status }
    );
  }
}
