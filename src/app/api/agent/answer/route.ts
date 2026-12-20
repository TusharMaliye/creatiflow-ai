import { NextRequest, NextResponse } from "next/server";
import { formatSseEvent, normalizeAgentResponse, SSE_HEADERS } from "@/lib/fal/agent";
import { getFalAgent, isFalConfigured } from "@/lib/fal/client";
import { classifyFalError } from "@/lib/fal/errors";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { answerRequestSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  try {
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
      if (!user) {
        return NextResponse.json(
          { code: "UNAUTHORIZED", error: "Please sign in to continue." },
          { status: 401 }
        );
      }
    }

    if (!isFalConfigured()) {
      return NextResponse.json(
        {
          code: "MISSING_API_KEY",
          error: "FAL_KEY is not configured on the server.",
        },
        { status: 503 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = answerRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { code: "VALIDATION_ERROR", error: parsed.error.issues[0]?.message ?? "Invalid answer payload." },
        { status: 400 }
      );
    }

    const { responseId, inputRequestId, answer } = parsed.data;
    const agent = getFalAgent();
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        const send = (payload: Parameters<typeof formatSseEvent>[0]) => {
          try {
            controller.enqueue(encoder.encode(formatSseEvent(payload)));
          } catch {
            // Ignore closed stream
          }
        };

        try {
          const answered = await agent.responses.answer(responseId, {
            input_request_id: inputRequestId,
            answer,
          });
          let lastSnapshot = normalizeAgentResponse(answered);
          send({ type: "accepted", snapshot: lastSnapshot });

          if (lastSnapshot.phase !== "finished") {
            for await (const view of agent.responses.stream(responseId, {
              signal: req.signal,
              timeoutMs: 280_000,
            })) {
              lastSnapshot = normalizeAgentResponse(view);
              send({ type: "snapshot", snapshot: lastSnapshot });
            }
          }

          send({ type: "done", snapshot: lastSnapshot });
        } catch (error) {
          if (!req.signal.aborted) {
            const friendly = classifyFalError(
              error,
              "Failed to submit your answer to the creative agent."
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
            // Ignore
          }
        }
      },
    });

    return new Response(stream, { headers: SSE_HEADERS });
  } catch (error) {
    const friendly = classifyFalError(error);
    return NextResponse.json({ code: friendly.code, error: friendly.message }, { status: friendly.status });
  }
}
