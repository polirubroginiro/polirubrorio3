import { isSupabaseConfigured, supabase } from "../supabase/client";
import { mapProduct, productPayload } from "../supabase/mappers";
import { deleteProductImageFile, normalizeProductImageUrl } from "../supabase/storageService";
import type { Product, ProductForm } from "../../types";

const PRODUCT_SELECT_WITH_IMAGES = "*, categories(name), product_images(*)";
const PRODUCT_SELECT = "*, categories(name)";

const normalizeImageUrls = (imageUrls: string[] | undefined, fallbackImageUrl = "") =>
  [...imageUrls ?? [], fallbackImageUrl]
    .map(normalizeProductImageUrl)
    .filter(Boolean)
    .filter((url, index, urls) => urls.indexOf(url) === index)
    .slice(0, 5);

async function syncProductImages(productId: string, imageUrls: string[]): Promise<void> {
  const normalizedUrls = normalizeImageUrls(imageUrls);

  const { data: currentRows, error: listError } = await supabase
    .from("product_images")
    .select("id, image_url")
    .eq("product_id", productId);

  if (listError) {
    console.error("Supabase product images error:", listError);
    throw listError;
  }

  const currentImages = currentRows ?? [];
  const nextSet = new Set(normalizedUrls);
  const currentSet = new Set(currentImages.map((row) => normalizeProductImageUrl(row.image_url)));

  const removedImages = currentImages.filter((row) => !nextSet.has(normalizeProductImageUrl(row.image_url)));
  for (const image of removedImages) {
    await deleteProductImageFile(image.image_url);
  }

  const { error: deleteError } = await supabase
    .from("product_images")
    .delete()
    .eq("product_id", productId);

  if (deleteError) {
    console.error("Supabase product images error:", deleteError);
    throw deleteError;
  }

  if (normalizedUrls.length === 0) return;

  const { error: insertError } = await supabase.from("product_images").insert(
    normalizedUrls.map((imageUrl, index) => ({
      product_id: productId,
      image_url: imageUrl,
      sort_order: index
    }))
  );

  if (insertError) {
    console.error("Supabase product images error:", insertError);
    throw insertError;
  }

  const newImages = normalizedUrls.filter((url) => !currentSet.has(url));
  if (newImages.length > 0) {
    console.info("Imágenes subidas correctamente.");
  }
}

export async function listProducts(): Promise<Product[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT_WITH_IMAGES)
    .order("created_at", { ascending: false });

  if (error && error.message.toLowerCase().includes("product_images")) {
    const fallback = await supabase
      .from("products")
      .select(PRODUCT_SELECT)
      .order("created_at", { ascending: false });

    if (fallback.error) {
      console.error("Supabase products error:", fallback.error);
      throw fallback.error;
    }
    return (fallback.data ?? []).map(mapProduct);
  }

  if (error) {
    console.error("Supabase products error:", error);
    throw error;
  }
  return (data ?? []).map(mapProduct);
}

export async function createProduct(product: ProductForm): Promise<Product> {
  const imageUrls = normalizeImageUrls(product.imageUrls, product.imageUrl);
  const primaryImageUrl = imageUrls[0] ?? "";
  const { data, error } = await supabase
    .from("products")
    .insert(productPayload({ ...product, imageUrl: primaryImageUrl }))
    .select(PRODUCT_SELECT_WITH_IMAGES)
    .single();

  if (error) {
    console.error("Supabase products error:", error);
    throw error;
  }

  await syncProductImages(data.id, imageUrls);
  const { data: refreshed, error: refreshError } = await supabase
    .from("products")
    .select(PRODUCT_SELECT_WITH_IMAGES)
    .eq("id", data.id)
    .single();

  if (refreshError) {
    console.error("Supabase products error:", refreshError);
    throw refreshError;
  }
  return mapProduct(refreshed);
}

export async function updateProductById(id: string, product: ProductForm): Promise<Product> {
  const imageUrls = normalizeImageUrls(product.imageUrls, product.imageUrl);
  const primaryImageUrl = imageUrls[0] ?? "";
  const { data, error } = await supabase
    .from("products")
    .update(productPayload({ ...product, imageUrl: primaryImageUrl }))
    .eq("id", id)
    .select(PRODUCT_SELECT_WITH_IMAGES)
    .single();

  if (error) {
    console.error("Supabase products error:", error);
    throw error;
  }

  await syncProductImages(id, imageUrls);
  const { data: refreshed, error: refreshError } = await supabase
    .from("products")
    .select(PRODUCT_SELECT_WITH_IMAGES)
    .eq("id", id)
    .single();

  if (refreshError) {
    console.error("Supabase products error:", refreshError);
    throw refreshError;
  }
  return mapProduct(refreshed);
}

export async function deleteProductById(id: string): Promise<void> {
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) {
    console.error("Supabase products error:", error);
    throw error;
  }
}
