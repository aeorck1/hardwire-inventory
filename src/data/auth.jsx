import { createContext, useCallback, useContext, useMemo, useState } from "react";

// Demo accounts only. This is a client-side gate for the prototype, not real authentication:
// the credentials ship in the bundle. Replace with a server-side session before using real data.
export const DEMO_USERS = [
  { email: "elena@hardwire.io", password: "hardwire123", name: "Elena Rostova", role: "Inventory Lead" },
  { email: "marcus@hardwire.io", password: "auditor123", name: "Marcus Tan", role: "Floor Auditor" },
];

const SESSION_KEY = "hardwire:session";

function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSession);

  const login = useCallback((email, password, remember) => {
    const match = DEMO_USERS.find((u) => u.email === email.trim().toLowerCase() && u.password === password);
    if (!match) return false;
    const session = { email: match.email, name: match.name, role: match.role };
    try {
      (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(session));
    } catch {}
    setUser(session);
    return true;
  }, []);

  const logout = useCallback(() => {
    try {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
    } catch {}
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, login, logout }), [user, login, logout]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

export const initials = (name) =>
  name
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
