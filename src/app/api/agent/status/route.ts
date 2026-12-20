import { NextRequest, NextResponse } from "next/server";
import { classifyFalError } from "@/lib/fal/errors";
import { retrieveAgentResponse } from "@/lib/fal/generation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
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

    const responseId = req.nextUrl.searchParams.get("responseId")?.trim();
    if (!responseId) {
      return NextResponse.json(
        { code: "VALIDATION_ERROR", error: "Missing responseId query parameter." },
        { status: 400 }
      );
    }

    const snapshot = await retrieveAgentResponse(responseId);
    return NextResponse.json({ snapshot });
  } catch (error) {
    const friendly = classifyFalError(error, "Could not retrieve generation status.");
    return NextResponse.json({ code: friendly.code, error: friendly.message }, { status: friendly.status });
  }
}
