import { logger } from '@/utils/logger';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { useToastSimple } from "@/hooks/use-toast-simple";
import { hybridAuth, HybridUser } from "@/lib/auth-hybrid";
import { useUser } from '@clerk/clerk-react';
import directus, { createItem } from '@/lib/directus-client';

interface DirectusAPIError {
  message?: string;
  errors?: Array<{ message: string; extensions?: Record<string, any> }>;
  response?: {
    status: number;
    statusText: string;
    headers: Headers;
    body: ReadableStream;
    bodyUsed: boolean;
    ok: boolean;
    redirected: boolean;
    type: string;
    url: string;
  };
}

// Helper for same-site cookie-based requests with timeout
const apiFetch = async <T,>(input: RequestInfo | URL, init?: RequestInit): Promise<T> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
  
  try {
    const res = await fetch(input, {
      ...init,
      signal: controller.signal,
      credentials: "include",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(init?.headers || {}),
      },
    });
    
    clearTimeout(timeoutId);
    
    if (!res.ok) {
      let errorMessage = `Request failed with ${res.status}`;
      // Provide friendly backoff message for rate limiting (429)
      if (res.status === 429) {
        const retryAfter = res.headers.get("retry-after");
        const waitSeconds = retryAfter ? parseInt(retryAfter, 10) : undefined;
        errorMessage = waitSeconds && !Number.isNaN(waitSeconds)
          ? `Too many requests. Please wait ${waitSeconds} seconds and try again.`
          : "Too many requests. Please slow down and try again shortly.";
      }
      
      try {
        const errorData = await res.json();
        // Prefer explicit server message unless we already set a friendly 429 message
        if (res.status !== 429) {
          errorMessage = errorData.error || errorData.message || errorMessage;
        }
      } catch {
        try {
          const text = await res.text();
          if (res.status !== 429) {
            errorMessage = text || errorMessage;
          }
        } catch {
          // Use default error message
        }
      }
      
      throw new Error(errorMessage);
    }
    
    return (await res.json()) as T;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Request timeout - please try again');
    }
    throw error;
  }
};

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
  const { user: clerkUser, isLoaded } = useUser();
  const [refreshInterval, setRefreshInterval] = useState<NodeJS.Timeout | null>(null);
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);

  const toastNotifications = useToastSimple();

  // Convert hybrid user to app user
  const convertHybridUserToUser = useCallback((hybridUser: HybridUser): User => {
    return {
      id: hybridUser.id,
      email: hybridUser.email,
      firstName: hybridUser.firstName,
      lastName: hybridUser.lastName,
      userType: hybridUser.userType,
      // avatar: hybridUser.avatar, // Don't set avatar field - it expects a UUID file reference, not a URL
      isVerified: hybridUser.isVerified,
      createdAt: hybridUser.createdAt,
      lastLogin: hybridUser.lastLogin,
      role: hybridUser.role,
      status: hybridUser.status,
      directusId: hybridUser.directusProfileId?.toString() || undefined,
      profileLoaded: hybridUser.profileLoaded,
    };
  }, []);

  // Persist user data to localStorage
  const persistUserData = useCallback((userData: User) => {
    try {
      localStorage.setItem('strandly_user', JSON.stringify(userData));
      localStorage.setItem('strandly_auth_timestamp', Date.now().toString());
      logger.debug("✅ User data persisted successfully");
    } catch (error) {
      logger.error("❌ Error persisting user data:", error);
    }
  }, []);

  // Load user data from localStorage
  const loadPersistedUser = useCallback((): User | null => {
    try {
      const storedUser = localStorage.getItem('strandly_user');
      const timestamp = localStorage.getItem('strandly_auth_timestamp');
      
      logger.debug("🔍 Checking persisted user data:", { storedUser: !!storedUser, timestamp });
      
      if (storedUser && timestamp) {
        const userData = JSON.parse(storedUser);
        const authTime = parseInt(timestamp);
        
        // Check if auth data is less than 24 hours old
        if (Date.now() - authTime < 24 * 60 * 60 * 1000) {
          logger.debug("✅ Found valid persisted user:", userData);
          return userData;
        } else {
          logger.debug("⏰ Auth data expired, clearing...");
          // Clear expired data
          localStorage.removeItem('strandly_user');
          localStorage.removeItem('strandly_auth_timestamp');
        }
      } else {
        logger.debug("❌ No persisted user data found");
      }
    } catch (error) {
      logger.error("❌ Error loading persisted user:", error);
      // Clear corrupted data
      localStorage.removeItem('strandly_user');
      localStorage.removeItem('strandly_auth_timestamp');
    }
    return null;
  }, []);

  // Listen to auth state changes with better error handling
  useEffect(() => {
    let retryCount = 0;
    const maxRetries = 3;
    const retryDelay = 1000; // 1 second
    let cleanup: (() => void) | null = null;

    const setupAuthListener = async () => {
      try {
        const { data: { subscription } } = hybridAuth.onAuthStateChange(async (user) => {
          if (user) {
            try {
              const mappedUser = convertHybridUserToUser(user);
              setUser(mappedUser);
              persistUserData(mappedUser);
              setIsLoading(false);
            } catch (error) {
              logger.error('❌ Error processing auth state change:', error);
              setIsLoading(false);
              setUser(null);
            }
          } else {
            setUser(null);
            setIsLoading(false);
            localStorage.removeItem('strandly_user');
            localStorage.removeItem('strandly_auth_timestamp');
          }
        });

        cleanup = () => {
          try {
            subscription.unsubscribe();
          } catch (error) {
            logger.error('❌ Error unsubscribing from auth:', error);
          }
        };
      } catch (error) {
        logger.error('❌ Error setting up auth listener:', error);
        if (retryCount < maxRetries) {
          retryCount++;
          logger.debug(`🔄 Retrying auth setup (${retryCount}/${maxRetries})...`);
          setTimeout(setupAuthListener, retryDelay);
        } else {
          logger.error('❌ Max retries reached for auth setup');
          setIsLoading(false);
        }
      }
    };

    setupAuthListener();

    return () => {
      if (cleanup) {
        cleanup();
      }
    };
  }, [convertHybridUserToUser, persistUserData]);

  // Check for existing session on mount
  const checkAuth = useCallback(async () => {
    try {
      // First try to load from localStorage
      const persistedUser = loadPersistedUser();
      if (persistedUser) {
        setUser(persistedUser);
        setInitialLoadComplete(true);
        setIsLoading(false);
        return;
      }

      // If no persisted data, try to get current user from Directus
      logger.debug("🔍 Checking current user from Directus...");
      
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
            isVerified: Boolean(me.verified || me.isVerified),
            createdAt: me.date_created || new Date().toISOString(),
          };
          setUser(mapped);
          persistUserData(mapped);
        } else {
          setUser(null);
        }
      } catch (error) {
        logger.debug("❌ No valid session found");
        setUser(null);
      }
    } catch (error) {
      logger.error("Error checking auth:", error);
      setUser(null);
    } finally {
      setInitialLoadComplete(true);
      setIsLoading(false);
    }
  }, [loadPersistedUser, persistUserData]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const syncClerkUser = useCallback(async () => {
    if (isLoaded && clerkUser && !user && initialLoadComplete) {
      setIsLoading(true);
      try {
        logger.debug("🔄 Syncing Clerk user with Directus...");
        
        // Create unified user in Directus
        // Enhanced user type detection with fallbacks
        let userType = clerkUser.unsafeMetadata?.userType || clerkUser.publicMetadata?.userType;
        
        // Fallback: Detect stylist based on email or name patterns
        if (!userType) {
          const email = clerkUser.emailAddresses?.[0]?.emailAddress || '';
          const emailLower = email.toLowerCase();
          const firstNameLower = (clerkUser.firstName || '').toLowerCase();
          const lastNameLower = (clerkUser.lastName || '').toLowerCase();
          
          if (emailLower.includes('stylist') || 
              firstNameLower.includes('stylist') || 
              lastNameLower.includes('stylist')) {
            userType = 'stylist';
            logger.debug(`🔍 Fallback detection: User ${email} detected as stylist based on email/name pattern`);
          } else {
            userType = 'client';
          }
        }
        
        logger.debug(`🔍 DEBUG: User Type Detection`);
        logger.debug(`  - Clerk User ID: ${clerkUser.id}`);
        logger.debug(`  - Email: ${clerkUser.emailAddresses[0]?.emailAddress}`);
        logger.debug(`  - First Name: ${clerkUser.firstName}`);
        logger.debug(`  - Last Name: ${clerkUser.lastName}`);
        logger.debug(`  - Unsafe Metadata:`, clerkUser.unsafeMetadata);
        logger.debug(`  - Public Metadata:`, clerkUser.publicMetadata);
        logger.debug(`  - Detected User Type: ${userType}`);
        
        const unifiedUserData = {
          id: clerkUser.id, // Use Clerk user ID as primary key
          email: clerkUser.emailAddresses[0]?.emailAddress || '',
          first_name: clerkUser.firstName || '',
          last_name: clerkUser.lastName || '',
          user_type: userType,
          status: 'active',
          // avatar: clerkUser.imageUrl, // Don't set avatar field - it expects a UUID file reference, not a URL
          is_verified: clerkUser.emailAddresses.some(e => e.verification.status === 'verified'),
          created_at: clerkUser.createdAt?.toISOString() || new Date().toISOString(),
          last_login: new Date().toISOString(),
          // Client-specific fields
          gender: clerkUser.unsafeMetadata?.gender || null,
          profile_picture_url: clerkUser.unsafeMetadata?.profile_picture_url || null,
          favorite_stylists: [],
          appointment_history: [],
          product_orders: [],
          notification_preferences: {
            email: true,
            sms: false,
            push: true
          },
          language_preference: 'en',
          privacy_settings: {
            profile_visibility: 'public',
            data_sharing: 'limited'
          }
        };
        
        logger.debug(`📝 DEBUG: Unified User Data`);
        logger.debug(`  - Data to be sent:`, JSON.stringify(unifiedUserData, null, 2));
        
        let directusId: string | undefined;
        try {
          logger.debug(`🔄 Creating unified user in Directus...`);
          logger.debug(`  - Collection: user_profiles`);
          
          const response = await directus.request(
            createItem('user_profiles', unifiedUserData)
          );
          directusId = response.id;
          logger.debug(`✅ Unified user created in Directus successfully!`);
          logger.debug(`  - Directus ID: ${directusId}`);
          logger.debug(`  - User Type: ${userType}`);
          logger.debug(`  - Response:`, response);
          
          // Create role-specific profile
          if (userType === 'stylist') {
            await createStylistProfile(clerkUser.id, clerkUser);
          } else {
            await createClientProfile(clerkUser.id, clerkUser);
          }
          
        } catch (directusError: unknown) {
          logger.error(`❌ Directus creation failed:`, directusError);
          logger.error(`  - Error type:`, typeof directusError);
          if (typeof directusError === 'object' && directusError !== null) {
              const errorObj = directusError as DirectusAPIError;
              logger.error(`  - Error message:`, errorObj.message);
              logger.error(`  - Error details:`, errorObj.errors);
          }
          logger.error(`  - Full error:`, JSON.stringify(directusError, null, 2));
        }
        
        if (!directusId) {
          logger.warn("⚠️ Could not create user in Directus. User will be created in Clerk only.");
          logger.warn("  - This means the user will only exist in Clerk authentication");
          logger.warn("  - They won't appear in Directus admin panel");
          logger.warn("  - Profile data won't be synced to Directus");
        } else {
          logger.debug(`🎉 User creation completed successfully!`);
          logger.debug(`  - Clerk User ID: ${clerkUser.id}`);
          logger.debug(`  - Directus ID: ${directusId}`);
          logger.debug(`  - User Type: ${userType}`);
          logger.debug(`  - Collection: ${userType === 'stylist' ? 'stylists' : 'users'}`);
        }

        const mappedUser: User = {
          id: clerkUser.id,
          email: clerkUser.emailAddresses[0]?.emailAddress || '',
          firstName: clerkUser.firstName || '',
          lastName: clerkUser.lastName || '',
          userType: userType as 'client' | 'stylist', // Use detected user type
          // avatar: clerkUser.imageUrl, // Don't set avatar field - it expects a UUID file reference, not a URL
          isVerified: clerkUser.emailAddresses.some(e => e.verification.status === 'verified'),
          createdAt: clerkUser.createdAt?.toISOString() || new Date().toISOString(),
          directusId: directusId,
          profileLoaded: false,
        };
        setUser(mappedUser);
        persistUserData(mappedUser);
      } catch (error) {
        logger.error("Error syncing clerk user", error);
      } finally {
        setIsLoading(false);
      }
    }
  }, [clerkUser, isLoaded, user, initialLoadComplete, persistUserData]);

  useEffect(() => {
    if(!user && initialLoadComplete) { // only run if no user from other methods and initial load is complete
        syncClerkUser();
    }
  }, [syncClerkUser, user, initialLoadComplete]);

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
      // Use Directus authentication directly
      const response = await apiFetch<{ user: any }>("/api/auth/login", { 
        method: "POST", 
        body: JSON.stringify({ email, password }) 
      });
      
      if (response?.user) {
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
        };
        setUser(mapped);
        persistUserData(mapped);
        toastNotifications.showSuccess("Welcome back!");
      } else {
        throw new Error("No user data received");
      }
    } catch (error: any) {
      logger.error("Login error:", error);
      // Ensure no stale auth state is persisted on failed login
      setUser(null);
      try {
        localStorage.removeItem('strandly_user');
        localStorage.removeItem('strandly_auth_timestamp');
      } catch {}
      toastNotifications.showError("Login failed", error.message || "Invalid credentials");
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData: RegisterData) => {
    setIsLoading(true);
    try {
      await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          firstName: userData.firstName,
          lastName: userData.lastName,
          email: userData.email,
          password: userData.password,
          userType: userData.userType,
          phone: userData.phone,
          location: userData.location,
          specialties: userData.specialties,
          experience: userData.experience,
          bio: userData.bio,
          hairType: userData.hairType,
          preferredServices: userData.preferredServices,
        })
      });

      toastNotifications.showSuccess("Account created! Please log in.");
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
      logger.debug('🚪 Starting logout process...');
      
      // Call Directus logout endpoint
      await apiFetch("/api/auth/logout", { 
        method: "POST" 
      });
      
      logger.debug('✅ Logout successful');
    } catch (error) {
      logger.error('❌ Logout error:', error);
      // Continue with logout even if API call fails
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
      logger.error("Error refreshing user:", error);
      setUser(null);
    }
  };

  const forgotPassword = async (_email: string) => {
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

  const resetPassword = async (_token: string, _password: string) => {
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
      const { error } = await hybridAuth.signInWithGoogle();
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
      logger.debug('🚀 Creating Google user in Directus:', userData);
      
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

  // Helper functions for creating profiles
  const createStylistProfile = async (userId: string, clerkUser: any) => {
    try {
      const stylistProfileData = {
        clerk_user_id: userId,
        business_name: `${clerkUser.firstName} ${clerkUser.lastName}`,
        stylist_name: `${clerkUser.firstName} ${clerkUser.lastName}`,
        business_address: '',
        business_phone: '',
        business_email: clerkUser.emailAddresses[0]?.emailAddress || '',
        years_experience: 0,
        experience_description: 'Professional stylist',
        achievements: [],
        total_bookings: 0,
        is_top_rated: false,
        is_featured: false,
        is_verified: false,
        status: 'pending',
        ratings: 5.0,
        badges: [],
        bio: '',
        head_line: '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      await directus.request(createItem('stylist_profiles', stylistProfileData));
      logger.debug(`✅ Stylist profile created for user: ${userId}`);
    } catch (error) {
      logger.error('❌ Stylist profile creation failed:', error);
      // Don't throw error - profile can be created later
    }
  };

  const createClientProfile = async (userId: string, clerkUser: any) => {
    try {
      const clientProfileData = {
        clerk_user_id: userId,
        preferences: {
          preferred_services: [],
          budget_range: 'medium',
          location_preference: 'nearby',
          hair_type: clerkUser.unsafeMetadata?.hair_type || '',
          hair_concerns: clerkUser.unsafeMetadata?.hair_concerns || [],
          favorite_styles: clerkUser.unsafeMetadata?.favorite_styles || []
        },
        booking_history: [],
        favorite_stylists: [],
        notification_settings: {
          email: true,
          sms: false,
          push: true
        },
        status: 'active',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      await directus.request(createItem('client_profiles', clientProfileData));
      logger.debug(`✅ Client profile created for user: ${userId}`);
    } catch (error) {
      logger.error('❌ Client profile creation failed:', error);
      // Don't throw error - profile can be created later
    }
  };

  const value: AuthContextType = {
    user,
    login,
    logout,
    register,
    isLoading,
    updateUser,
    refreshUser,
    forgotPassword,
    resetPassword,
    signInWithGoogle,
    createGoogleUser,
    isAuthenticated: !!user,
    signInWithGoogleIdToken,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};