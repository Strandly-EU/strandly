import React, { createContext, useContext, ReactNode, useEffect, useState } from 'react';
import { useUser } from '@clerk/clerk-react';
import { simpleDirectusApi } from '@/lib/simple-directus-api';

interface StylistUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  userType: 'stylist';
  stylist: any;
  profile: any;
}

interface StylistAuthContextType {
  user: StylistUser | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const StylistAuthContext = createContext<StylistAuthContextType | undefined>(undefined);

export const useStylistAuth = () => {
  const context = useContext(StylistAuthContext);
  if (!context) {
    throw new Error('useStylistAuth must be used within a StylistAuthProvider');
  }
  return context;
};

interface StylistAuthProviderProps {
  children: ReactNode;
}

export const StylistAuthProvider: React.FC<StylistAuthProviderProps> = ({ children }) => {
  const { user: clerkUser, isLoaded: clerkLoaded } = useUser();
  const [user, setUser] = useState<StylistUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStylistUser = async () => {
    if (!clerkUser) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Try to create user profile, but don't fail if it doesn't work
      let userProfile = null;
      try {
        userProfile = await simpleDirectusApi.createUserProfile({
          id: clerkUser.id,
          email: clerkUser.primaryEmailAddress?.emailAddress || '',
          first_name: clerkUser.firstName || '',
          last_name: clerkUser.lastName || '',
          user_type: 'stylist',
          status: 'active',
          phone_number: '',
        });
      } catch (profileError: any) {
        // Check if it's a 403 permission error
        if (profileError?.response?.status === 403) {
          console.warn('⚠️ Permission denied: API token lacks create permissions for user_profiles');
          console.warn('⚠️ This is likely a backend configuration issue');
          console.warn('⚠️ Stylist can still proceed with authentication');
        } else {
          console.warn('⚠️ Could not create user profile in Directus:', profileError);
        }
        // Continue without failing - this allows onboarding to proceed
      }

      // Set user data even if profile creation failed
      setUser({
        id: clerkUser.id,
        email: clerkUser.primaryEmailAddress?.emailAddress || '',
        firstName: clerkUser.firstName || '',
        lastName: clerkUser.lastName || '',
        userType: 'stylist',
        stylist: null, // Will be created during onboarding
        profile: null, // Will be created during onboarding
      });

      // Try to get existing stylist data if profile was created successfully
      if (userProfile) {
        try {
          const stylists = await simpleDirectusApi.getStylists();
          const stylistData = stylists.find(s => s.stylist.clerk_user_id === clerkUser.id);
          
          if (stylistData) {
            setUser(prev => prev ? {
              ...prev,
              stylist: stylistData.stylist,
              profile: stylistData.profile,
            } : null);
          }
        } catch (stylistError) {
          console.warn('⚠️ Could not fetch stylist data:', stylistError);
        }
      }
    } catch (err) {
      console.error('❌ Stylist auth error:', err);
      setError('Failed to load stylist profile');
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (clerkLoaded) {
      fetchStylistUser();
    }
  }, [clerkUser, clerkLoaded]);

  return (
    <StylistAuthContext.Provider
      value={{
        user,
        isLoading,
        error,
        refetch: fetchStylistUser,
      }}
    >
      {children}
    </StylistAuthContext.Provider>
  );
};
