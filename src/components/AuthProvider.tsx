"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, tokenStore } from "@/lib/apiClient";
import type { User } from "@/lib/types";

interface AuthCtx {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}
const Ctx = createContext<AuthCtx | null>(null);
const USER_KEY = "ticketly.user";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      if (raw && tokenStore.get()) setUser(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, []);

  const finish = (res: { user: User; token: string }) => {
    tokenStore.set(res.token);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    setUser(res.user);
  };
  const login = useCallback(async (email: string, password: string) => {
    finish(await api("/api/auth/login", { method: "POST", body: { email, password } }));
  }, []);
  const register = useCallback(async (name: string, email: string, password: string) => {
    finish(await api("/api/auth/register", { method: "POST", body: { name, email, password } }));
  }, []);
  const logout = useCallback(() => {
    tokenStore.clear();
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  return <Ctx.Provider value={{ user, ready, login, register, logout }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth must be used within AuthProvider");
  return c;
}
