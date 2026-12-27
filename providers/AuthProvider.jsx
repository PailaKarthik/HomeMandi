"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiFetch, getToken, setToken } from "@/lib/client/api-client";

const USER_KEY = "hm-demo-user"; // cached profile (shape used across the UI)
const AuthContext = createContext(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

function cacheUser(user) {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Real authentication against /api/auth. The JWT lives in localStorage;
 * the profile is cached for instant paint and refreshed via /api/auth/me.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = localStorage.getItem(USER_KEY);
        if (raw) setUser(JSON.parse(raw));
      } catch {
        /* corrupted cache */
      }
      if (getToken()) {
        try {
          const data = await apiFetch("/api/auth/me");
          if (!cancelled && data.user) {
            setUser(data.user);
            cacheUser(data.user);
          }
        } catch {
          if (!cancelled) {
            setToken(null);
            setUser(null);
            cacheUser(null);
          }
        }
      }
      if (!cancelled) setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const applySession = useCallback((data) => {
    setToken(data.token);
    setUser(data.user);
    cacheUser(data.user);
    return data.user;
  }, []);

  const login = useCallback(
    async (details) => {
      const data = await apiFetch("/api/auth/login", { method: "POST", body: details });
      return applySession(data);
    },
    [applySession]
  );

  const register = useCallback(
    async (details) => {
      const data = await apiFetch("/api/auth/register", { method: "POST", body: details });
      return applySession(data);
    },
    [applySession]
  );

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    cacheUser(null);
  }, []);

  const value = useMemo(() => ({ user, ready, login, register, logout }), [user, ready, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
