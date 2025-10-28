import { logger } from '@/utils/logger';

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useToastSimple } from "@/hooks/use-toast-simple";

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
  lastLogin?: string;
  role?: string;
  status?: string;
  // Directus specific fields
  directusId?: string;
  profileLoaded?: boolean;
}

export interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  // Auth methods
  login: (email: string, password: string) => Promise<void>;
  register: (userData: RegisterData) => Promise<void>;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
  refreshUser: () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (token: string, password: string) => Promise<void>;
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
  const [refreshInterval, setRefreshInterval] = useState<NodeJS.Timeout | null>(null);

  const toastNotifications = useToastSimple();

  // Helper for API requests with proper error handling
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
      let errorMessage = `Request failed with ${res.status}`;
      
      try {
        const errorData = await res.json();
        errorMessage = errorData.error || errorData.message || errorMessage;
      } catch {
        try {
          const text = await res.text();
          errorMessage = text || errorMessage;
        } catch {
          // Use default error message
        }
      }
      
      throw new Error(errorMessage);
    }
    
    return (await res.json()) as T;
  };

  // Fetch user data from Directus using MCP
  // const _fetchUserFromDirectus = async (userId: string): Promise<User | null> => {
  //   try {
  //     // This would be replaced with actual MCP call in production
  //     // For now, we'll use the existing API structure
  //     const response = await apiFetch<any>(`/api/users/${userId}`);
  //     
  //     if (response && response.id) {
  //       return {
  //         id: String(response.id),
  //         email: response.email || "",
  //         firstName: response.first_name || "",
  //         lastName: response.last_name || "",
  //         userType: response.role?.toLowerCase().includes("stylist") ? "stylist" : "client",
  //         avatar: response.avatar,
  //         isVerified: response.status === "active",
  //         createdAt: response.date_created || new Date().toISOString(),
  //         lastLogin: response.last_access,
  //         role: response.role,
  //         status: response.status,
  //         directusId: response.id,
  //         profileLoaded: true,
  //       };
  //     }
  //     return null;
  //   } catch (error) {
  //     logger.error("Error fetching user from Directus:", error);
  //     return null;
  //   }
  // };

  // Persist user data to localStorage
  const persistUserData = (userData: User) => {
    try {
      localStorage.setItem('strandly_user', JSON.stringify(userData));
      localStorage.setItem('strandly_auth_timestamp', Date.now().toString());
    } catch (error) {
      logger.error("Error persisting user data:", error);
    }
  };

  // Load user data from localStorage
  const loadPersistedUser = (): User | null => {
    try {
      const storedUser = localStorage.getItem('strandly_user');
      const timestamp = localStorage.getItem('strandly_auth_timestamp');
      
      if (storedUser && timestamp) {
        const userData = JSON.parse(storedUser);
        const authTime = parseInt(timestamp);
        
        // Check if auth data is less than 24 hours old
        if (Date.now() - authTime < 24 * 60 * 60 * 1000) {
          return userData;
        } else {
          // Clear expired data
          localStorage.removeItem('strandly_user');
          localStorage.removeItem('strandly_auth_timestamp');
        }
      }
    } catch (error) {
      logger.error("Error loading persisted user:", error);
      // Clear corrupted data
      localStorage.removeItem('strandly_user');
      localStorage.removeItem('strandly_auth_timestamp');
    }
    return null;
  };

  // Check for existing session on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        // First try to load from localStorage
        const persistedUser = loadPersistedUser();
        if (persistedUser) {
          setUser(persistedUser);
          setIsLoading(false);
          return;
        }

        // If no persisted data, check for active session
        const me = await apiFetch<any>("/api/users/me");
        if (me && me.id) {
          const mapped: User = {
            id: String(me.id),
            email: me.email || me.email_address || "",
            firstName: me.first_name || me.firstName || me.profile?.first_name || "",
            lastName: me.last_name || me.lastName || me.profile?.last_name || "",
            userType: (me.role_key || me.role?.name || "client").toLowerCase().includes("stylist") ? "stylist" : "client",
            // avatar: me.avatar || me.profile?.avatar, // Don't set avatar field - it expects a UUID file reference, not a URL
            isVerified: Boolean(me.verified || me.isVerified),
            createdAt: me.date_created || new Date().toISOString(),
            lastLogin: me.last_access,
            role: me.role_key || me.role?.name,
            status: me.status,
            directusId: me.id,
            profileLoaded: true,
          };
          setUser(mapped);
          persistUserData(mapped);
        } else {
          setUser(null);
        }
      } catch (error) {
        // If token is invalid/expired, try to refresh it
        if (error instanceof Error && error.message.includes('401')) {
          try {
            await apiFetch("/api/auth/refresh", { method: "POST" });
            // Retry getting user data after refresh
            const me = await apiFetch<any>("/api/users/me");
            if (me && me.id) {
              const mapped: User = {
                id: String(me.id),
                email: me.email || me.email_address || "",
                firstName: me.first_name || me.profile?.first_name || "",
                lastName: me.last_name || me.profile?.last_name || "",
                userType: (me.role_key || me.role?.name || "client").toLowerCase().includes("stylist") ? "stylist" : "client",
                // avatar: me.avatar || me.profile?.avatar, // Don't set avatar field - it expects a UUID file reference, not a URL
                isVerified: Boolean(me.verified || me.isVerified),
                createdAt: me.date_created || new Date().toISOString(),
                lastLogin: me.last_access,
                role: me.role_key || me.role?.name,
                status: me.status,
                directusId: me.id,
                profileLoaded: true,
              };
              setUser(mapped);
              persistUserData(mapped);
            } else {
              setUser(null);
            }
          } catch (refreshError) {
            // If refresh also fails, clear user
            setUser(null);
          }
        } else {
          setUser(null);
        }
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  // Set up periodic token refresh when user is authenticated
  useEffect(() => {
    if (user && !refreshInterval) {
      // Refresh token every 45 minutes (tokens expire in 1 hour)
      const interval = setInterval(async () => {
        try {
          await apiFetch("/api/auth/refresh", { method: "POST" });
        } catch (error) {
          // If refresh fails, logout user
          setUser(null);
          if (refreshInterval) {
            clearInterval(refreshInterval);
            setRefreshInterval(null);
          }
        }
      }, 45 * 60 * 1000); // 45 minutes
      
      setRefreshInterval(interval);
    } else if (!user && refreshInterval) {
      // Clear interval when user logs out
      clearInterval(refreshInterval);
      setRefreshInterval(null);
    }

    // Cleanup on unmount
    return () => {
      if (refreshInterval) {
        clearInterval(refreshInterval);
      }
    };
  }, [user, refreshInterval]);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const response = await apiFetch<{ user: any }>("/api/auth/login", { 
        method: "POST", 
        body: JSON.stringify({ email, password }) 
      });
      
      // Map the user data from the response
      const me = response.user;
      const mapped: User = {
        id: String(me.id),
        email: me.email || me.email_address || email,
        firstName: me.first_name || me.profile?.first_name || "",
        lastName: me.last_name || me.profile?.last_name || "",
        userType: (me.role_key || me.role?.name || "client").toLowerCase().includes("stylist") ? "stylist" : "client",
        // avatar: me.avatar || me.profile?.avatar, // Don't set avatar field - it expects a UUID file reference, not a URL
        isVerified: Boolean(me.verified),
        createdAt: me.date_created || new Date().toISOString(),
        lastLogin: me.last_access,
        role: me.role_key || me.role?.name,
        status: me.status,
        directusId: me.id,
        profileLoaded: true,
      };
      setUser(mapped);
      persistUserData(mapped);
      toastNotifications.showSuccess("Welcome back!");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Login failed";
      toastNotifications.showError("Login failed", errorMessage);
      throw error;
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
        firstName: userData.firstName,
        lastName: userData.lastName,
        userType: userData.userType,
        phone: userData.phone,
        location: userData.location,
        // Stylist specific fields
        specialties: userData.specialties,
        experience: userData.experience,
        bio: userData.bio,
        // Client specific fields
        hairType: userData.hairType,
        preferredServices: userData.preferredServices,
      };
      
      await apiFetch("/api/users", { method: "POST", body: JSON.stringify(body) });
      await login(userData.email, userData.password);
      toastNotifications.showSuccess("Account created successfully!");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Registration failed";
      toastNotifications.showError("Registration failed", errorMessage);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
      // Clear localStorage
      localStorage.removeItem('strandly_user');
      localStorage.removeItem('strandly_auth_timestamp');
      // Clear refresh interval
      if (refreshInterval) {
        clearInterval(refreshInterval);
        setRefreshInterval(null);
      }
      toastNotifications.showSuccess("Signed out successfully");
    }
  };

  const updateUser = (userData: Partial<User>) => {
    setUser(prev => {
      if (prev) {
        const updated = { ...prev, ...userData };
        persistUserData(updated);
        return updated;
      }
      return null;
    });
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
          // avatar: me.avatar || me.profile?.avatar, // Don't set avatar field - it expects a UUID file reference, not a URL
          isVerified: Boolean(me.verified),
          createdAt: me.date_created || new Date().toISOString(),
          lastLogin: me.last_access,
          role: me.role_key || me.role?.name,
          status: me.status,
          directusId: me.id,
          profileLoaded: true,
        };
        setUser(mapped);
        persistUserData(mapped);
      } else {
        setUser(null);
      }
    } catch (error) {
      logger.error("Error refreshing user:", error);
      setUser(null);
    }
  };

  const forgotPassword = async (email: string) => {
    try {
      await apiFetch("/api/auth/forgot-password", { 
        method: "POST", 
        body: JSON.stringify({ email }) 
      });
      toastNotifications.showSuccess("Password reset email sent!");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to send reset email";
      toastNotifications.showError("Password reset failed", errorMessage);
      throw error;
    }
  };

  const resetPassword = async (token: string, password: string) => {
    try {
      await apiFetch("/api/auth/reset-password", { 
        method: "POST", 
        body: JSON.stringify({ token, password }) 
      });
      toastNotifications.showSuccess("Password reset successfully!");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Password reset failed";
      toastNotifications.showError("Password reset failed", errorMessage);
      throw error;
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
    forgotPassword,
    resetPassword,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

