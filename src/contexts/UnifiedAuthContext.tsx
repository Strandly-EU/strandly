import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { supabaseAuth, SupabaseUser } from '@/lib/auth-supabase'
import { directusAuth, DirectusUser } from '@/lib/auth-directus'
import { simpleDirectusApi } from '@/lib/simple-directus-api';
import { useAuth, useUser } from '@clerk/clerk-react';
import { UnifiedSyncService } from '@/lib/unified-sync-service';

import { type StylistWithProfileData } from '@/lib/simple-directus-api';

// Unified user interface
export interface UnifiedUser {
  id: string
  email: string
  firstName: string
  lastName: string
  avatar?: string
  provider: 'supabase' | 'directus'
  createdAt: string
  lastLogin?: string
  isVerified: boolean
  role?: string
  user_type?: 'client' | 'stylist'
  phone_number?: string;
  stylistProfile?: StylistWithProfileData['stylist'];
  profile?: StylistWithProfileData['profile'];
  directusId?: string;
}

// Auth context type
export interface UnifiedAuthContextType {
  user: UnifiedUser | null
  isLoading: boolean
  isAuthenticated: boolean
  provider: 'supabase' | 'directus' | null
  error: string | null
  refetchUser: () => void;
  
  // Auth methods
  signUp: (email: string, password: string, userData?: { firstName?: string; lastName?: string }) => Promise<{ success: boolean; error?: string }>
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  signInWithMagicLink: (email: string) => Promise<{ success: boolean; error?: string }>
  signOut: () => Promise<{ success: boolean; error?: string }>
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string }>
  updateProfile: (updates: { firstName?: string; lastName?: string; avatar?: string }) => Promise<{ success: boolean; error?: string }>
  
  // Provider switching
  switchProvider: (provider: 'supabase' | 'directus') => void
  clearError: () => void
}

const UnifiedAuthContext = createContext<UnifiedAuthContextType | undefined>(undefined)

