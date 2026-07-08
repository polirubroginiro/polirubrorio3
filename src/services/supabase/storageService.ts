import { isSupabaseConfigured, supabase } from "./client";

export const PRODUCT_IMAGES_BUCKET = "product-images";

const extensionByMime: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif"
};

export class StorageUploadError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = "StorageUploadError";
  }
}

export const imageUploadRules = {
  maxSizeInBytes: 5 * 1024 * 1024,
  allowedTypes: Object.keys(extensionByMime)
};

export function validateProductImage(file: File): string | null {
  if (!imageUploadRules.allowedTypes.includes(file.type)) {
    return "La imagen debe ser JPG, PNG, WEBP o GIF.";
  }

  if (file.size > imageUploadRules.maxSizeInBytes) {
    return "La imagen no puede superar los 5 MB.";
  }

  return null;
}

const isBucketNotFoundError = (error: unknown) => {
  const storageError = error as { message?: string; status?: string | number; statusCode?: string | number };
  const message = storageError.message?.toLowerCase() ?? "";
  const status = String(storageError.status ?? storageError.statusCode ?? "");

  return status === "404" || message.includes("bucket not found");
};

export function getStorageUploadErrorMessage(error: unknown): string {
  if (error instanceof StorageUploadError) return error.message;
  if (isBucketNotFoundError(error)) return "El bucket de imágenes no está configurado.";
  if (error instanceof Error && error.message) return error.message;
  return "No se pudo subir la imagen.";
}

export function normalizeProductImageUrl(value: string | null | undefined): string {
  const imageValue = value?.trim() ?? "";

  if (!imageValue || imageValue.startsWith("blob:")) return "";
  if (/^https?:\/\//i.test(imageValue)) return imageValue;

  const path = imageValue
    .replace(/^\/+/, "")
    .replace(new RegExp(`^${PRODUCT_IMAGES_BUCKET}/`), "");

  const { data } = supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export function getProductImageStoragePath(value: string): string | null {
  const imageValue = value.trim();
  if (!imageValue || imageValue.startsWith("blob:")) return null;

  if (!/^https?:\/\//i.test(imageValue)) {
    return imageValue.replace(/^\/+/, "").replace(new RegExp(`^${PRODUCT_IMAGES_BUCKET}/`), "");
  }

  try {
    const url = new URL(imageValue);
    const marker = `/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/`;
    const markerIndex = url.pathname.indexOf(marker);
    if (markerIndex === -1) return null;
    return decodeURIComponent(url.pathname.slice(markerIndex + marker.length));
  } catch {
    return null;
  }
}

export async function deleteProductImageFile(imageUrl: string): Promise<void> {
  const path = getProductImageStoragePath(imageUrl);
  if (!path || !isSupabaseConfigured) return;

  const { error } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove([path]);
  if (error) {
    console.error("Storage delete error:", error);
  }
}

export async function uploadProductImage(file: File): Promise<string> {
  if (!isSupabaseConfigured) {
    throw new StorageUploadError("Supabase no está configurado para subir imágenes.");
  }

  const extension = extensionByMime[file.type] ?? "jpg";
  const fileName = `${crypto.randomUUID()}.${extension}`;
  const filePath = `products/${fileName}`;

  const { error } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(filePath, file, {
      cacheControl: "31536000",
      contentType: file.type,
      upsert: false
    });

  if (error) {
    console.error("Storage upload error:", error);
    throw new StorageUploadError(getStorageUploadErrorMessage(error), error);
  }

  const { data } = supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(filePath);
  return data.publicUrl;
}
