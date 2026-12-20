import { NextResponse } from "next/server";
import { FAL_AGENT_SDK_VERSION, isFalConfigured } from "@/lib/fal/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function GET() {
  return NextResponse.json({
    configured: isFalConfigured(),
    supabaseConfigured: isSupabaseConfigured(),
    sdkPackage: FAL_AGENT_SDK_VERSION,
    sdkMode: "alpha",
  });
}
