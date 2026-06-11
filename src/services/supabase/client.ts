import { createClient } from "@supabase/supabase-js";

const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const rawSupabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

const normalizeSupabaseUrl = (value: string | undefined) => value?.trim().replace(/\/+$/, "");
const normalizeSupabaseKey = (value: string | undefined) => value?.trim();

const supabaseUrl = normalizeSupabaseUrl(rawSupabaseUrl);
const supabaseAnonKey = normalizeSupabaseKey(rawSupabaseAnonKey);

const getSupabaseConfigError = () => {
  if (!supabaseUrl || !supabaseAnonKey) return "Faltan variables de entorno de Supabase";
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

console.error("Supabase env:", { hasUrl: !!supabaseUrl, hasKey: !!supabaseAnonKey });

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
