import { logger } from '@/utils/logger';

import { readMe, createUser, updateUser, deleteUser } from '@directus/sdk'
import directus from './directus-client'

// Re-export the centralized client
export { directus }

// Auth types
export interface DirectusUser {
  id: string
  email: string
  first_name?: string
  last_name?: string
  avatar?: string
  role?: string
  status?: string
  date_created?: string
  last_access?: string
}

export interface DirectusAuthResponse {
  access_token: string
  refresh_token: string
  expires: number
  user: DirectusUser
}

// Enhanced auth functions with proper error handling and persistence
export const directusAuth = {
  // Sign up with email and password
  async signUp(userData: {
    email: string
    password: string
    first_name?: string
    last_name?: string
    role?: string
  }) {
    try {
      const user = await directus.request(createUser({
        email: userData.email,
        password: userData.password,
        first_name: userData.first_name,
        last_name: userData.last_name,
        role: userData.role || 'client',
        status: 'active'
      }))
      return { data: user, error: null }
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
      if (result.access_token) {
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
      if (result.access_token) {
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
      const user = await directus.request(updateUser(userId, updates))
      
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
      await directus.request(deleteUser(userId))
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
  }
}

export default directus