import { isSupabaseConfigured, supabase } from "@/lib/supabase";

const STORAGE_BUCKET = "store-assets";

export interface CompressOptions {
  maxDimension?: number;
  quality?: number;
  preserveAlpha?: boolean;
}

/**
 * Compresses an image File client-side via Canvas (max 1200px, WebP preferred with JPEG fallback).
 */
export async function compressImageFile(
  file: File,
  options: CompressOptions = {}
): Promise<{ blob: Blob; ext: string; mimeType: string }> {
  const maxDimension = options.maxDimension ?? 1200;
  const quality = options.quality ?? 0.82;

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(
    1,
    maxDimension / Math.max(bitmap.width, bitmap.height)
  );
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("تعذر تهيئة معالج ضغط الصور في المتصفح");
  }

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const tryEncode = (mimeType: string, q: number): Promise<Blob | null> =>
    new Promise((resolve) => canvas.toBlob(resolve, mimeType, q));

  // Prefer WebP (supports alpha & highest compression)
  const webp = await tryEncode("image/webp", quality);
  if (webp && webp.type === "image/webp") {
    return { blob: webp, ext: "webp", mimeType: "image/webp" };
  }

  if (options.preserveAlpha) {
    const png = await tryEncode("image/png", 0.9);
    if (png) return { blob: png, ext: "png", mimeType: "image/png" };
  }

  const jpeg = await tryEncode("image/jpeg", quality);
  if (!jpeg) {
    throw new Error("تعذر ضغط الصورة");
  }
  return { blob: jpeg, ext: "jpg", mimeType: "image/jpeg" };
}

/**
 * Compresses an image client-side and uploads it to the public Supabase Storage
 * bucket (`store-assets`), returning the resulting public CDN URL.
 */
export async function uploadStoreImage(
  file: File,
  folder: "products" | "brand" | "hero" = "products",
  options: CompressOptions = {}
): Promise<string> {
  if (!supabase || !isSupabaseConfigured) {
    throw new Error(
      "يرجى ربط Supabase أولاً لرفع الصور إلى التخزين السحابي (store-assets)"
    );
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error("حجم الصورة كبير جداً (الحد الأقصى 10 ميجابايت قبل الضغط)");
  }

  const { blob, ext, mimeType } = await compressImageFile(file, options);
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  const objectPath = `${folder}/${Date.now()}-${rand}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(objectPath, blob, {
      contentType: mimeType,
      cacheControl: "31536000",
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`فشل رفع الصورة إلى التخزين السحابي: ${uploadError.message}`);
  }

  const { data } = supabase.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(objectPath);

  if (!data?.publicUrl) {
    throw new Error("تعذر الحصول على رابط الصورة العام");
  }

  return data.publicUrl;
}
