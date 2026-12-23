import { CurrentUser, UserRole } from "@horizonps/shared";
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { api, unwrap } from "../api/client";

interface AuthState {
  user: CurrentUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<CurrentUser>;
  logout: () => Promise<void>;
  reloadUser: () => Promise<CurrentUser | null>;
  hasRole: (...roles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  async function reloadUser() {
    try {
      const currentUser = unwrap<CurrentUser>(await api.get("/auth/me"));
      setUser(currentUser);
      return currentUser;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reloadUser();
    const onLogout = () => setUser(null);
    window.addEventListener("auth:logout", onLogout);
    return () => window.removeEventListener("auth:logout", onLogout);
  }, []);

  const value = useMemo<AuthState>(() => ({
    user,
    loading,
    async login(email, password) {
      const result = unwrap<{ user: CurrentUser }>(
        await api.post("/auth/login", { email, password })
      );
      setUser(result.user);
      return result.user;
    },
    async logout() {
      await api.post("/auth/logout");
      setUser(null);
    },
    reloadUser,
    hasRole(...roles) {
      return !!user && roles.includes(user.role);
    }
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
