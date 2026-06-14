import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { authService } from "../services/supabase/authService";
import { isSupabaseConfigured } from "../services/supabase/client";
import { checkIsAdmin } from "../services/supabase/adminService";

type AuthContextValue = {
  session: Session | null;
  isAdmin: boolean;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<Session>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setIsLoading(false);
      return;
    }

    authService.getSession().then(async ({ data }) => {
      setSession(data.session);
      setIsAdmin(data.session ? await checkIsAdmin(data.session.user.email) : false);
      setIsLoading(false);
    });

    const { data } = authService.onAuthStateChange(async (_event, nextSession) => {
      setSession(nextSession);
      setIsAdmin(nextSession ? await checkIsAdmin(nextSession.user.email) : false);
      setIsLoading(false);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isAdmin,
      isLoading,
      signIn: async (email, password) => {
        await authService.clearLocalSession();
        const { data, error } = await authService.signIn(email, password);
        if (error) {
          console.error("Supabase login error:", error);
          await authService.clearLocalSession();
          throw error;
        }

        if (!data.session) {
          const { data: sessionData, error: sessionError } = await authService.getSession();
          if (sessionData.session) {
            setSession(sessionData.session);
            setIsAdmin(await checkIsAdmin(sessionData.session.user.email));
            return sessionData.session;
          }
          console.error("Supabase login error:", sessionError ?? new Error("No session after login"));
          await authService.clearLocalSession();
          throw sessionError ?? new Error("No session after login");
        }

        setSession(data.session);
        setIsAdmin(await checkIsAdmin(data.session.user.email));
        return data.session;
      },
      signOut: async () => {
        const { error } = await authService.signOut();
        if (error) throw error;
        setIsAdmin(false);
      }
    }),
    [isAdmin, isLoading, session]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth debe usarse dentro de AuthProvider");
  }
  return context;
}
