import { NextRequest, NextResponse } from "next/server";
import {
  buildAgentRequest,
  formatSseEvent,
  normalizeAgentResponse,
  SSE_HEADERS,
} from "@/lib/fal/agent";
import { getFalAgent, isFalConfigured } from "@/lib/fal/client";
import { classifyFalError } from "@/lib/fal/errors";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { chatRequestSchema } from "@/lib/validation";
import type { Attachment } from "@/types";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  try {
    // Enforce authenticated Supabase user when Supabase is configured
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
      if (!user) {
        return NextResponse.json(
          { code: "UNAUTHORIZED", error: "Please sign in to run the creative agent." },
          { status: 401 }
        );
      }
    }

    if (!isFalConfigured()) {
      return NextResponse.json(
        {
          code: "MISSING_API_KEY",
          error:
            "FAL_KEY is not configured on the server. Add your fal.ai API key (with the AGENT permission preset) to .env.local and restart the server.",
        },
        { status: 503 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { code: "INVALID_JSON", error: "Invalid request payload." },
        { status: 400 }
      );
    }

    const parsed = chatRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message ?? "Invalid chat request.";
      return NextResponse.json({ code: "VALIDATION_ERROR", error: firstIssue }, { status: 400 });
    }

    const {
      prompt,
      mode,
      aspectRatio,
      style,
      durationSeconds,
      falConversationId,
      attachments,
      askOnAmbiguity,
      reviewBeforeGenerating,
      agentModel,
    } = parsed.data;

    const mappedAttachments: Attachment[] = (attachments ?? []).map((a) => ({
      ...a,
      status: "ready",
    }));

    const agentRequest = buildAgentRequest({
      prompt,
      mode,
      aspectRatio,
      style,
      durationSeconds,
      attachments: mappedAttachments,
      falConversationId,
      askOnAmbiguity,
      reviewBeforeGenerating,
      agentModel,
    });

    const agent = getFalAgent();
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        const send = (payload: Parameters<typeof formatSseEvent>[0]) => {
          try {
            controller.enqueue(encoder.encode(formatSseEvent(payload)));
          } catch {
            // Stream may already be closed if client disconnected
          }
        };

        let lastSnapshot = null;

        try {
          const iterator = agent.stream(agentRequest, {
            signal: req.signal,
            timeoutMs: 280_000,
            onAccepted: (acceptedView) => {
              const snap = normalizeAgentResponse(acceptedView);
              lastSnapshot = snap;
              send({ type: "accepted", snapshot: snap });
            },
          });

          for await (const view of iterator) {
            const snap = normalizeAgentResponse(view);
            lastSnapshot = snap;
            send({ type: "snapshot", snapshot: snap });
          }

          if (lastSnapshot) {
            send({ type: "done", snapshot: lastSnapshot });
          }
        } catch (error) {
          if (!req.signal.aborted) {
            const friendly = classifyFalError(
              error,
              "Creative agent execution failed. Please try again."
            );
            send({
              type: "error",
              code: friendly.code,
              message: friendly.message,
              status: friendly.status,
            });
          }
        } finally {
          try {
            controller.close();
          } catch {
            // Ignore double-close
          }
        }
      },
    });

    return new Response(stream, { headers: SSE_HEADERS });
  } catch (error) {
    const friendly = classifyFalError(error, "Could not start the creative agent.");
    return NextResponse.json({ code: friendly.code, error: friendly.message }, { status: friendly.status });
  }
}
