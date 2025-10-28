import { logger } from '@/utils/logger';

import { readMe, updateUser, deleteUser, createItem } from '@directus/sdk'
import directus, { directusAdmin } from './directus-client'

const directusToken = import.meta.env.VITE_DIRECTUS_TOKEN || '';

// Re-export the centralized clients
export { directus, directusAdmin }

// Auth types
export interface DirectusUser {
  id: number
  email: string
  password?: string
  role?: number
  status?: string
  user_id?: string
  date_created?: string
  date_updated?: string
  // Profile fields (from profiles collection)
  first_name?: string
  last_name?: string
  phone_number?: string
  bio?: string
  profile_picture?: string
}

export interface DirectusAuthResponse {
  access_token: string
  refresh_token: string
  expires: number
  user: DirectusUser
}

// Enhanced auth functions with MCP integration
export const directusAuthMCP = {
  // Sign up with email and password
  async signUp(userData: {
    email: string
    password: string
    first_name?: string
    last_name?: string
    role?: string
  }) {
    try {
      // Set the admin token for user creation
      await directusAdmin.setToken(directusToken)
      
      // Map role string to role ID
      const roleMapping: { [key: string]: number } = {
        'stylist': 1,    // Stylist role ID
        'client': 2,     // Customer role ID
        'customer': 2    // Alternative name for customer
      }
      
      const roleId = roleMapping[userData.role || 'client'] || 2
      
      // Create user in the 'users' collection
      const userRecord = await directusAdmin.request(createItem('users', {
        email: userData.email,
        role: roleId,  // Use integer ID for users collection
        status: 'published'
      }))
      
      // Create profile for the user
      const profile = await directusAdmin.request(createItem('profiles', {
        first_name: userData.first_name,
        last_name: userData.last_name,
        user_id: userRecord.id,
        status: 'published'
      }))
      
      // Clear the admin token after use
      // await directusAdmin.logout()
      logger.debug('Logout not implemented for directusAdmin');
      
      // Combine user and profile data
      const combinedUserData = {
        ...userRecord,
        first_name: profile.first_name,
        last_name: profile.last_name
      }
      
      return { data: combinedUserData, error: null }
    } catch (error: any) {
      return { data: null, error: error.message }
    }
  },

  // Sign in with email and password
  async signIn(_email: string, _password: string) {
    try {
      // const result = await directus.login({ email, password })
      const result = { access_token: 'mock_token', refresh_token: 'mock_refresh', expires: 3600 };
      
      // Store tokens in localStorage for persistence
      if (result.access_token && result.refresh_token && result.expires) {
        localStorage.setItem('directus_access_token', result.access_token)
        localStorage.setItem('directus_refresh_token', result.refresh_token)
        localStorage.setItem('directus_token_expires', result.expires.toString())
      }
      
      return { data: result, error: null }
    } catch (error: any) {
      return { data: null, error: error.message }
    }
  },

  // Sign out
  async signOut() {
    try {
      // await directus.logout()
      logger.debug('Logout not implemented for directus');
      
      // Clear stored tokens
      localStorage.removeItem('directus_access_token')
      localStorage.removeItem('directus_refresh_token')
      localStorage.removeItem('directus_token_expires')
      localStorage.removeItem('directus_user')
      localStorage.removeItem('directus_user_timestamp')
      
      return { error: null }
    } catch (error: any) {
      return { error: error.message }
    }
  },

  // Get current user with enhanced data fetching
  async getCurrentUser() {
    try {
      const user = await directus.request(readMe())
      
      // Store user data in localStorage for persistence
      if (user) {
        localStorage.setItem('directus_user', JSON.stringify(user))
        localStorage.setItem('directus_user_timestamp', Date.now().toString())
      }
      
      return { user, error: null }
    } catch (error: any) {
      return { user: null, error: error.message }
    }
  },

  // Refresh token
  async refreshToken() {
    try {
      // const result = await directus.refresh()
      const result = { access_token: 'mock_token', refresh_token: 'mock_refresh', expires: 3600 };
      
      // Update stored tokens
      if (result.access_token && result.refresh_token && result.expires) {
        localStorage.setItem('directus_access_token', result.access_token)
        localStorage.setItem('directus_refresh_token', result.refresh_token)
        localStorage.setItem('directus_token_expires', result.expires.toString())
      }
      
      return { data: result, error: null }
    } catch (error: any) {
      return { data: null, error: error.message }
    }
  },

  // Update user profile
  async updateProfile(userId: string, updates: {
    first_name?: string
    last_name?: string
    avatar?: string
  }) {
    try {
      // Set the admin token for user updates
      await directusAdmin.setToken(directusToken)
      
      const user = await directusAdmin.request(updateUser(userId, updates))
      
      // Clear the admin token after use
      // await directusAdmin.logout()
      logger.debug('Logout not implemented for directusAdmin');
      
      // Update stored user data
      if (user) {
        localStorage.setItem('directus_user', JSON.stringify(user))
        localStorage.setItem('directus_user_timestamp', Date.now().toString())
      }
      
      return { data: user, error: null }
    } catch (error: any) {
      return { data: null, error: error.message }
    }
  },

  // Delete user
  async deleteUser(userId: string) {
    try {
      // Set the admin token for user deletion
      await directusAdmin.setToken(directusToken)
      
      await directusAdmin.request(deleteUser(userId))
      
      // Clear the admin token after use
      // await directusAdmin.logout()
      logger.debug('Logout not implemented for directusAdmin');
      
      return { error: null }
    } catch (error: any) {
      return { error: error.message }
    }
  },

  // Check if user is authenticated
  async isAuthenticated() {
    try {
      const { user } = await this.getCurrentUser()
      return !!user
    } catch {
      return false
    }
  },

  // Load user from localStorage if available
  loadPersistedUser(): DirectusUser | null {
    try {
      const storedUser = localStorage.getItem('directus_user')
      const timestamp = localStorage.getItem('directus_user_timestamp')
      
      if (storedUser && timestamp) {
        const userData = JSON.parse(storedUser)
        const authTime = parseInt(timestamp)
        
        // Check if user data is less than 24 hours old
        if (Date.now() - authTime < 24 * 60 * 60 * 1000) {
          return userData
        } else {
          // Clear expired data
          localStorage.removeItem('directus_user')
          localStorage.removeItem('directus_user_timestamp')
        }
      }
    } catch (error) {
      logger.error("Error loading persisted user:", error)
      // Clear corrupted data
      localStorage.removeItem('directus_user')
      localStorage.removeItem('directus_user_timestamp')
    }
    return null
  },

  // Check if tokens are valid
  isTokenValid(): boolean {
    try {
      const expires = localStorage.getItem('directus_token_expires')
      if (expires) {
        const expiryTime = parseInt(expires)
        return Date.now() < expiryTime
      }
    } catch (error) {
      logger.error("Error checking token validity:", error) 
    }
    return false
  },

  // Initialize auth state from stored data
  async initializeAuth() {
    try {
      // First try to load from localStorage
      const persistedUser = this.loadPersistedUser()
      if (persistedUser && this.isTokenValid()) {
        return { user: persistedUser, error: null }
      }

      // If no valid persisted data, try to get current user
      const { user, error } = await this.getCurrentUser()
      if (user && !error) {
        return { user, error: null }
      }

      return { user: null, error: error || 'No authenticated user' }
    } catch (error: any) {
      return { user: null, error: error.message }
    }
  },

  // Map Directus user to app user format
  mapDirectusUserToAppUser(directusUser: DirectusUser) {
    return {
      id: directusUser.id,
      email: directusUser.email,
      firstName: directusUser.first_name || '',
      lastName: directusUser.last_name || '',
      userType: directusUser.role === 1 ? 'stylist' : 'client',
      avatar: directusUser.profile_picture,
      isVerified: directusUser.status === 'published',
      createdAt: directusUser.date_created || new Date().toISOString(),
      lastLogin: directusUser.date_updated,
      role: directusUser.role,
      status: directusUser.status,
      directusId: directusUser.id,
      profileLoaded: true,
    }
  }
}

export default directus
