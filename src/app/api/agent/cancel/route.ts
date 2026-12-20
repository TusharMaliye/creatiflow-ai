import { NextRequest, NextResponse } from "next/server";
import { classifyFalError } from "@/lib/fal/errors";
import { cancelAgentResponse } from "@/lib/fal/generation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cancelRequestSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
      if (!user) {
        return NextResponse.json({ code: "UNAUTHORIZED", error: "Please sign in." }, { status: 401 });
      }
    }

    const body = await req.json().catch(() => null);
    const parsed = cancelRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { code: "VALIDATION_ERROR", error: "Missing responseId." },
        { status: 400 }
      );
    }

    const snapshot = await cancelAgentResponse(parsed.data.responseId);
    return NextResponse.json({ snapshot });
  } catch (error) {
    const friendly = classifyFalError(error, "Could not cancel the running generation.");
    return NextResponse.json({ code: friendly.code, error: friendly.message }, { status: friendly.status });
  }
}
