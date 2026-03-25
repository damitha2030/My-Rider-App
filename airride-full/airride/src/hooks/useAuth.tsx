"use client";

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import { authApi, User, LoginPayload, RegisterPayload, ApiError } from "@/lib/api";

// ── Context shape ──────────────────────────────────────────

interface AuthContextValue {
  user:      User | null;
  loading:   boolean;
  login:     (data: LoginPayload)    => Promise<void>;
  register:  (data: RegisterPayload) => Promise<void>;
  logout:    ()                      => Promise<void>;
  isDriver:  boolean;
  isAdmin:   boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ── Provider ───────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser]       = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // On mount: silently try to refresh — restores session after page reload
  useEffect(() => {
    authApi.refresh()
      .then(() => {
        // Refresh succeeded but we don't get user back from refresh endpoint.
        // Fetch /api/auth/me (or decode the token). For now we just mark loaded.
        setLoading(false);
      })
      .catch(() => {
        setUser(null);
        setLoading(false);
      });
  }, []);

  const login = useCallback(async (data: LoginPayload) => {
    const res = await authApi.login(data);
    setUser(res.user);
  }, []);

  const register = useCallback(async (data: RegisterPayload) => {
    const res = await authApi.register(data);
    setUser(res.user);
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout().catch(() => {});
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      login,
      register,
      logout,
      isDriver: user?.role === "DRIVER",
      isAdmin:  user?.role === "ADMIN",
    }}>
      {children}
    </AuthContext.Provider>
  );
}

// ── Hook ───────────────────────────────────────────────────

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
