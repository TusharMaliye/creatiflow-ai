import { NextRequest, NextResponse } from "next/server";
import { classifyFalError } from "@/lib/fal/errors";
import { runImageGeneration } from "@/lib/fal/generation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { generateImageRequestSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const maxDuration = 180;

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
    const parsed = generateImageRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { code: "VALIDATION_ERROR", error: parsed.error.issues[0]?.message ?? "Invalid image generation request." },
        { status: 400 }
      );
    }

    const snapshot = await runImageGeneration(parsed.data);
    return NextResponse.json({ snapshot }, { status: parsed.data.async ? 202 : 200 });
  } catch (error) {
    const friendly = classifyFalError(error, "Image generation failed. Please check your connection and try again.");
    return NextResponse.json({ code: friendly.code, error: friendly.message }, { status: friendly.status });
  }
}
