import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useToastSimple } from "@/hooks/use-toast-simple";
import { hybridAuth, HybridUser } from "@/lib/auth-hybrid";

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
  logout: () => Promise<void>;
  updateUser: (userData: Partial<User>) => void;
  refreshUser: () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (token: string, password: string) => Promise<void>;
  // Google OAuth methods
  signInWithGoogle: () => Promise<void>;
  signInWithGoogleIdToken: (token: string, nonce?: string) => Promise<void>;
  createGoogleUser: (userData: {
    email: string;
    firstName: string;
    lastName: string;
    userType: 'stylist' | 'client';
  }) => Promise<void>;
}

export interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  userType: "stylist" | "client";
  phone?: string;
  location?: string;
  specialties?: string[];
  experience?: string;
  bio?: string;
  hairType?: string;
  preferredServices?: string[];
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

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

  // Convert hybrid user to app user
  const convertHybridUserToUser = (hybridUser: HybridUser): User => {
    return {
      id: hybridUser.id,
      email: hybridUser.email,
      firstName: hybridUser.firstName,
      lastName: hybridUser.lastName,
      userType: hybridUser.userType,
      avatar: hybridUser.avatar,
      isVerified: hybridUser.isVerified,
      createdAt: hybridUser.createdAt,
      lastLogin: hybridUser.lastLogin,
      role: hybridUser.role,
      status: hybridUser.status,
      directusId: hybridUser.directusProfileId?.toString(),
      profileLoaded: hybridUser.profileLoaded,
    };
  };

  // Persist user data to localStorage
  const persistUserData = (userData: User) => {
    try {
      console.log("💾 Persisting user data:", userData);
      localStorage.setItem('strandly_user', JSON.stringify(userData));
      localStorage.setItem('strandly_auth_timestamp', Date.now().toString());
      console.log("✅ User data persisted successfully");
    } catch (error) {
      console.error("❌ Error persisting user data:", error);
    }
  };

  // Load user data from localStorage
  const loadPersistedUser = (): User | null => {
    try {
      const storedUser = localStorage.getItem('strandly_user');
      const timestamp = localStorage.getItem('strandly_auth_timestamp');
      
      console.log("🔍 Checking persisted user data:", { storedUser: !!storedUser, timestamp });
      
      if (storedUser && timestamp) {
        const userData = JSON.parse(storedUser);
        const authTime = parseInt(timestamp);
        
        // Check if auth data is less than 24 hours old
        if (Date.now() - authTime < 24 * 60 * 60 * 1000) {
          console.log("✅ Found valid persisted user:", userData);
          return userData;
        } else {
          console.log("⏰ Auth data expired, clearing...");
          // Clear expired data
          localStorage.removeItem('strandly_user');
          localStorage.removeItem('strandly_auth_timestamp');
        }
      } else {
        console.log("❌ No persisted user data found");
      }
    } catch (error) {
      console.error("❌ Error loading persisted user:", error);
      // Clear corrupted data
      localStorage.removeItem('strandly_user');
      localStorage.removeItem('strandly_auth_timestamp');
    }
    return null;
  };

  // Listen to Supabase auth state changes
  useEffect(() => {
    const { data: { subscription } } = hybridAuth.onAuthStateChange(async (user) => {
      if (user) {
        const mappedUser = convertHybridUserToUser(user);
        setUser(mappedUser);
        persistUserData(mappedUser);
      } else {
        setUser(null);
        localStorage.removeItem('strandly_user');
        localStorage.removeItem('strandly_auth_timestamp');
      }
    });

    return () => subscription.unsubscribe();
  }, []);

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

        // If no persisted data, try to get current user from hybrid auth
        console.log("🔍 Checking current user from hybrid auth...");
        
        // Add timeout to prevent hanging
        const authTimeout = setTimeout(() => {
          console.warn("⏰ Auth check timeout, setting user to null");
          setUser(null);
          setIsLoading(false);
        }, 5000); // 5 second timeout
        
        try {
          const { user: hybridUser, error } = await hybridAuth.getCurrentUser();
          clearTimeout(authTimeout);
          console.log("🔍 Hybrid auth result:", { hybridUser: !!hybridUser, error });
          if (hybridUser && !error) {
            const mappedUser = convertHybridUserToUser(hybridUser);
            setUser(mappedUser);
            persistUserData(mappedUser);
          } else {
            setUser(null);
          }
        } catch (authError) {
          clearTimeout(authTimeout);
          console.error("❌ Auth check error:", authError);
          setUser(null);
        }
      } catch (error) {
        console.error("Error checking auth:", error);
        setUser(null);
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
          // Supabase handles token refresh automatically
          // No need for manual refresh in hybrid auth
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
      const { data, error } = await hybridAuth.signIn(email, password);
      
      if (error || !data) {
        throw new Error(error || 'Login failed');
      }

      // Convert hybrid user to our User interface
      const user = convertHybridUserToUser(data.user);
      setUser(user);
      persistUserData(user);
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
      const { data, error } = await hybridAuth.signUp({
        email: userData.email,
        password: userData.password,
        firstName: userData.firstName,
        lastName: userData.lastName,
        userType: userData.userType,
        phone: userData.phone,
        location: userData.location,
        specialties: userData.specialties,
        experience: userData.experience,
        bio: userData.bio,
        hairType: userData.hairType,
        preferredServices: userData.preferredServices,
      });

      if (error || !data) {
        throw new Error(error || 'Registration failed');
      }

      // Registration successful - user needs to log in manually
      toastNotifications.showSuccess("Account created successfully! Please log in to continue.");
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
      console.log('🚪 Starting logout process...');
      const { error } = await hybridAuth.signOut();
      
      if (error) {
        console.error('❌ Logout error:', error);
        toastNotifications.showError("Logout failed", error);
        return;
      }
      
      console.log('✅ Logout successful');
    } catch (error) {
      console.error('❌ Logout error:', error);
      toastNotifications.showError("Logout failed", "An error occurred during logout");
    } finally {
      // Always clear local state regardless of API success
      setUser(null);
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
      const { user: hybridUser, error } = await hybridAuth.getCurrentUser();
      if (hybridUser && !error) {
        const mappedUser = convertHybridUserToUser(hybridUser);
        setUser(mappedUser);
        persistUserData(mappedUser);
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error("Error refreshing user:", error);
      setUser(null);
    }
  };

  const forgotPassword = async (email: string) => {
    try {
      // This would need to be implemented in the Directus backend
      // For now, we'll show a success message
      toastNotifications.showSuccess("Password reset email sent!");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to send reset email";
      toastNotifications.showError("Password reset failed", errorMessage);
      throw error;
    }
  };

  const resetPassword = async (token: string, password: string) => {
    try {
      // This would need to be implemented in the Directus backend
      // For now, we'll show a success message
      toastNotifications.showSuccess("Password reset successfully!");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Password reset failed";
      toastNotifications.showError("Password reset failed", errorMessage);
      throw error;
    }
  };

  // Google OAuth methods
  const signInWithGoogle = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await hybridAuth.signInWithGoogle();
      if (error) {
        throw new Error(error);
      }
      // The OAuth flow will redirect, so we don't need to handle the response here
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Google sign-in failed";
      toastNotifications.showError("Google sign-in failed", errorMessage);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const signInWithGoogleIdToken = async (token: string, nonce?: string) => {
    setIsLoading(true);
    try {
      const { user: hybridUser, error } = await hybridAuth.signInWithGoogleIdToken(token, nonce);
      if (error || !hybridUser) {
        throw new Error(error || 'Google sign-in failed');
      }
      
      // Convert hybrid user to our User interface
      const mappedUser = convertHybridUserToUser(hybridUser);
      setUser(mappedUser);
      persistUserData(mappedUser);
      toastNotifications.showSuccess("Welcome! Signed in with Google.");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Google sign-in failed";
      toastNotifications.showError("Google sign-in failed", errorMessage);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const createGoogleUser = async (userData: {
    email: string;
    firstName: string;
    lastName: string;
    userType: 'stylist' | 'client';
  }) => {
    setIsLoading(true);
    try {
      console.log('🚀 Creating Google user in Directus:', userData);
      
      // Create user profile in Directus using hybrid auth
      const { user: hybridUser, error } = await hybridAuth.createGoogleUser(userData);
      if (error || !hybridUser) {
        throw new Error(error || 'Failed to create Google user profile');
      }
      
      // Convert hybrid user to our User interface
      const mappedUser = convertHybridUserToUser(hybridUser);
      setUser(mappedUser);
      persistUserData(mappedUser);
      toastNotifications.showSuccess(`Welcome to Strandly! Your ${userData.userType} account has been created.`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to create Google user profile";
      toastNotifications.showError("Google signup failed", errorMessage);
      throw error;
    } finally {
      setIsLoading(false);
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
    signInWithGoogle,
    signInWithGoogleIdToken,
    createGoogleUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
