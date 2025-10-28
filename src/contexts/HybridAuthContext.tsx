import { logger } from '@/utils/logger';

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import { User as SupabaseUser } from "@supabase/supabase-js";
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
  // Supabase specific
  supabaseId: string;
  // Directus profile data will be loaded separately
  profileLoaded?: boolean;
}

export interface HybridAuthContextType {
  user: User | null;
  supabaseUser: SupabaseUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  // Supabase Auth methods
  signUp: (email: string, password: string, metadata?: any) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithFacebook: () => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  // Profile management (Directus)
  updateProfile: (profileData: Partial<User>) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const HybridAuthContext = createContext<HybridAuthContextType | undefined>(undefined);

export const useHybridAuth = () => {
  const context = useContext(HybridAuthContext);
  if (context === undefined) {
    throw new Error("useHybridAuth must be used within a HybridAuthProvider");
  }
  return context;
};

interface HybridAuthProviderProps {
  children: ReactNode;
}

export const HybridAuthProvider: React.FC<HybridAuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [supabaseUser, setSupabaseUser] = useState<SupabaseUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const showLoginError = (message: string) => {
    logger.error('Login error:', message);
    // You can add toast notification here if needed
  };

  const loadDirectusProfile = async (userId: string, email: string) => {
    // Placeholder implementation
    logger.debug('Loading Directus profile for:', userId, email);
    return null;
  };

  
  const toastNotifications = useToastSimple();

  // Load user profile from Supabase session
  const loadUserProfile = async (supabaseUser: SupabaseUser) => {
    try {
      // Create a basic user profile from Supabase user data
      const userProfile: User = {
        id: supabaseUser.id,
        email: supabaseUser.email || "",
        firstName: supabaseUser.user_metadata?.first_name || supabaseUser.user_metadata?.full_name?.split(' ')[0] || "",
        lastName: supabaseUser.user_metadata?.last_name || supabaseUser.user_metadata?.full_name?.split(' ').slice(1).join(' ') || "",
        userType: supabaseUser.user_metadata?.user_type || "client",
        isVerified: supabaseUser.email_confirmed_at ? true : false,
        supabaseId: supabaseUser.id,
        createdAt: supabaseUser.created_at,
        profileLoaded: true,
      };
      
      setUser(userProfile);
      
      // Save to localStorage for persistence
      localStorage.setItem('user', JSON.stringify(userProfile));
      localStorage.setItem('supabase.auth.token', JSON.stringify({
        access_token: 'mock-token', // This will be replaced by actual Supabase session
        refresh_token: 'mock-refresh-token',
        expires_at: Date.now() + 3600000, // 1 hour from now
        token_type: 'bearer',
        user: userProfile
      }));
      
      return userProfile;
    } catch (error) {
      logger.error("Error loading user profile:", error);
      throw error;
    }
  };

  // Initialize auth state from Supabase and localStorage
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        // First check localStorage for existing auth state
        const storedUser = localStorage.getItem('user');
        const storedAuthToken = localStorage.getItem('supabase.auth.token');
        
        if (storedUser && storedAuthToken) {
          try {
            const userData = JSON.parse(storedUser);
            const authData = JSON.parse(storedAuthToken);
            
            // Check if token is still valid
            if (authData.expires_at && authData.expires_at > Date.now()) {
              setUser(userData);
              setSupabaseUser(authData.user || userData);
              setIsLoading(false);
              return;
            } else {
              // Token expired, clear localStorage
              localStorage.removeItem('user');
              localStorage.removeItem('supabase.auth.token');
            }
          } catch (error) {
            logger.error("Error parsing stored auth data:", error);
            // Clear invalid data
            localStorage.removeItem('user');
            localStorage.removeItem('supabase.auth.token');
          }
        }
        
        // If no valid localStorage data, check Supabase session
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session?.user) {
          setSupabaseUser(session.user);
          await loadUserProfile(session.user);
        }
      } catch (error) {
        logger.error("Error initializing auth:", error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();

        // Listen for auth changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
          async (event, session) => {
            if (session?.user) {
              setSupabaseUser(session.user);
              if (event === 'SIGNED_IN') {
                await loadUserProfile(session.user);
              }
            } else {
              setSupabaseUser(null);
              setUser(null);
              // Clear localStorage on sign out
              localStorage.removeItem('user');
              localStorage.removeItem('supabase.auth.token');
            }
            
            setIsLoading(false);
          }
        );

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, metadata?: any) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: metadata,
        },
      });

      if (error) throw error;

      if (data.user) {
        toastNotifications.showSuccess("Account created successfully! Welcome to Strandly.");
        // Load user profile immediately
        await loadUserProfile(data.user);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Sign up failed";
      toastNotifications.showError("Sign up failed", errorMessage);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      if (data.user) {
        toastNotifications.showSuccess("Welcome back!");
        // Load user profile immediately
        await loadUserProfile(data.user);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Sign in failed";
      toastNotifications.showError("Sign in failed", errorMessage);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const signInWithGoogle = async () => {
    setIsLoading(true);
    try {
      const { data: _data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`
        }
      });

      if (error) throw error;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Google sign in failed";
      showLoginError(errorMessage);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const signInWithFacebook = async () => {
    setIsLoading(true);
    try {
      const { data: _data, error } = await supabase.auth.signInWithOAuth({
        provider: 'facebook',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`
        }
      });

      if (error) throw error;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Facebook sign in failed";
      showLoginError(errorMessage);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      
      toastNotifications.showSuccess("Signed out successfully");
    } catch (error) {
      logger.error("Sign out error:", error);
      toastNotifications.showError("Failed to sign out");
    }
  };

  const resetPassword = async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) throw error;
    } catch (error) {
      throw error;
    }
  };

  const updatePassword = async (password: string) => {
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
    } catch (error) {
      throw error;
    }
  };

  const updateProfile = async (profileData: Partial<User>) => {
    if (!user) throw new Error("No user logged in");
    
    try {
      // Update local state immediately
      setUser(prev => prev ? { ...prev, ...profileData } : null);
      
      // Sync with Directus will be implemented here
      // For now, just update local state
    } catch (error) {
      throw error;
    }
  };

  const refreshProfile = async () => {
    if (!supabaseUser) throw new Error("No authenticated user");
    
    try {
      await loadDirectusProfile(supabaseUser.id, supabaseUser.email || "");
    } catch (error) {
      throw error;
    }
  };

  const value: HybridAuthContextType = {
    user,
    supabaseUser,
    isLoading,
    isAuthenticated: !!user && !!supabaseUser,
    signUp,
    signIn,
    signInWithGoogle,
    signInWithFacebook,
    signOut,
    resetPassword,
    updatePassword,
    updateProfile,
    refreshProfile,
  };

  return (
    <HybridAuthContext.Provider value={value}>
      {children}
    </HybridAuthContext.Provider>
  );
};
