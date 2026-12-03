import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as api from "./api.js";

const STORAGE_KEY = "gym-training-session";
const AuthContext = createContext(null);

function readStoredSession() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.token !== "string" || !parsed.user) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readStoredSession);

  const clear = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY);
    setSession(null);
  }, []);

  const signIn = useCallback(async (username, password) => {
    const result = await api.login(username, password);
    const next = { token: result.token, user: result.user };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSession(next);
  }, []);

  const signOut = useCallback(async () => {
    const token = session && session.token;
    clear();
    if (!token) return;
    try {
      await api.logout(token);
    } catch {
      // The local session is already gone. A failed logout must not trap the user.
    }
  }, [session, clear]);

  useEffect(() => {
    if (!session) return undefined;
    let cancelled = false;
    api.me(session.token).catch((error) => {
      if (!cancelled && error.status === 401) clear();
    });
    return () => {
      cancelled = true;
    };
  }, [session, clear]);

  const value = useMemo(() => ({ session, signIn, signOut, clear }), [session, signIn, signOut, clear]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider.");
  return value;
}
