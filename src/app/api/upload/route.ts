import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getPublicEnv } from "@/lib/env";

const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Format form-data tidak valid." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  const folderRaw = String(formData.get("folder") ?? "events");
  const folder = folderRaw === "banners" ? "banners" : "events";

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "File gambar wajib dilampirkan." },
      { status: 400 }
    );
  }

  const ext = ALLOWED_MIME_TYPES[file.type];
  if (!ext) {
    return NextResponse.json(
      { error: "Format gambar harus JPG, PNG, atau WebP." },
      { status: 400 }
    );
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json(
      { error: "Ukuran file maksimal 5 MB." },
      { status: 400 }
    );
  }

  const { storageBucket } = getPublicEnv();
  const fileName = `${folder}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const supabase = await createClient();
  const { error: uploadError } = await supabase.storage
    .from(storageBucket)
    .upload(fileName, buffer, {
      contentType: file.type,
      upsert: false,
      cacheControl: "3600",
    });

  if (uploadError) {
    return NextResponse.json(
      { error: `Gagal mengunggah gambar ke Supabase Storage: ${uploadError.message}` },
      { status: 500 }
    );
  }

  const { data: publicUrlData } = supabase.storage
    .from(storageBucket)
    .getPublicUrl(fileName);

  return NextResponse.json(
    {
      url: publicUrlData.publicUrl,
      path: fileName,
      bucket: storageBucket,
    },
    { status: 201 }
  );
}
