"use client";

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { useRouter } from "next/navigation";

interface User {
  id: number;
  nombre: string;
  apellido: string;
  correo: string;
  empresa: string;
  empresa_id: number;
  departamento: string;
  rol: string;
}

function decodeTokenPayload(token: string): Record<string, unknown> | null {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function normalizeUser(storedToken: string, storedUser: User): User {
  const payload = decodeTokenPayload(storedToken);
  const empresaId = storedUser.empresa_id ?? Number(payload?.empresa_id) ?? 2;
  return { ...storedUser, empresa_id: empresaId };
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  hasRole: (...roles: string[]) => boolean;
  canEdit: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const storedToken = localStorage.getItem("curex_token");
    const storedUser = localStorage.getItem("curex_user");
    if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        setUser(normalizeUser(storedToken, JSON.parse(storedUser)));
      } catch {
        localStorage.removeItem("curex_token");
        localStorage.removeItem("curex_user");
      }
    }
    setIsLoading(false);
  }, []);

  const login = useCallback((newToken: string, newUser: User) => {
    localStorage.setItem("curex_token", newToken);
    localStorage.setItem("curex_user", JSON.stringify(newUser));
    document.cookie = `curex_token=${newToken}; path=/; max-age=2592000; SameSite=Lax`;
    setToken(newToken);
    setUser(newUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("curex_token");
    localStorage.removeItem("curex_user");
    document.cookie = "curex_token=; path=/; max-age=0";
    setToken(null);
    setUser(null);
    router.push("/");
  }, [router]);

  const hasRole = useCallback((...roles: string[]) => {
    if (!user) return false;
    return roles.includes(user.rol);
  }, [user]);

  const canEdit = !!user && ["admin", "editor"].includes(user.rol);

  return (
    <AuthContext.Provider value={{ user, token, isAuthenticated: !!token, isLoading, login, logout, hasRole, canEdit }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
