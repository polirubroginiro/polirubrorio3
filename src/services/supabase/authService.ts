import { supabase } from "./client";

export const authService = {
  getSession: () => supabase.auth.getSession(),
  onAuthStateChange: (callback: Parameters<typeof supabase.auth.onAuthStateChange>[0]) =>
    supabase.auth.onAuthStateChange(callback),
  signIn: (email: string, password: string) => supabase.auth.signInWithPassword({ email, password }),
  clearLocalSession: async () => {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) console.warn("Supabase local session cleanup:", error);
  },
  signOut: () => supabase.auth.signOut()
};
