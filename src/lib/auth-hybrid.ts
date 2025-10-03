import { supabase } from './supabase'
import { createDirectus, rest, authentication, createItem, readItems, updateItem } from '@directus/sdk'

// Directus configuration
const directusUrl = import.meta.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com'
const directusToken = import.meta.env.VITE_DIRECTUS_TOKEN || 'roMpGoZoOCwObs13v0SDx1UcjEMsIo3u'

// Create Directus client
export const directus = createDirectus(directusUrl)
  .with(rest())
  .with(authentication())

// Create admin client for user management
export const directusAdmin = createDirectus(directusUrl)
  .with(rest())
  .with(authentication())

// Hybrid auth types
export interface HybridUser {
  id: string
  email: string
  firstName: string
  lastName: string
  userType: 'stylist' | 'client'
  avatar?: string
  isVerified: boolean
  createdAt: string
  lastLogin?: string
  role?: number
  status?: string
  supabaseId: string
  directusProfileId?: number
  profileLoaded: boolean
}

export interface HybridAuthResponse {
  user: HybridUser
  session: any
}

// Hybrid authentication functions
export const hybridAuth = {
  // Sign up with email and password
  async signUp(userData: {
    email: string
    password: string
    firstName: string
    lastName: string
    userType: 'stylist' | 'client'
    phone?: string
    location?: string
    specialties?: string[]
    experience?: string
    bio?: string
    hairType?: string
    preferredServices?: string[]
  }) {
    try {
      // 1. Create user in Supabase (handles authentication)
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: userData.email,
        password: userData.password,
        options: {
          data: {
            first_name: userData.firstName,
            last_name: userData.lastName,
            user_type: userData.userType
          }
        }
      })

      if (authError || !authData.user) {
        throw new Error(authError?.message || 'Supabase registration failed')
      }

      // 2. Create profile in Directus (handles user management)
      await directusAdmin.setToken(directusToken)
      
      // Map role string to role ID
      const roleMapping: { [key: string]: number } = {
        'stylist': 1,    // Stylist role ID
        'client': 2,     // Customer role ID
      }
      
      const roleId = roleMapping[userData.userType] || 2
      
      // Create user in the 'users' collection
      const userRecord = await directusAdmin.request(createItem('users', {
        email: userData.email,
        role: roleId,
        status: 'published',
        supabase_user_id: authData.user.id  // Link to Supabase user
      }))
      
      // Create profile for the user
      const profile = await directusAdmin.request(createItem('profiles', {
        first_name: userData.firstName,
        last_name: userData.lastName,
        user_id: userRecord.id,
        status: 'published',
        phone_number: userData.phone,
        bio: userData.bio
      }))
      
      // Clear the admin token after use
      // No need to logout admin service account
      
      // 3. Convert to our app user format
      const appUser: HybridUser = {
        id: authData.user.id,
        email: authData.user.email!,
        firstName: userData.firstName,
        lastName: userData.lastName,
        userType: userData.userType,
        avatar: authData.user.user_metadata?.avatar_url,
        isVerified: authData.user.email_confirmed_at ? true : false,
        createdAt: authData.user.created_at,
        supabaseId: authData.user.id,
        directusProfileId: profile.id,
        profileLoaded: true,
        role: roleId,
        status: 'published'
      }
      
      return { data: { user: appUser, session: authData.session }, error: null }
    } catch (error: any) {
      return { data: null, error: error.message }
    }
  },

  // Sign in with email and password
  async signIn(email: string, password: string) {
    try {
      // 1. Authenticate with Supabase
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (authError || !authData.user) {
        throw new Error(authError?.message || 'Supabase login failed')
      }

      // 2. Get user profile from Directus
      await directusAdmin.setToken(directusToken)
      
      // Find user in users collection by Supabase ID
      const users = await directusAdmin.request(readItems('users', {
        filter: { supabase_user_id: { _eq: authData.user.id } },
        fields: ['*']
      }))
      
      if (users.length === 0) {
        throw new Error('User profile not found in Directus')
      }
      
      const userRecord = users[0]
      
      // Get user profile
      const profiles = await directusAdmin.request(readItems('profiles', {
        filter: { user_id: { _eq: userRecord.id } },
        fields: ['*']
      }))
      
      const profile = profiles[0] || {}
      
      // Clear the admin token after use
      // No need to logout admin service account
      
      // 3. Convert to our app user format
      const appUser: HybridUser = {
        id: authData.user.id,
        email: authData.user.email!,
        firstName: profile.first_name || authData.user.user_metadata?.first_name || '',
        lastName: profile.last_name || authData.user.user_metadata?.last_name || '',
        userType: userRecord.role === 1 ? 'stylist' : 'client',
        avatar: authData.user.user_metadata?.avatar_url,
        isVerified: authData.user.email_confirmed_at ? true : false,
        createdAt: authData.user.created_at,
        lastLogin: authData.user.last_sign_in_at,
        supabaseId: authData.user.id,
        directusProfileId: profile.id,
        profileLoaded: true,
        role: userRecord.role,
        status: userRecord.status
      }
      
      return { data: { user: appUser, session: authData.session }, error: null }
    } catch (error: any) {
      return { data: null, error: error.message }
    }
  },

  // Sign out
  async signOut() {
    try {


      console.log('🔍 Supabase URL:', supabase.supabaseUrl);
      
      // Check current user before signout
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      console.log('🔍 Current user before signout:', currentUser);
      
      // Sign out from Supabase
      const { error } = await supabase.auth.signOut()
      console.log('🔍 Supabase signout result:', { error });
      
      if (error) {
        console.error('❌ Supabase signout error:', error);
        throw new Error(error.message)
      }
      
      console.log('✅ Successfully signed out from Supabase');
      
      // Clear any local storage
      localStorage.removeItem('strandly_user');
      localStorage.removeItem('strandly_auth_timestamp');
      
      return { error: null }
    } catch (error: any) {
      console.error('❌ Signout error:', error);
      return { error: error.message }
    }
  },

  // Google OAuth sign-in
  async signInWithGoogle() {
    try {
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: `${window.location.origin}/auth/callback`,
            queryParams: {
              access_type: 'offline',
              prompt: 'consent',
            }
          }
        })
      
      if (error) throw error
      
      return { data, error: null }
    } catch (error: any) {
      console.error('Google OAuth error:', error)
      return { data: null, error: error.message }
    }
  },

  // Google OAuth with ID token (for pre-built buttons)
  async signInWithGoogleIdToken(token: string, nonce?: string) {
    try {
      const { data, error } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token,
        nonce
      })
      
      if (error) throw error
      
      // Get user profile from Directus after successful Google auth
      if (data.user) {
        await directusAdmin.setToken(directusToken)
        
        // Find user in users collection by Supabase ID
        const users = await directusAdmin.request(readItems('users', {
          filter: { supabase_user_id: { _eq: data.user.id } },
          fields: ['*']
        }))
        
        if (users.length > 0) {
          const userRecord = users[0]
          
          // Get user profile
          const profiles = await directusAdmin.request(readItems('profiles', {
            filter: { user_id: { _eq: userRecord.id } },
            fields: ['*']
          }))
          
          const profile = profiles.length > 0 ? profiles[0] : null
          
          // Convert to our app user format
          const appUser: HybridUser = {
            id: data.user.id,
            email: data.user.email || '',
            firstName: profile?.first_name || userRecord.first_name || '',
            lastName: profile?.last_name || userRecord.last_name || '',
            userType: userRecord.role === 1 ? 'stylist' : 'client',
            avatar: profile?.avatar || null,
            isVerified: data.user.email_confirmed_at ? true : false,
            createdAt: data.user.created_at,
            lastLogin: data.user.last_sign_in_at,
            role: userRecord.role,
            status: userRecord.status,
            directusProfileId: profile?.id || null,
            profileLoaded: true
          }
          
          return { user: appUser, error: null }
        }
      }
      
      return { user: null, error: 'User profile not found' }
    } catch (error: any) {
      console.error('Google ID token auth error:', error)
      return { user: null, error: error.message }
    }
  },

  // Get current user
  async getCurrentUser() {
    try {
      const { data: { user }, error } = await supabase.auth.getUser()
      
      if (error || !user) {
        return { user: null, error: error?.message || 'No authenticated user' }
      }

      // Get user profile from Directus
      await directusAdmin.setToken(directusToken)
      
      // Find user in users collection by Supabase ID
      const users = await directusAdmin.request(readItems('users', {
        filter: { supabase_user_id: { _eq: user.id } },
        fields: ['*']
      }))
      
      if (users.length === 0) {
        return { user: null, error: 'User profile not found in Directus' }
      }
      
      const userRecord = users[0]
      
      // Get user profile
      const profiles = await directusAdmin.request(readItems('profiles', {
        filter: { user_id: { _eq: userRecord.id } },
        fields: ['*']
      }))
      
      const profile = profiles[0] || {}
      
      // Clear the admin token after use
      // No need to logout admin service account
      
      // Convert to our app user format
      const appUser: HybridUser = {
        id: user.id,
        email: user.email!,
        firstName: profile.first_name || user.user_metadata?.first_name || '',
        lastName: profile.last_name || user.user_metadata?.last_name || '',
        userType: userRecord.role === 1 ? 'stylist' : 'client',
        avatar: user.user_metadata?.avatar_url,
        isVerified: user.email_confirmed_at ? true : false,
        createdAt: user.created_at,
        lastLogin: user.last_sign_in_at,
        supabaseId: user.id,
        directusProfileId: profile.id,
        profileLoaded: true,
        role: userRecord.role,
        status: userRecord.status
      }
      
      return { user: appUser, error: null }
    } catch (error: any) {
      return { user: null, error: error.message }
    }
  },

  // Update user profile
  async updateProfile(updates: {
    firstName?: string
    lastName?: string
    phone?: string
    bio?: string
    avatar?: string
  }) {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      
      if (authError || !user) {
        throw new Error('User not authenticated')
      }

      // Update profile in Directus
      await directusAdmin.setToken(directusToken)
      
      // Find user in users collection by Supabase ID
      const users = await directusAdmin.request(readItems('users', {
        filter: { supabase_user_id: { _eq: user.id } },
        fields: ['*']
      }))
      
      if (users.length === 0) {
        throw new Error('User profile not found in Directus')
      }
      
      const userRecord = users[0]
      
      // Update profile
      const updatedProfile = await directusAdmin.request(updateItem('profiles', userRecord.id, {
        first_name: updates.firstName,
        last_name: updates.lastName,
        phone_number: updates.phone,
        bio: updates.bio
      }))
      
      // Clear the admin token after use
      // No need to logout admin service account
      
      return { data: updatedProfile, error: null }
    } catch (error: any) {
      return { data: null, error: error.message }
    }
  },

  // Check if user is authenticated
  async isAuthenticated() {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      return !!user
    } catch {
      return false
    }
  },

  // Create Google user profile in Directus
  async createGoogleUser(userData: {
    email: string;
    firstName: string;
    lastName: string;
    userType: 'stylist' | 'client';
  }) {
    try {
      console.log('🚀 Creating Google user profile in Directus:', userData);
      
      // Get current Supabase user
      const { data: { user: supabaseUser }, error: userError } = await supabase.auth.getUser();
      if (userError || !supabaseUser) {
        throw new Error('No authenticated user found');
      }
      
      // Map user type to role ID
      const roleId = userData.userType === 'stylist' ? 1 : 2;
      
      // Create user in users collection
      const userRecord = await directusAdmin.request(createItem('users', {
        email: userData.email,
        first_name: userData.firstName,
        last_name: userData.lastName,
        role: roleId,
        status: 'published',
        supabase_user_id: supabaseUser.id
      }));
      
      console.log('✅ User created in Directus:', userRecord);
      
      // Create profile in profiles collection
      const profileRecord = await directusAdmin.request(createItem('profiles', {
        user_id: userRecord.id,
        first_name: userData.firstName,
        last_name: userData.lastName,
        email: userData.email,
        status: 'published'
      }));
      
      console.log('✅ Profile created in Directus:', profileRecord);
      
      // Return the created user
      const appUser: HybridUser = {
        id: supabaseUser.id,
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        userType: userData.userType,
        avatar: null,
        isVerified: supabaseUser.email_confirmed_at ? true : false,
        createdAt: supabaseUser.created_at,
        lastLogin: supabaseUser.last_sign_in_at,
        role: roleId,
        status: 'published',
        directusProfileId: profileRecord.id,
        profileLoaded: true
      };
      
      return { user: appUser, error: null };
    } catch (error: any) {
      console.error('❌ Error creating Google user:', error);
      return { user: null, error: error.message };
    }
  },

  // Listen to auth state changes
  onAuthStateChange(callback: (user: HybridUser | null) => void) {
    return supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        const { user } = await this.getCurrentUser()
        callback(user)
      } else if (event === 'SIGNED_OUT') {
        callback(null)
      }
    })
  },

  // Create Directus user from Clerk data
  async createDirectusUserFromClerk(userData: {
    email: string;
    firstName: string;
    lastName: string;
    userType: 'stylist' | 'client';
    clerkId: string;
    phone_number?: string;
    location?: string;
    experience?: string;
    head_line?: string;
    specialties?: string[];
    bio?: string;
  }) {
    try {
      console.log('🚀 Creating Directus user from Clerk data:', userData);
      
      await directusAdmin.setToken(directusToken)

      // Map user type to role ID
      const roleId = userData.userType === 'stylist' ? 1 : 2;
      
      const userRecord = await directusAdmin.request(createItem('users', {
        email: userData.email,
        first_name: userData.firstName,
        last_name: userData.lastName,
        role: roleId,
        status: 'published',
        clerk_user_id: userData.clerkId
      }));
      
      console.log('✅ User created in Directus:', userRecord);
      
      const profileRecord = await directusAdmin.request(createItem('profiles', {
        user_id: userRecord.id,
        first_name: userData.firstName,
        last_name: userData.lastName,
        email: userData.email,
        status: 'published',
        phone_number: userData.phone_number,
        bio: userData.bio,
      }));
      
      console.log('✅ Profile created in Directus:', profileRecord);

      if (userData.userType === 'stylist') {
        const locationParts = userData.location?.split(',').map(part => part.trim());
        const location_city = locationParts?.[0];
        const location_country = locationParts?.[1];

        const stylistRecord = await directusAdmin.request(createItem('stylists', {
          // @ts-ignore
          profile: profileRecord.id,
          // @ts-ignore
          user_id: userRecord.id,
          bio: userData.bio,
          experience: userData.experience,
          head_line: userData.head_line,
          location_city: location_city,
          location_country: location_country,
          ratings: 5, // default
          is_featured: false, // default
        }));
        console.log('✅ Stylist record created in Directus:', stylistRecord);
      }
      
      return { user: userRecord, profile: profileRecord, error: null };
    } catch (error: any) {
      console.error('❌ Error creating Directus user from Clerk data:', error);
      return { user: null, profile: null, error: error.message };
    }
  }
}