// Provider component
export const UnifiedAuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UnifiedUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [provider, setProvider] = useState<'supabase' | 'directus' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { userId } = useAuth(); // Use Clerk's useAuth hook
  const { user: clerkUser } = useUser(); // Use Clerk's useUser hook
  // const { setActive } = useClerk(); // Get Clerk's setActive method

  // Helper function to convert Supabase user to unified format
  const convertSupabaseUser = (supabaseUser: SupabaseUser): UnifiedUser => ({
    id: supabaseUser.id,
    email: supabaseUser.email || '',
    firstName: supabaseUser.user_metadata?.first_name || '',
    lastName: supabaseUser.user_metadata?.last_name || '',
    avatar: supabaseUser.user_metadata?.avatar_url,
    provider: 'supabase',
    createdAt: supabaseUser.created_at || new Date().toISOString(),
    isVerified: !!supabaseUser.email,
    role: 'user',
    phone_number: supabaseUser.phone
  })

  // Helper function to convert Directus user to unified format
  const convertDirectusUser = (directusUser: DirectusUser, stylistData?: StylistWithProfileData): UnifiedUser => ({
    id: directusUser.id,
    email: directusUser.email,
    firstName: directusUser.first_name || '',
    lastName: directusUser.last_name || '',
    avatar: directusUser.avatar,
    provider: 'directus',
    createdAt: directusUser.date_created || new Date().toISOString(),
    isVerified: directusUser.status === 'active',
    role: directusUser.role,
    user_type: directusUser.user_type,
    phone_number: directusUser.phone_number,
    stylistProfile: stylistData?.stylist,
    profile: stylistData?.profile,
  })

  const checkAuth = async (retryCount = 0) => {
    setIsLoading(true)
    setError(null)

    try {
      if (userId && clerkUser) {
        console.log('🔍 Checking auth for userId:', userId, 'type:', typeof userId);
        console.log('🔍 Clerk user metadata:', clerkUser.unsafeMetadata, clerkUser.publicMetadata);
        console.log('🔍 Clerk user ID:', clerkUser.id, 'type:', typeof clerkUser.id);
        
        // Validate user ID
        if (!userId || userId === 'NaN' || userId === 'undefined') {
          throw new Error(`Invalid user ID from Clerk: ${userId}`);
        }
        
        // Check if user exists in Directus
        const existingUser = await UnifiedSyncService.getUserByClerkId(userId);
        
        if (!existingUser) {
          console.log('⚠️ User not found in Directus, creating...');
          
          // Get user type from multiple sources
          const userType: 'client' | 'stylist' = (clerkUser.unsafeMetadata?.userType as 'client' | 'stylist') || 
                         (clerkUser.publicMetadata?.userType as 'client' | 'stylist') || 
                         (localStorage.getItem('user_type') as 'client' | 'stylist') || 
                         'client';
          
          // Create user in Directus
          const { success, error: syncError } = await UnifiedSyncService.createUser(clerkUser, userType);
          
          if (!success) {
            throw new Error(syncError || 'Failed to create user in Directus');
          }
          
          // Refetch user after creation
          return checkAuth(retryCount + 1);
        }
        
        // Get user type from multiple sources with priority order
        const clerkUnsafeType = clerkUser.unsafeMetadata?.userType;
        const clerkPublicType = clerkUser.publicMetadata?.userType;
        const directusType = existingUser.user_type;
        const localStorageType = localStorage.getItem('user_type') as 'client' | 'stylist' | null;
        
        // Priority: localStorage (most recent) > Clerk unsafe > Clerk public > Directus
        let userType: 'client' | 'stylist' = localStorageType || (clerkUnsafeType as 'client' | 'stylist') || (clerkPublicType as 'client' | 'stylist') || (directusType as 'client' | 'stylist') || 'client';
        
        console.log('🔍 User type priority check:', { 
          localStorage: localStorageType,
          clerkUnsafe: clerkUnsafeType,
          clerkPublic: clerkPublicType,
          directus: directusType,
          final: userType
        });
        
        // If no user type found, try to determine from context
        if (!userType) {
          console.log('⚠️ No user type found, checking context clues...');
          const hasStylistData = localStorage.getItem('stylistDataSynced') || localStorage.getItem('stylistOnboardingData');
          if (hasStylistData) {
            console.log('🎯 Found stylist data in localStorage, setting user type to stylist');
            localStorage.setItem('user_type', 'stylist');
            userType = 'stylist';
            console.log('✅ User type determined from context:', userType);
          } else {
            console.log('👤 No stylist data found, defaulting to client');
            localStorage.setItem('user_type', 'client');
            userType = 'client';
            console.log('✅ User type determined from context:', userType);
          }
        }
        
        // Update the user with the determined user type if needed
        if (existingUser.user_type !== userType) {
          console.log('🔄 Updating user type in Directus:', { from: existingUser.user_type, to: userType });
          await UnifiedSyncService.updateUser(userId, { user_type: userType });
          // Update the existingUser object to reflect the change
          existingUser.user_type = userType;
        }
        
        // Get stylist data if needed
        if (userType === 'stylist') {
          const stylists = await simpleDirectusApi.getStylists();
          const currentStylist = stylists.find(s => s.stylist.clerk_user_id === userId);
          if (!currentStylist) {
            console.log('⚠️ No stylist profile found, creating...');
            await UnifiedSyncService.createStylistProfile(userId, clerkUser);
            return checkAuth(retryCount + 1);
          }
          const unifiedUser = convertDirectusUser(existingUser, currentStylist);
          // Ensure user_type is set correctly
          unifiedUser.user_type = userType;
          console.log('✅ Setting stylist user:', unifiedUser);
          setUser(unifiedUser);
        } else {
          const unifiedUser = convertDirectusUser(existingUser);
          // Ensure user_type is set correctly
          unifiedUser.user_type = userType;
          console.log('✅ Setting client user:', unifiedUser);
          setUser(unifiedUser);
        }
        
        setProvider('directus');
        setIsLoading(false);
        return;
      }

      // No authenticated user found
      setUser(null)
      setProvider(null)
    } catch (err) {
      console.error('❌ Auth check failed:', err);
      setError('Failed to check authentication status')
      setUser(null)
      setProvider(null)
    } finally {
      setIsLoading(false)
    }
  }

  // Check authentication status on mount
  useEffect(() => {
    checkAuth()
  }, [])

  // Set up auth state listeners
  useEffect(() => {
    if (provider === 'supabase') {
      const { data: { subscription } } = supabaseAuth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          setUser(convertSupabaseUser(session.user))
        } else if (event === 'SIGNED_OUT') {
          setUser(null)
        }
      })

      return () => subscription.unsubscribe()
    } else if (provider === 'directus') {
      // Assuming Directus auth state changes are handled by checkAuth on mount/refetch
      // For Clerk, we need a specific listener if it's not covered by directusAuth
      // Clerk's auth state changes are usually handled by the ClerkProvider itself
      // and trigger re-renders that would cause checkAuth to run if dependencies change.
      // However, to be explicit, we can add a listener here if directusAuth doesn't cover it.
      // For now, rely on checkAuth being called on mount and refetch.
    }
  }, [provider])

  // Listen for Clerk auth state changes
  useEffect(() => {
    // Trigger checkAuth when Clerk's userId or user state changes
    // This ensures our UnifiedAuthContext reacts to Clerk's login/logout events
    if (userId && clerkUser) {
      checkAuth();
    }
  }, [userId, clerkUser]); // Depend on userId and clerkUser to re-run when Clerk's auth state changes

  // Listen for localStorage changes to user_type
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'user_type' && e.newValue) {
        console.log('🔄 localStorage user_type changed, refreshing auth context');
        checkAuth();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Also listen for same-tab localStorage changes (storage event only fires for other tabs)
  useEffect(() => {
    const originalSetItem = localStorage.setItem;
    localStorage.setItem = function(key, value) {
      originalSetItem.apply(this, [key, value]);
      if (key === 'user_type' && value) {
        console.log('🔄 localStorage user_type changed in same tab, refreshing auth context');
        // Add a longer delay to prevent race conditions during signup flow
        setTimeout(() => checkAuth(), 500);
      }
    };
  }, []);

  // Auth methods
  const signUp = async (email: string, password: string, userData?: { firstName?: string; lastName?: string }) => {
    setError(null)
    setIsLoading(true)

    try {
      if (provider === 'supabase') {
        const { data, error } = await supabaseAuth.signUp(email, password, {
          first_name: userData?.firstName,
          last_name: userData?.lastName
        })
        
        if (error) {
          setError(error.message)
          return { success: false, error: error.message }
        }

        if (data.user) {
          setUser(convertSupabaseUser(data.user))
        }
        return { success: true }
      } else if (provider === 'directus') {
        const { data, error } = await directusAuth.signUp({
          email,
          password,
          first_name: userData?.firstName,
          last_name: userData?.lastName
        })

        if (error) {
          setError(error)
          return { success: false, error }
        }

        if (data) {
          setUser(convertDirectusUser(data as DirectusUser))
        }
        return { success: true }
      }

      return { success: false, error: 'No provider selected' }
    } catch (err: any) {
      const errorMessage = err.message || 'Sign up failed'
      setError(errorMessage)
      return { success: false, error: errorMessage }
    } finally {
      setIsLoading(false)
    }
  }

  const signIn = async (email: string, password: string) => {
    setError(null)
    setIsLoading(true)

    try {
      if (provider === 'supabase') {
        const { data, error } = await supabaseAuth.signIn(email, password)
        
        if (error) {
          setError(error.message)
          return { success: false, error: error.message }
        }

        if (data.user) {
          setUser(convertSupabaseUser(data.user))
        }
        return { success: true }
      } else if (provider === 'directus') {
        const { data, error } = await directusAuth.signIn(email, password)

        if (error) {
          setError(error)
          return { success: false, error }
        }

        if (data?.user) {
          setUser(convertDirectusUser(data.user))
        }
        return { success: true }
      }

      return { success: false, error: 'No provider selected' }
    } catch (err: any) {
      const errorMessage = err.message || 'Sign in failed'
      setError(errorMessage)
      return { success: false, error: errorMessage }
    } finally {
      setIsLoading(false)
    }
  }

  const signInWithMagicLink = async (email: string) => {
    setError(null)
    setIsLoading(true)

    try {
      if (provider === 'supabase') {
        const { error } = await supabaseAuth.signInWithMagicLink(email)
        
        if (error) {
          setError(error.message)
          return { success: false, error: error.message }
        }

        return { success: true }
      }

      return { success: false, error: 'Magic link only available with Supabase' }
    } catch (err: any) {
      const errorMessage = err.message || 'Magic link sign in failed'
      setError(errorMessage)
      return { success: false, error: errorMessage }
    } finally {
      setIsLoading(false)
    }
  }

  const signOut = async () => {
    setError(null)
    setIsLoading(true)

    try {
      if (provider === 'supabase') {
        const { error } = await supabaseAuth.signOut()
        
        if (error) {
          setError(error.message)
          return { success: false, error: error.message }
        }

        setUser(null)
        return { success: true }
      } else if (provider === 'directus') {
        const { error } = await directusAuth.signOut()

        if (error) {
          setError(error)
          return { success: false, error }
        }

        setUser(null)
        return { success: true }
      }

      return { success: false, error: 'No provider selected' }
    } catch (err: any) {
      const errorMessage = err.message || 'Sign out failed'
      setError(errorMessage)
      return { success: false, error: errorMessage }
    } finally {
      setIsLoading(false)
    }
  }

  const resetPassword = async (email: string) => {
    setError(null)
    setIsLoading(true)

    try {
      if (provider === 'supabase') {
        const { error } = await supabaseAuth.resetPassword(email)
        
        if (error) {
          setError(error.message)
          return { success: false, error: error.message }
        }

        return { success: true }
      }

      return { success: false, error: 'Password reset only available with Supabase' }
    } catch (err: any) {
      const errorMessage = err.message || 'Password reset failed'
      setError(errorMessage)
      return { success: false, error: errorMessage }
    } finally {
      setIsLoading(false)
    }
  }

  const updateProfile = async (updates: { firstName?: string; lastName?: string; avatar?: string }) => {
    setError(null)
    setIsLoading(true)

    try {
      if (!user) {
        return { success: false, error: 'No user logged in' }
      }

      if (provider === 'supabase') {
        const { data, error } = await supabaseAuth.updateProfile({
          first_name: updates.firstName,
          last_name: updates.lastName,
          avatar_url: updates.avatar
        })
        
        if (error) {
          setError(error.message)
          return { success: false, error: error.message }
        }

        if (data.user) {
          setUser(convertSupabaseUser(data.user))
        }
        return { success: true }
      } else if (provider === 'directus') {
        const { data, error } = await directusAuth.updateProfile(user.id, {
          first_name: updates.firstName,
          last_name: updates.lastName,
          avatar: updates.avatar
        })

        if (error) {
          setError(error)
          return { success: false, error }
        }

        if (data) {
          setUser(convertDirectusUser(data as DirectusUser))
        }
        return { success: true }
      }

      return { success: false, error: 'No provider selected' }
    } catch (err: any) {
      const errorMessage = err.message || 'Profile update failed'
      setError(errorMessage)
      return { success: false, error: errorMessage }
    } finally {
      setIsLoading(false)
    }
  }

  const switchProvider = (newProvider: 'supabase' | 'directus') => {
    setProvider(newProvider)
    setUser(null)
    setError(null)
  }

  const clearError = () => {
    setError(null)
  }

  const value: UnifiedAuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    provider,
    error,
    refetchUser: checkAuth,
    signUp,
    signIn,
    signInWithMagicLink,
    signOut,
    resetPassword,
    updateProfile,
    switchProvider,
    clearError
  }

  return (
    <UnifiedAuthContext.Provider value={value}>
      {children}
    </UnifiedAuthContext.Provider>
  )
}

// Hook to use the auth context
export const useUnifiedAuth = () => {
  const context = useContext(UnifiedAuthContext)
  if (context === undefined) {
    throw new Error('useUnifiedAuth must be used within a UnifiedAuthProvider')
  }
  return context
}

export default UnifiedAuthContext