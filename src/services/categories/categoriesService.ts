import { isSupabaseConfigured, supabase } from "../supabase/client";
import { mapCategory } from "../supabase/mappers";
import type { Category, CategoryForm } from "../../types";
import { slugify } from "../../utils/format";

export async function listCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase.from("categories").select("*").order("name");
  if (error) {
    console.error("Supabase categories error:", error);
    throw error;
  }
  return (data ?? []).map(mapCategory);
}

export async function createCategory(category: CategoryForm): Promise<Category> {
  const { data, error } = await supabase
    .from("categories")
    .insert({ name: category.name.trim(), slug: category.slug.trim() || slugify(category.name) })
    .select("*")
    .single();

  if (error) {
    console.error("Supabase categories error:", error);
    throw error;
  }
  return mapCategory(data);
}

export async function updateCategoryById(id: string, category: CategoryForm): Promise<Category> {
  const { data, error } = await supabase
    .from("categories")
    .update({ name: category.name.trim(), slug: category.slug.trim() || slugify(category.name) })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    console.error("Supabase categories error:", error);
    throw error;
  }
  return mapCategory(data);
}

export async function deleteCategoryById(id: string): Promise<void> {
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) {
    console.error("Supabase categories error:", error);
    throw error;
  }
}
