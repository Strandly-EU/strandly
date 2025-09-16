import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  userType: "stylist" | "client";
  avatar?: string;
  location?: string;
  phone?: string;
  isVerified: boolean;
  createdAt: string;
}

export interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (userData: RegisterData) => Promise<void>;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
  refreshUser: () => Promise<void>;
}

export interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  userType: "stylist" | "client";
  phone?: string;
  location?: string;
  // Stylist specific fields
  specialties?: string[];
  experience?: string;
  bio?: string;
  // Client specific fields
  hairType?: string;
  preferredServices?: string[];
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Helper for same-site cookie-based requests
  const apiFetch = async <T,>(input: RequestInfo | URL, init?: RequestInit): Promise<T> => {
    const res = await fetch(input, {
      ...init,
      credentials: "include",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(init?.headers || {}),
      },
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(text || `Request failed with ${res.status}`);
    }
    return (await res.json()) as T;
  };

  // Check for existing session on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const me = await apiFetch<any>("/api/users/me");
        if (me && me.id) {
          const mapped: User = {
            id: String(me.id),
            email: me.email || me.email_address || "",
            firstName: me.first_name || me.firstName || me.profile?.first_name || "",
            lastName: me.last_name || me.lastName || me.profile?.last_name || "",
            userType: (me.role_key || me.role?.name || "client").toLowerCase().includes("stylist") ? "stylist" : "client",
            avatar: me.avatar || me.profile?.avatar,
            isVerified: Boolean(me.verified || me.isVerified),
            createdAt: me.date_created || new Date().toISOString(),
          };
          setUser(mapped);
        } else {
          setUser(null);
        }
      } catch (_) {
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      await apiFetch("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
      const me = await apiFetch<any>("/api/users/me");
      const mapped: User = {
        id: String(me.id),
        email: me.email || me.email_address || email,
        firstName: me.first_name || me.profile?.first_name || "",
        lastName: me.last_name || me.profile?.last_name || "",
        userType: (me.role_key || me.role?.name || "client").toLowerCase().includes("stylist") ? "stylist" : "client",
        avatar: me.avatar || me.profile?.avatar,
        isVerified: Boolean(me.verified),
        createdAt: me.date_created || new Date().toISOString(),
      };
      setUser(mapped);
    } catch (error) {
      throw new Error("Invalid email or password");
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData: RegisterData) => {
    setIsLoading(true);
    try {
      const body = {
        email: userData.email,
        password: userData.password,
        first_name: userData.firstName,
        last_name: userData.lastName,
      };
      await apiFetch("/api/users", { method: "POST", body: JSON.stringify(body) });
      await login(userData.email, userData.password);
    } catch (error) {
      throw new Error("Registration failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
    }
  };

  const updateUser = (userData: Partial<User>) => {
    setUser(prev => prev ? { ...prev, ...userData } : null);
  };

  const refreshUser = async () => {
    try {
      const me = await apiFetch<any>("/api/users/me");
      if (me && me.id) {
        const mapped: User = {
          id: String(me.id),
          email: me.email || me.email_address || "",
          firstName: me.first_name || me.profile?.first_name || "",
          lastName: me.last_name || me.profile?.last_name || "",
          userType: (me.role_key || me.role?.name || "client").toLowerCase().includes("stylist") ? "stylist" : "client",
          avatar: me.avatar || me.profile?.avatar,
          isVerified: Boolean(me.verified),
          createdAt: me.date_created || new Date().toISOString(),
        };
        setUser(mapped);
      } else {
        setUser(null);
      }
    } catch (_) {
      setUser(null);
    }
  };

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    updateUser,
    refreshUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
