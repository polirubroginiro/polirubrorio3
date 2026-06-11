import { supabase } from "./client";

export const authService = {
  getSession: () => supabase.auth.getSession(),
  onAuthStateChange: (callback: Parameters<typeof supabase.auth.onAuthStateChange>[0]) =>
    supabase.auth.onAuthStateChange(callback),
  signIn: (email: string, password: string) => supabase.auth.signInWithPassword({ email, password }),
  clearLocalSession: () => supabase.auth.signOut({ scope: "local" }),
  signOut: () => supabase.auth.signOut()
};
