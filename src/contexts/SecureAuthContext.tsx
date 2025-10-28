import { logger } from '@/utils/logger';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useClerk, useUser } from '@clerk/clerk-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

// Types for secure authentication
interface SecureUser {
  id: string;
  clerkUserId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'admin' | 'stylist' | 'client' | 'guest';
  permissions: string[];
  isVerified: boolean;
  lastLogin: string;
  sessionId: string;
}

interface AuthContextType {
  user: SecureUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  hasPermission: (permission: string) => boolean;
  hasRole: (role: string) => boolean;
  login: (clerkUserId: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  updateUser: (updates: Partial<SecureUser>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Secure API client with proper authentication
const secureApiCall = async (endpoint: string, options: RequestInit = {}) => {
  const token = localStorage.getItem('session_token');
  
  if (!token) {
    throw new Error('No authentication token found');
  }

  const response = await fetch(endpoint, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      'X-Requested-With': 'XMLHttpRequest',
      ...options.headers,
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('session_token');
      window.location.href = '/login';
      throw new Error('Authentication required');
    }
    
    if (response.status === 403) {
      throw new Error('Insufficient permissions');
    }
    
    throw new Error(`API Error: ${response.status} ${response.statusText}`);
  }

  return response.json();
};

// Validate user session with backend
const validateUserSession = async (clerkUserId: string): Promise<SecureUser> => {
  try {
    const response = await fetch('/api/auth/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clerkUserId }),
    });

    if (!response.ok) {
      throw new Error('Invalid user session');
    }

    const data = await response.json();
    
    // Store session token securely
    if (data.sessionToken) {
      localStorage.setItem('session_token', data.sessionToken);
    }

    return data.user;
  } catch (error) {
    logger.error('Session validation failed:', error);
    throw error;
  }
};

// Create secure session
const createSecureSession = async (clerkUserId: string): Promise<SecureUser> => {
  try {
    const response = await fetch('/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clerkUserId }),
    });

    if (!response.ok) {
      throw new Error('Failed to create session');
    }

    const data = await response.json();
    
    // Store session token securely
    localStorage.setItem('session_token', data.sessionToken);

    return data.user;
  } catch (error) {
    logger.error('Session creation failed:', error);
    throw error;
  }
};

// Logout and clear session
const clearSecureSession = async (): Promise<void> => {
  try {
    const token = localStorage.getItem('session_token');
    if (token) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });
    }
  } catch (error) {
    logger.error('Logout failed:', error);
  } finally {
    localStorage.removeItem('session_token');
  }
};

export const SecureAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user: clerkUser, isLoaded: clerkLoaded } = useUser();
  const { signOut } = useClerk();
  const queryClient = useQueryClient();
  
  const [user, setUser] = useState<SecureUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Validate existing session on mount
  const { data: sessionData, isLoading: sessionLoading } = useQuery({
    queryKey: ['secure-session'],
    queryFn: async () => {
      const token = localStorage.getItem('session_token');
      if (!token || !clerkUser) return null;
      
      try {
        return await validateUserSession(clerkUser.id);
      } catch (error) {
        localStorage.removeItem('session_token');
        return null;
      }
    },
    enabled: clerkLoaded && !!clerkUser,
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Create new session if needed
  const createSessionMutation = useMutation({
    mutationFn: createSecureSession,
    onSuccess: (userData) => {
      setUser(userData);
      setIsLoading(false);
    },
    onError: (error) => {
      logger.error('Session creation failed:', error);
      setIsLoading(false);
    },
  });

  // Handle authentication state changes
  useEffect(() => {
    if (!clerkLoaded) return;

    if (clerkUser && sessionData) {
      setUser(sessionData);
      setIsLoading(false);
    } else if (clerkUser && !sessionData && !sessionLoading) {
      // Create new session
      createSessionMutation.mutate(clerkUser.id);
    } else if (!clerkUser) {
      setUser(null);
      setIsLoading(false);
    }
  }, [clerkUser, clerkLoaded, sessionData, sessionLoading, createSessionMutation]);

  // Permission checking
  const hasPermission = useCallback((permission: string): boolean => {
    if (!user) return false;
    return user.permissions.includes('*') || user.permissions.includes(permission);
  }, [user]);

  const hasRole = useCallback((role: string): boolean => {
    if (!user) return false;
    return user.role === role;
  }, [user]);

  // Login function
  const login = useCallback(async (clerkUserId: string): Promise<void> => {
    setIsLoading(true);
    try {
      const userData = await createSecureSession(clerkUserId);
      setUser(userData);
    } catch (error) {
      logger.error('Login failed:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Logout function
  const logout = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    try {
      await clearSecureSession();
      await signOut();
      setUser(null);
      queryClient.clear();
    } catch (error) {
      logger.error('Logout failed:', error);
    } finally {
      setIsLoading(false);
    }
  }, [signOut, queryClient]);

  // Refresh session
  const refreshSession = useCallback(async (): Promise<void> => {
    if (!clerkUser) return;
    
    try {
      const userData = await validateUserSession(clerkUser.id);
      setUser(userData);
    } catch (error) {
      logger.error('Session refresh failed:', error);
      await logout();
    }
  }, [clerkUser, logout]);

  // Update user data
  const updateUser = useCallback(async (updates: Partial<SecureUser>): Promise<void> => {
    if (!user) return;
    
    try {
      const updatedUser = { ...user, ...updates };
      setUser(updatedUser);
      
      // Optionally sync with backend
      await secureApiCall('/api/user/update', {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
    } catch (error) {
      logger.error('User update failed:', error);
      throw error;
    }
  }, [user]);

  const value: AuthContextType = {
    user,
    isLoading: isLoading || sessionLoading,
    isAuthenticated: !!user,
    hasPermission,
    hasRole,
    login,
    logout,
    refreshSession,
    updateUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useSecureAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useSecureAuth must be used within a SecureAuthProvider');
  }
  return context;
};

// Hook for permission-based rendering
export const usePermission = (permission: string): boolean => {
  const { hasPermission } = useSecureAuth();
  return hasPermission(permission);
};

// Hook for role-based rendering
export const useRole = (role: string): boolean => {
  const { hasRole } = useSecureAuth();
  return hasRole(role);
};

// Hook for secure API calls
export const useSecureAPI = () => {
  const { user } = useSecureAuth();
  
  const secureCall = useCallback(async (endpoint: string, options: RequestInit = {}) => {
    if (!user) {
      throw new Error('Authentication required');
    }
    
    return secureApiCall(endpoint, options);
  }, [user]);
  
  return { secureCall };
};
