import { isSupabaseConfigured, supabase } from "../supabase/client";
import { mapSettings, settingsPayload } from "../supabase/mappers";
import type { BusinessSettings } from "../../types";

export async function getBusinessSettings(): Promise<BusinessSettings | null> {
  if (!isSupabaseConfigured) return null;

  const { data, error } = await supabase
    .from("business_settings")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("Supabase business_settings error:", error);
    throw error;
  }
  return data ? mapSettings(data) : null;
}

export async function upsertBusinessSettings(settings: BusinessSettings): Promise<BusinessSettings> {
  const { data, error } = await supabase
    .from("business_settings")
    .upsert(settingsPayload(settings), { onConflict: "id" })
    .select("*")
    .single();

  if (error) {
    console.error("Supabase business_settings error:", error);
    throw error;
  }
  return mapSettings(data);
}
