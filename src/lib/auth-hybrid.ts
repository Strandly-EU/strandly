// Hybrid authentication for initial Clerk user to Directus profile creation

export interface HybridUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  userType: "stylist" | "client";
  avatar?: string;
  isVerified: boolean;
  createdAt: string;
  lastLogin?: string;
  role?: string;
  status?: string;
  directusProfileId?: string | number;
  profileLoaded?: boolean;
}

export const hybridAuth = {
  signUp: async (email: string, _password: string, userType: 'client' | 'stylist') => {
    console.log(`Mock hybridAuth: Signing up ${userType} with ${email}`);
    return { 
      success: true, 
      userId: 'mock-clerk-user-id', 
      profileId: 'mock-directus-profile-id',
      user: { id: 'mock-directus-user-id' }
    };
  },
  signIn: async (email: string, _password: string) => {
    console.log(`Mock hybridAuth: Signing in with ${email}`);
    return { 
      success: true, 
      userId: 'mock-clerk-user-id', 
      profileId: 'mock-directus-profile-id',
      user: { id: 'mock-directus-user-id' }
    };
  },
  signOut: async () => {
    console.log('Mock hybridAuth: Signing out');
    return { success: true };
  },
  getCurrentUser: async (): Promise<{ user: HybridUser | null; error: any | null }> => {
    console.log('Mock hybridAuth: Getting current user');
    return { user: null, error: null };
  },
  onAuthStateChange: (_callback: (user: any) => void) => {
    console.log('Mock hybridAuth: Setting up auth state change listener');
    // Mock implementation - in a real app, this would listen to auth state changes
    // For now, we'll just return a mock subscription object
    return {
      data: {
        subscription: {
          unsubscribe: () => {
            console.log('Mock hybridAuth: Unsubscribing from auth state changes');
          }
        }
      }
    };
  },
  signInWithGoogle: async () => {
    console.log('Mock hybridAuth: Signing in with Google');
    return { error: null };
  },
  signInWithGoogleIdToken: async (_token: string, _nonce?: string): Promise<{ user: HybridUser | null; error: any | null }> => {
    console.log('Mock hybridAuth: Signing in with Google ID token');
    return { user: null, error: null };
  },
  createGoogleUser: async (_userData: any): Promise<{ user: HybridUser | null; error: any | null }> => {
    console.log('Mock hybridAuth: Creating Google user');
    return { user: null, error: null };
  }
};
