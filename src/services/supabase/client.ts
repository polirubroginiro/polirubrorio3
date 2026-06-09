import { createClient } from "@supabase/supabase-js";

const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const rawSupabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

const normalizeSupabaseUrl = (value: string | undefined) => value?.trim().replace(/\/+$/, "");
const normalizeSupabaseKey = (value: string | undefined) => value?.trim();

const supabaseUrl = normalizeSupabaseUrl(rawSupabaseUrl);
const supabaseAnonKey = normalizeSupabaseKey(rawSupabaseAnonKey);

const getSupabaseConfigError = () => {
  if (!supabaseUrl) return "Falta VITE_SUPABASE_URL en el archivo .env.";
  if (!supabaseAnonKey) return "Falta VITE_SUPABASE_ANON_KEY en el archivo .env.";
  if (!supabaseUrl.startsWith("https://")) return "VITE_SUPABASE_URL debe empezar con https://.";
  if (supabaseUrl.includes("/rest/v1") || supabaseUrl.includes("/auth/v1")) {
    return "VITE_SUPABASE_URL debe ser solo la URL base del proyecto, sin /rest/v1 ni /auth/v1.";
  }

  return null;
};

export const supabaseConfigError = getSupabaseConfigError();
export const isSupabaseConfigured = !supabaseConfigError;
const supabaseClientUrl = isSupabaseConfigured ? supabaseUrl! : "http://localhost:54321";
const supabaseClientAnonKey = isSupabaseConfigured ? supabaseAnonKey! : "missing-anon-key";

if (supabaseConfigError) {
  console.error(supabaseConfigError);
}

export const supabase = createClient(
  supabaseClientUrl,
  supabaseClientAnonKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  }
);
