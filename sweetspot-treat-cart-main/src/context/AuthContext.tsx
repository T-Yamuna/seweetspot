import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  fetchMe,
  getAuthToken,
  loginAdmin as apiLoginAdmin,
  loginUser as apiLoginUser,
  registerCustomer as apiRegisterCustomer,
  setAuthToken,
  type AuthUser,
} from "@/lib/api";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  adminLogin: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: {
    name: string;
    email: string;
    phone?: string;
    address?: string;
    password: string;
  }) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      return;
    }
    fetchMe()
      .then((res) => setUser(res.user))
      .catch(() => {
        setAuthToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email: string, password: string) {
    const res = await apiLoginUser({ email, password });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }

  async function adminLogin(email: string, password: string) {
    const res = await apiLoginAdmin({ email, password });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }

  async function register(payload: {
    name: string;
    email: string;
    phone?: string;
    address?: string;
    password: string;
  }) {
    const res = await apiRegisterCustomer(payload);
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }

  function logout() {
    setAuthToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, adminLogin, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
