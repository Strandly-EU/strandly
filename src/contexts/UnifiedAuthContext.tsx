import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { supabaseAuth, SupabaseUser, SupabaseSession } from '@/lib/auth-supabase'
import { directusAuth, DirectusUser, DirectusAuthResponse } from '@/lib/auth-directus'
import { simpleDirectusApi } from '@/lib/simple-directus-api';
import { useAuth } from '@clerk/clerk-react';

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
  const { userId, user: clerkUser } = useAuth(); // Use Clerk's useAuth hook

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

  const checkAuth = async () => {
    setIsLoading(true)
    setError(null)

    try {
      if (userId) {
        console.log('🔍 Checking auth for userId:', userId);
        console.log('🔍 Clerk user metadata:', clerkUser?.unsafeMetadata, clerkUser?.publicMetadata);
        
        // Get user data from Directus
        const { user: directusUser, error: directusError } = await directusAuth.getCurrentUser(userId)
        if (directusUser && !directusError) {
          // Get user type from Clerk's metadata
          const userType = clerkUser?.unsafeMetadata?.userType || clerkUser?.publicMetadata?.userType || directusUser.user_type;
          
          console.log('🔍 User type determined:', userType);
          console.log('🔍 Directus user data:', directusUser);
          
          // Update the directusUser with the user type from Clerk
          const userWithType = {
            ...directusUser,
            user_type: userType
          };
          
          if (userType === 'stylist') {
            const stylists = await simpleDirectusApi.getStylists();
            const currentStylist = stylists.find(s => s.stylist.user_id === directusUser.id);
            const unifiedUser = convertDirectusUser(userWithType, currentStylist);
            console.log('✅ Setting stylist user:', unifiedUser);
            setUser(unifiedUser);
          } else {
            const unifiedUser = convertDirectusUser(userWithType);
            console.log('✅ Setting client user:', unifiedUser);
            setUser(unifiedUser);
          }
          setProvider('directus')
          setIsLoading(false)
          return
        } else {
          console.log('❌ No Directus user found or error:', directusError);
        }
      } else {
        console.log('❌ No userId from Clerk');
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
    checkAuth();
  }, [userId, clerkUser]); // Depend on userId and clerkUser to re-run when Clerk's auth state changes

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
          setUser(convertDirectusUser(data))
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
        const { data, error } = await supabaseAuth.signInWithMagicLink(email)
        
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
        const { data, error } = await supabaseAuth.resetPassword(email)
        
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
          setUser(convertDirectusUser(data))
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
