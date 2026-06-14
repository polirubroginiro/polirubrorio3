import { supabase } from "./client";

const OWNER_ADMIN_EMAIL = "polirubroginiro@gmail.com";

export function isOwnerAdminEmail(email?: string | null): boolean {
  return email?.trim().toLowerCase() === OWNER_ADMIN_EMAIL;
}

export async function checkIsAdmin(email?: string | null): Promise<boolean> {
  if (isOwnerAdminEmail(email)) return true;

  const { data, error } = await supabase.rpc("is_admin");

  if (error) {
    console.error("Supabase admin check error:", error);
    return false;
  }

  return data === true;
}
