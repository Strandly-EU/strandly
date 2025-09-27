import { createDirectus, rest, authentication, readMe, createItem, readItems } from '@directus/sdk'

// Directus configuration
const directusUrl = import.meta.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com'
const directusToken = import.meta.env.VITE_DIRECTUS_TOKEN || 'roMpGoZoOCwObs13v0SDx1UcjEMsIo3u'

// Create Directus client
export const directus = createDirectus(directusUrl)
  .with(rest())
  .with(authentication())

// Create admin client for user creation
export const directusAdmin = createDirectus(directusUrl)
  .with(rest())
  .with(authentication())

// Custom auth types
export interface CustomUser {
  id: number
  email: string
  password?: string
  role?: number
  status?: string
  user_id?: string
  date_created?: string
  date_updated?: string
  // Profile fields
  first_name?: string
  last_name?: string
  phone_number?: string
  bio?: string
  profile_picture?: string
}

export interface CustomAuthResponse {
  user: CustomUser
  token: string
}

// Custom authentication functions
export const customAuth = {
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
        password: userData.password, // Store password in users collection
        role: roleId,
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
      await directusAdmin.logout()
      
      // Generate a simple token (in production, use JWT)
      const token = btoa(`${userRecord.id}:${Date.now()}`)
      
      // Combine user and profile data
      const combinedUserData = {
        ...userRecord,
        first_name: profile.first_name,
        last_name: profile.last_name
      }
      
      // Store token in localStorage
      localStorage.setItem('custom_auth_token', token)
      localStorage.setItem('custom_user', JSON.stringify(combinedUserData))
      localStorage.setItem('custom_auth_timestamp', Date.now().toString())
      
      return { data: { user: combinedUserData, token }, error: null }
    } catch (error: any) {
      return { data: null, error: error.message }
    }
  },

  // Sign in with email and password
  async signIn(email: string, password: string) {
    try {
      // Set the admin token for user lookup
      await directusAdmin.setToken(directusToken)
      
      // Find user in users collection
      const users = await directusAdmin.request(readItems('users', {
        filter: { email: { _eq: email } },
        fields: ['*']
      }))
      
      if (users.length === 0) {
        throw new Error('User not found')
      }
      
      const user = users[0]
      
      // Check password (in production, use proper password hashing)
      if (user.password !== password) {
        throw new Error('Invalid password')
      }
      
      // Get user profile
      const profiles = await directusAdmin.request(readItems('profiles', {
        filter: { user_id: { _eq: user.id } },
        fields: ['*']
      }))
      
      const profile = profiles[0] || {}
      
      // Clear the admin token after use
      await directusAdmin.logout()
      
      // Generate a simple token
      const token = btoa(`${user.id}:${Date.now()}`)
      
      // Combine user and profile data
      const combinedUserData = {
        ...user,
        first_name: profile.first_name,
        last_name: profile.last_name
      }
      
      // Store token in localStorage
      localStorage.setItem('custom_auth_token', token)
      localStorage.setItem('custom_user', JSON.stringify(combinedUserData))
      localStorage.setItem('custom_auth_timestamp', Date.now().toString())
      
      return { data: { user: combinedUserData, token }, error: null }
    } catch (error: any) {
      return { data: null, error: error.message }
    }
  },

  // Sign out
  async signOut() {
    try {
      // Clear localStorage
      localStorage.removeItem('custom_auth_token')
      localStorage.removeItem('custom_user')
      localStorage.removeItem('custom_auth_timestamp')
      
      return { error: null }
    } catch (error: any) {
      return { error: error.message }
    }
  },

  // Get current user
  async getCurrentUser() {
    try {
      const token = localStorage.getItem('custom_auth_token')
      const userData = localStorage.getItem('custom_user')
      const timestamp = localStorage.getItem('custom_auth_timestamp')
      
      if (!token || !userData || !timestamp) {
        return { user: null, error: 'No authentication data found' }
      }
      
      // Check if token is expired (24 hours)
      const authTime = parseInt(timestamp)
      if (Date.now() - authTime > 24 * 60 * 60 * 1000) {
        // Clear expired data
        localStorage.removeItem('custom_auth_token')
        localStorage.removeItem('custom_user')
        localStorage.removeItem('custom_auth_timestamp')
        return { user: null, error: 'Authentication expired' }
      }
      
      const user = JSON.parse(userData)
      return { user, error: null }
    } catch (error: any) {
      return { user: null, error: error.message }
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
  loadPersistedUser(): CustomUser | null {
    try {
      const storedUser = localStorage.getItem('custom_user')
      const timestamp = localStorage.getItem('custom_auth_timestamp')
      
      if (storedUser && timestamp) {
        const userData = JSON.parse(storedUser)
        const authTime = parseInt(timestamp)
        
        // Check if auth data is less than 24 hours old
        if (Date.now() - authTime < 24 * 60 * 60 * 1000) {
          return userData
        } else {
          // Clear expired data
          localStorage.removeItem('custom_user')
          localStorage.removeItem('custom_auth_timestamp')
        }
      }
    } catch (error) {
      console.error("Error loading persisted user:", error)
      // Clear corrupted data
      localStorage.removeItem('custom_user')
      localStorage.removeItem('custom_auth_timestamp')
    }
    return null
  }
}

