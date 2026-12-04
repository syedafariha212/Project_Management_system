import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { PublicUser } from "./types";

interface AuthContextValue {
  user: PublicUser | null;
  token: string | null;
  login: (user: PublicUser, token: string) => void;
  updateUser: (user: PublicUser) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(() => {
    try {
      const value = localStorage.getItem("campusflow_user");
      return value ? JSON.parse(value) as PublicUser : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("campusflow_token"));

  const value = useMemo<AuthContextValue>(() => ({
    user,
    token,
    login(nextUser, nextToken) {
      setUser(nextUser);
      setToken(nextToken);
      localStorage.setItem("campusflow_user", JSON.stringify(nextUser));
      localStorage.setItem("campusflow_token", nextToken);
    },
    updateUser(nextUser) {
      setUser(nextUser);
      localStorage.setItem("campusflow_user", JSON.stringify(nextUser));
    },
    logout() {
      setUser(null);
      setToken(null);
      localStorage.removeItem("campusflow_user");
      localStorage.removeItem("campusflow_token");
    },
  }), [user, token]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
