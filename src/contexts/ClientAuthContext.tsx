import React, { createContext, useContext, ReactNode, useEffect, useState } from 'react';
import { useUser } from '@clerk/clerk-react';
import { simpleDirectusApi } from '@/lib/simple-directus-api';

interface ClientUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  userType: 'client';
  directusId?: string;
}

interface ClientAuthContextType {
  user: ClientUser | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const ClientAuthContext = createContext<ClientAuthContextType | undefined>(undefined);

export const useClientAuth = () => {
  const context = useContext(ClientAuthContext);
  if (!context) {
    throw new Error('useClientAuth must be used within a ClientAuthProvider');
  }
  return context;
};

interface ClientAuthProviderProps {
  children: ReactNode;
}

export const ClientAuthProvider: React.FC<ClientAuthProviderProps> = ({ children }) => {
  const { user: clerkUser, isLoaded: clerkLoaded } = useUser();
  const [user, setUser] = useState<ClientUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFetching, setIsFetching] = useState(false);

  const fetchClientUser = async () => {
    if (!clerkUser) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    // Prevent concurrent calls
    if (isFetching) {
      return;
    }

    try {
      setIsFetching(true);
      setIsLoading(true);
      setError(null);

      // Create or get client profile
      const clientProfile = await simpleDirectusApi.createOrGetClientProfile({
        id: clerkUser.id,
        email: clerkUser.primaryEmailAddress?.emailAddress || '',
        first_name: clerkUser.firstName || '',
        last_name: clerkUser.lastName || '',
        user_type: 'client',
        status: 'active',
      });

      if (clientProfile) {
        setUser({
          id: clerkUser.id,
          email: clerkUser.primaryEmailAddress?.emailAddress || '',
          firstName: clerkUser.firstName || '',
          lastName: clerkUser.lastName || '',
          userType: 'client',
          directusId: clientProfile.id,
        });
      }
    } catch (err) {
      console.error('❌ Client auth error:', err);
      setError('Failed to load client profile');
      setUser(null);
    } finally {
      setIsLoading(false);
      setIsFetching(false);
    }
  };

  useEffect(() => {
    if (clerkLoaded) {
      fetchClientUser();
    }
  }, [clerkUser, clerkLoaded]);

  return (
    <ClientAuthContext.Provider
      value={{
        user,
        isLoading,
        error,
        refetch: fetchClientUser,
      }}
    >
      {children}
    </ClientAuthContext.Provider>
  );
};
