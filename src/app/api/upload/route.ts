import { NextRequest, NextResponse } from "next/server";
import { getFalClient, isFalConfigured } from "@/lib/fal/client";
import { classifyFalError } from "@/lib/fal/errors";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { uploadReferenceToSupabase } from "@/lib/supabase/repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { validateAttachmentFile } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return NextResponse.json(
        { code: "INVALID_REQUEST", error: "Expected multipart/form-data with a file field." },
        { status: 400 }
      );
    }
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { code: "MISSING_FILE", error: "Please select a file to upload." },
        { status: 400 }
      );
    }

    const validation = validateAttachmentFile(file);
    if (!validation.valid) {
      return NextResponse.json(
        { code: "INVALID_FILE", error: validation.error },
        { status: 400 }
      );
    }

    // Prefer Supabase Storage for reference images & videos when configured
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = supabase ? await supabase.auth.getUser() : { data: { user: null } };

      if (!supabase || !user) {
        return NextResponse.json(
          { code: "UNAUTHORIZED", error: "Please sign in to upload reference media." },
          { status: 401 }
        );
      }

      const uploaded = await uploadReferenceToSupabase(supabase, user.id, file);
      return NextResponse.json({
        url: uploaded.url,
        path: uploaded.path,
        storage: "supabase",
        kind: validation.kind,
        name: file.name,
        sizeBytes: file.size,
        mimeType: file.type,
      });
    }

    // Fallback to fal storage when Supabase is not configured
    if (!isFalConfigured()) {
      return NextResponse.json(
        {
          code: "STORAGE_NOT_CONFIGURED",
          error:
            "Neither Supabase Storage nor FAL_KEY is configured yet. Add your environment variables to upload reference files.",
        },
        { status: 503 }
      );
    }

    const falClient = getFalClient();
    const url = await falClient.storage.upload(file);

    return NextResponse.json({
      url,
      storage: "fal",
      kind: validation.kind,
      name: file.name,
      sizeBytes: file.size,
      mimeType: file.type,
    });
  } catch (error) {
    const friendly = classifyFalError(
      error,
      "File upload failed. Please verify storage permissions and try again."
    );
    return NextResponse.json(
      { code: friendly.code, error: friendly.message },
      { status: friendly.status }
    );
  }
}
