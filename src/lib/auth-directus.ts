import { logger } from '@/utils/logger';

import { createUser, updateUser, deleteUser } from '@directus/sdk'
import directus from './directus-client'
import { unifiedDirectusApi } from './unified-directus-api'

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
  phone_number?: string
  user_type?: 'client' | 'stylist'
}

export interface DirectusAuthResponse {
  access_token: string
  refresh_token: string
  expires: number
  user: DirectusUser
}

// Auth functions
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
      const result = { access_token: 'mock_token', refresh_token: 'mock_refresh' };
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
      return { error: null }
    } catch (error: any) {
      return { error: error.message }
    }
  },

  // Get current user
  async getCurrentUser(clerkUserId: string) {
    try {
      const user = await unifiedDirectusApi.users.getCurrentUser(clerkUserId);
      return { user, error: null };
    } catch (error: any) {
      return { user: null, error: error.message };
    }
  },

  // Refresh token
  async refreshToken() {
    try {
      // await directus.refresh()
      logger.debug('Refresh not implemented for directus');
      return { error: null }
    } catch (error: any) {
      return { error: error.message }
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
      // For now, return false as we need a clerkUserId
      return false
    } catch {
      return false
    }
  }
}

export default directus
