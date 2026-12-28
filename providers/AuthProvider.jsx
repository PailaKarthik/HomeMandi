"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiFetch, getToken, setToken } from "@/lib/client/api-client";
import { normalizeUser } from "@/lib/domain/roles";

const USER_KEY = "hm-demo-user"; // cached profile (shape used across the UI)
const AuthContext = createContext(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

function readCachedUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? normalizeUser(JSON.parse(raw)) : null;
  } catch {
    return null; // corrupted / legacy cache — treated as signed out
  }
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
 * Role cookie (UX routing only — APIs still enforce the real JWT).
 * Lets middleware/layout send admins straight to their dashboard and
 * keep every customer/product page out of the admin experience.
 */
const ROLE_COOKIE = "hm-user-role";
function syncRoleCookie(role) {
  try {
    document.cookie = role
      ? `${ROLE_COOKIE}=${role}; path=/; max-age=${60 * 60 * 24 * 7}; samesite=lax`
      : `${ROLE_COOKIE}=; path=/; max-age=0; samesite=lax`;
  } catch {
    /* ignore */
  }
}

/**
 * Real authentication against /api/auth. The JWT lives in localStorage.
 *
 * Session rules (these prevent false "no access" screens for valid users):
 * - The cached profile is only a placeholder while `ready` is false.
 * - `ready` becomes true only after the server profile (/api/auth/me)
 *   confirms the role — OR when there is no token at all, in which case
 *   any cached profile is discarded (cache without a token = signed out).
 * - A 401 from /me (expired/invalid token) clears the whole session.
 * - A network error keeps the normalized cached profile so a flaky
 *   connection never kicks a signed-in user out.
 * - Another tab logging in/out re-syncs this tab (storage event).
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  const clearSession = useCallback(() => {
    setToken(null);
    setUser(null);
    cacheUser(null);
    syncRoleCookie(null);
  }, []);

  const applySession = useCallback((data) => {
    const profile = normalizeUser(data?.user);
    setToken(data.token);
    setUser(profile);
    cacheUser(profile);
    syncRoleCookie(profile?.role);
    setReady(true);
    return profile;
  }, []);

  useEffect(() => {
    let cancelled = false;

    const syncFromServer = async () => {
      if (!getToken()) {
        // No token → signed out, whatever an old cache claims. This was
        // the source of wrong-role screens after a token expired.
        if (!cancelled) {
          setUser(null);
          cacheUser(null);
          syncRoleCookie(null);
          setReady(true);
        }
        return;
      }
      // Placeholder only — pages hold a loader while ready is false.
      const cached = readCachedUser();
      if (cached && !cancelled) {
        setUser(cached);
        syncRoleCookie(cached.role);
      }
      try {
        const data = await apiFetch("/api/auth/me");
        const profile = normalizeUser(data.user);
        if (cancelled) return;
        if (profile) {
          setUser(profile);
          cacheUser(profile);
          syncRoleCookie(profile.role);
        } else {
          clearSession();
        }
      } catch (err) {
        if (cancelled) return;
        if (err.status === 401 || err.status === 403) {
          clearSession();
        } else if (cached) {
          setUser(cached); // network hiccup: keep the verified-shape cache
        } else {
          setUser(null);
        }
      } finally {
        if (!cancelled) setReady(true);
      }
    };

    syncFromServer();

    // Cross-tab sync: login/logout in another tab updates this one.
    const onStorage = (e) => {
      if (e.key !== "hm-auth-token" && e.key !== USER_KEY) return;
      if (!getToken()) {
        clearSession();
        setReady(true);
      } else {
        syncFromServer();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      cancelled = true;
      window.removeEventListener("storage", onStorage);
    };
  }, [clearSession]);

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
    clearSession();
    setReady(true);
  }, [clearSession]);

  const value = useMemo(() => ({ user, ready, login, register, logout }), [user, ready, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
