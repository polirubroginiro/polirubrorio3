import { isSupabaseConfigured, supabase } from "../supabase/client";
import { mapProduct, productPayload } from "../supabase/mappers";
import type { Product, ProductForm } from "../../types";

export async function listProducts(): Promise<Product[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from("products")
    .select("*, categories(name)")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Supabase products error:", error);
    throw error;
  }
  return (data ?? []).map(mapProduct);
}

export async function createProduct(product: ProductForm): Promise<Product> {
  const { data, error } = await supabase
    .from("products")
    .insert(productPayload(product))
    .select("*, categories(name)")
    .single();

  if (error) {
    console.error("Supabase products error:", error);
    throw error;
  }
  return mapProduct(data);
}

export async function updateProductById(id: string, product: ProductForm): Promise<Product> {
  const { data, error } = await supabase
    .from("products")
    .update(productPayload(product))
    .eq("id", id)
    .select("*, categories(name)")
    .single();

  if (error) {
    console.error("Supabase products error:", error);
    throw error;
  }
  return mapProduct(data);
}

export async function deleteProductById(id: string): Promise<void> {
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) {
    console.error("Supabase products error:", error);
    throw error;
  }
}
