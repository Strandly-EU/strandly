import React from 'react'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { UnifiedAuthProvider, useUnifiedAuth } from '@/contexts/UnifiedAuthContext'
import { supabaseAuth } from '@/lib/auth-supabase'
import { directusAuth } from '@/lib/auth-directus'

// Mock the auth libraries
vi.mock('@/lib/auth-supabase', () => ({
  supabaseAuth: {
    signUp: vi.fn(),
    signIn: vi.fn(),
    signInWithMagicLink: vi.fn(),
    signOut: vi.fn(),
    getCurrentUser: vi.fn(),
    getCurrentSession: vi.fn(),
    resetPassword: vi.fn(),
    updateProfile: vi.fn(),
    onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } }))
  }
}))

vi.mock('@/lib/auth-directus', () => ({
  directusAuth: {
    signUp: vi.fn(),
    signIn: vi.fn(),
    signOut: vi.fn(),
    getCurrentUser: vi.fn(),
    refreshToken: vi.fn(),
    updateProfile: vi.fn(),
    deleteUser: vi.fn(),
    isAuthenticated: vi.fn()
  }
}))

// Test component that uses the auth context
const TestComponent = () => {
  const {
    user,
    isLoading,
    isAuthenticated,
    provider,
    error,
    signUp,
    signIn,
    signInWithMagicLink,
    signOut,
    resetPassword,
    updateProfile,
    switchProvider,
    clearError
  } = useUnifiedAuth()

  return (
    <div>
      <div data-testid="user">{user ? `${user.firstName} ${user.lastName}` : 'No user'}</div>
      <div data-testid="loading">{isLoading ? 'Loading' : 'Not loading'}</div>
      <div data-testid="authenticated">{isAuthenticated ? 'Authenticated' : 'Not authenticated'}</div>
      <div data-testid="provider">{provider || 'No provider'}</div>
      <div data-testid="error">{error || 'No error'}</div>
      
      <button onClick={() => signUp('test@example.com', 'password123', { firstName: 'John', lastName: 'Doe' })}>
        Sign Up
      </button>
      <button onClick={() => signIn('test@example.com', 'password123')}>
        Sign In
      </button>
      <button onClick={() => signInWithMagicLink('test@example.com')}>
        Magic Link
      </button>
      <button onClick={() => signOut()}>
        Sign Out
      </button>
      <button onClick={() => resetPassword('test@example.com')}>
        Reset Password
      </button>
      <button onClick={() => updateProfile({ firstName: 'Jane', lastName: 'Smith' })}>
        Update Profile
      </button>
      <button onClick={() => switchProvider('supabase')}>
        Switch to Supabase
      </button>
      <button onClick={() => switchProvider('directus')}>
        Switch to Directus
      </button>
      <button onClick={() => clearError()}>
        Clear Error
      </button>
    </div>
  )
}

// Helper function to render with provider
const renderWithProvider = (component: React.ReactElement) => {
  return render(
    <UnifiedAuthProvider>
      {component}
    </UnifiedAuthProvider>
  )
}

describe('UnifiedAuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('Initial State', () => {
    it('should start with no user and loading state', async () => {
      // Mock both auth providers to return no user
      vi.mocked(supabaseAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(directusAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })

      renderWithProvider(<TestComponent />)

      expect(screen.getByTestId('user')).toHaveTextContent('No user')
      expect(screen.getByTestId('loading')).toHaveTextContent('Loading')
      expect(screen.getByTestId('authenticated')).toHaveTextContent('Not authenticated')
      expect(screen.getByTestId('provider')).toHaveTextContent('No provider')
    })

    it('should detect Supabase user on mount', async () => {
      const mockSupabaseUser = {
        id: '1',
        email: 'test@example.com',
        user_metadata: {
          first_name: 'John',
          last_name: 'Doe'
        },
        created_at: '2023-01-01T00:00:00Z'
      }

      vi.mocked(supabaseAuth.getCurrentUser).mockResolvedValue({ user: mockSupabaseUser, error: null })
      vi.mocked(directusAuth.getCurrentUser).mockResolvedValue({ user: null, error: 'Not authenticated' })

      renderWithProvider(<TestComponent />)

      await waitFor(() => {
        expect(screen.getByTestId('user')).toHaveTextContent('John Doe')
        expect(screen.getByTestId('provider')).toHaveTextContent('supabase')
        expect(screen.getByTestId('authenticated')).toHaveTextContent('Authenticated')
      })
    })

    it('should detect Directus user on mount', async () => {
      const mockDirectusUser = {
        id: '1',
        email: 'test@example.com',
        first_name: 'John',
        last_name: 'Doe',
        date_created: '2023-01-01T00:00:00Z',
        status: 'active',
        role: 'client'
      }

      vi.mocked(supabaseAuth.getCurrentUser).mockResolvedValue({ user: null, error: 'Not authenticated' })
      vi.mocked(directusAuth.getCurrentUser).mockResolvedValue({ user: mockDirectusUser, error: null })

      renderWithProvider(<TestComponent />)

      await waitFor(() => {
        expect(screen.getByTestId('user')).toHaveTextContent('John Doe')
        expect(screen.getByTestId('provider')).toHaveTextContent('directus')
        expect(screen.getByTestId('authenticated')).toHaveTextContent('Authenticated')
      })
    })
  })

  describe('Sign Up', () => {
    it('should sign up with Supabase successfully', async () => {
      const mockSupabaseUser = {
        id: '1',
        email: 'test@example.com',
        user_metadata: {
          first_name: 'John',
          last_name: 'Doe'
        },
        created_at: '2023-01-01T00:00:00Z'
      }

      vi.mocked(supabaseAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(directusAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(supabaseAuth.signUp).mockResolvedValue({
        data: { user: mockSupabaseUser },
        error: null
      })

      renderWithProvider(<TestComponent />)

      // Switch to Supabase first
      fireEvent.click(screen.getByText('Switch to Supabase'))
      await waitFor(() => {
        expect(screen.getByTestId('provider')).toHaveTextContent('supabase')
      })

      // Sign up
      fireEvent.click(screen.getByText('Sign Up'))

      await waitFor(() => {
        expect(supabaseAuth.signUp).toHaveBeenCalledWith(
          'test@example.com',
          'password123',
          { first_name: 'John', last_name: 'Doe' }
        )
        expect(screen.getByTestId('user')).toHaveTextContent('John Doe')
        expect(screen.getByTestId('provider')).toHaveTextContent('supabase')
      })
    })

    it('should sign up with Directus successfully', async () => {
      const mockDirectusUser = {
        id: '1',
        email: 'test@example.com',
        first_name: 'John',
        last_name: 'Doe',
        date_created: '2023-01-01T00:00:00Z',
        status: 'active',
        role: 'client'
      }

      vi.mocked(supabaseAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(directusAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(directusAuth.signUp).mockResolvedValue({
        data: mockDirectusUser,
        error: null
      })

      renderWithProvider(<TestComponent />)

      // Switch to Directus first
      fireEvent.click(screen.getByText('Switch to Directus'))
      await waitFor(() => {
        expect(screen.getByTestId('provider')).toHaveTextContent('directus')
      })

      // Sign up
      fireEvent.click(screen.getByText('Sign Up'))

      await waitFor(() => {
        expect(directusAuth.signUp).toHaveBeenCalledWith({
          email: 'test@example.com',
          password: 'password123',
          first_name: 'John',
          last_name: 'Doe'
        })
        expect(screen.getByTestId('user')).toHaveTextContent('John Doe')
        expect(screen.getByTestId('provider')).toHaveTextContent('directus')
      })
    })

    it('should handle sign up errors', async () => {
      vi.mocked(supabaseAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(directusAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(supabaseAuth.signUp).mockResolvedValue({
        data: null,
        error: { message: 'Email already exists' }
      })

      renderWithProvider(<TestComponent />)

      // Switch to Supabase first
      fireEvent.click(screen.getByText('Switch to Supabase'))
      await waitFor(() => {
        expect(screen.getByTestId('provider')).toHaveTextContent('supabase')
      })

      // Sign up
      fireEvent.click(screen.getByText('Sign Up'))

      await waitFor(() => {
        expect(screen.getByTestId('error')).toHaveTextContent('Email already exists')
        expect(screen.getByTestId('user')).toHaveTextContent('No user')
      })
    })
  })

  describe('Sign In', () => {
    it('should sign in with Supabase successfully', async () => {
      const mockSupabaseUser = {
        id: '1',
        email: 'test@example.com',
        user_metadata: {
          first_name: 'John',
          last_name: 'Doe'
        },
        created_at: '2023-01-01T00:00:00Z'
      }

      vi.mocked(supabaseAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(directusAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(supabaseAuth.signIn).mockResolvedValue({
        data: { user: mockSupabaseUser },
        error: null
      })

      renderWithProvider(<TestComponent />)

      // Switch to Supabase first
      fireEvent.click(screen.getByText('Switch to Supabase'))
      await waitFor(() => {
        expect(screen.getByTestId('provider')).toHaveTextContent('supabase')
      })

      // Sign in
      fireEvent.click(screen.getByText('Sign In'))

      await waitFor(() => {
        expect(supabaseAuth.signIn).toHaveBeenCalledWith('test@example.com', 'password123')
        expect(screen.getByTestId('user')).toHaveTextContent('John Doe')
        expect(screen.getByTestId('provider')).toHaveTextContent('supabase')
      })
    })

    it('should sign in with Directus successfully', async () => {
      const mockDirectusUser = {
        id: '1',
        email: 'test@example.com',
        first_name: 'John',
        last_name: 'Doe',
        date_created: '2023-01-01T00:00:00Z',
        status: 'active',
        role: 'client'
      }

      vi.mocked(supabaseAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(directusAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(directusAuth.signIn).mockResolvedValue({
        data: { user: mockDirectusUser },
        error: null
      })

      renderWithProvider(<TestComponent />)

      // Switch to Directus first
      fireEvent.click(screen.getByText('Switch to Directus'))
      await waitFor(() => {
        expect(screen.getByTestId('provider')).toHaveTextContent('directus')
      })

      // Sign in
      fireEvent.click(screen.getByText('Sign In'))

      await waitFor(() => {
        expect(directusAuth.signIn).toHaveBeenCalledWith('test@example.com', 'password123')
        expect(screen.getByTestId('user')).toHaveTextContent('John Doe')
        expect(screen.getByTestId('provider')).toHaveTextContent('directus')
      })
    })
  })

  describe('Sign Out', () => {
    it('should sign out successfully', async () => {
      const mockSupabaseUser = {
        id: '1',
        email: 'test@example.com',
        user_metadata: {
          first_name: 'John',
          last_name: 'Doe'
        },
        created_at: '2023-01-01T00:00:00Z'
      }

      vi.mocked(supabaseAuth.getCurrentUser).mockResolvedValue({ user: mockSupabaseUser, error: null })
      vi.mocked(directusAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(supabaseAuth.signOut).mockResolvedValue({ error: null })

      renderWithProvider(<TestComponent />)

      await waitFor(() => {
        expect(screen.getByTestId('user')).toHaveTextContent('John Doe')
        expect(screen.getByTestId('provider')).toHaveTextContent('supabase')
      })

      // Sign out
      fireEvent.click(screen.getByText('Sign Out'))

      await waitFor(() => {
        expect(supabaseAuth.signOut).toHaveBeenCalled()
        expect(screen.getByTestId('user')).toHaveTextContent('No user')
        expect(screen.getByTestId('authenticated')).toHaveTextContent('Not authenticated')
      })
    })
  })

  describe('Magic Link', () => {
    it('should send magic link with Supabase', async () => {
      vi.mocked(supabaseAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(directusAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(supabaseAuth.signInWithMagicLink).mockResolvedValue({
        data: {},
        error: null
      })

      renderWithProvider(<TestComponent />)

      // Switch to Supabase first
      fireEvent.click(screen.getByText('Switch to Supabase'))
      await waitFor(() => {
        expect(screen.getByTestId('provider')).toHaveTextContent('supabase')
      })

      // Send magic link
      fireEvent.click(screen.getByText('Magic Link'))

      await waitFor(() => {
        expect(supabaseAuth.signInWithMagicLink).toHaveBeenCalledWith('test@example.com')
      })
    })

    it('should show error for magic link with Directus', async () => {
      vi.mocked(supabaseAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(directusAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })

      renderWithProvider(<TestComponent />)

      // Switch to Directus first
      fireEvent.click(screen.getByText('Switch to Directus'))
      await waitFor(() => {
        expect(screen.getByTestId('provider')).toHaveTextContent('directus')
      })

      // Send magic link
      fireEvent.click(screen.getByText('Magic Link'))

      await waitFor(() => {
        expect(screen.getByTestId('error')).toHaveTextContent('Magic link only available with Supabase')
      })
    })
  })

  describe('Password Reset', () => {
    it('should reset password with Supabase', async () => {
      vi.mocked(supabaseAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(directusAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(supabaseAuth.resetPassword).mockResolvedValue({
        data: {},
        error: null
      })

      renderWithProvider(<TestComponent />)

      // Switch to Supabase first
      fireEvent.click(screen.getByText('Switch to Supabase'))
      await waitFor(() => {
        expect(screen.getByTestId('provider')).toHaveTextContent('supabase')
      })

      // Reset password
      fireEvent.click(screen.getByText('Reset Password'))

      await waitFor(() => {
        expect(supabaseAuth.resetPassword).toHaveBeenCalledWith('test@example.com')
      })
    })

    it('should show error for password reset with Directus', async () => {
      vi.mocked(supabaseAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(directusAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })

      renderWithProvider(<TestComponent />)

      // Switch to Directus first
      fireEvent.click(screen.getByText('Switch to Directus'))
      await waitFor(() => {
        expect(screen.getByTestId('provider')).toHaveTextContent('directus')
      })

      // Reset password
      fireEvent.click(screen.getByText('Reset Password'))

      await waitFor(() => {
        expect(screen.getByTestId('error')).toHaveTextContent('Password reset only available with Supabase')
      })
    })
  })

  describe('Profile Update', () => {
    it('should update profile with Supabase', async () => {
      const mockSupabaseUser = {
        id: '1',
        email: 'test@example.com',
        user_metadata: {
          first_name: 'John',
          last_name: 'Doe'
        },
        created_at: '2023-01-01T00:00:00Z'
      }

      const updatedUser = {
        ...mockSupabaseUser,
        user_metadata: {
          first_name: 'Jane',
          last_name: 'Smith'
        }
      }

      vi.mocked(supabaseAuth.getCurrentUser).mockResolvedValue({ user: mockSupabaseUser, error: null })
      vi.mocked(directusAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(supabaseAuth.updateProfile).mockResolvedValue({
        data: { user: updatedUser },
        error: null
      })

      renderWithProvider(<TestComponent />)

      await waitFor(() => {
        expect(screen.getByTestId('user')).toHaveTextContent('John Doe')
        expect(screen.getByTestId('provider')).toHaveTextContent('supabase')
      })

      // Update profile
      fireEvent.click(screen.getByText('Update Profile'))

      await waitFor(() => {
        expect(supabaseAuth.updateProfile).toHaveBeenCalledWith({
          first_name: 'Jane',
          last_name: 'Smith'
        })
        expect(screen.getByTestId('user')).toHaveTextContent('Jane Smith')
      })
    })

    it('should update profile with Directus', async () => {
      const mockDirectusUser = {
        id: '1',
        email: 'test@example.com',
        first_name: 'John',
        last_name: 'Doe',
        date_created: '2023-01-01T00:00:00Z',
        status: 'active',
        role: 'client'
      }

      const updatedUser = {
        ...mockDirectusUser,
        first_name: 'Jane',
        last_name: 'Smith'
      }

      vi.mocked(supabaseAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(directusAuth.getCurrentUser).mockResolvedValue({ user: mockDirectusUser, error: null })
      vi.mocked(directusAuth.updateProfile).mockResolvedValue({
        data: updatedUser,
        error: null
      })

      renderWithProvider(<TestComponent />)

      await waitFor(() => {
        expect(screen.getByTestId('user')).toHaveTextContent('John Doe')
        expect(screen.getByTestId('provider')).toHaveTextContent('directus')
      })

      // Update profile
      fireEvent.click(screen.getByText('Update Profile'))

      await waitFor(() => {
        expect(directusAuth.updateProfile).toHaveBeenCalledWith('1', {
          first_name: 'Jane',
          last_name: 'Smith'
        })
        expect(screen.getByTestId('user')).toHaveTextContent('Jane Smith')
      })
    })
  })

  describe('Provider Switching', () => {
    it('should switch between providers', async () => {
      vi.mocked(supabaseAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(directusAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })

      renderWithProvider(<TestComponent />)

      // Switch to Supabase
      fireEvent.click(screen.getByText('Switch to Supabase'))
      expect(screen.getByTestId('provider')).toHaveTextContent('supabase')

      // Switch to Directus
      fireEvent.click(screen.getByText('Switch to Directus'))
      expect(screen.getByTestId('provider')).toHaveTextContent('directus')
    })
  })

  describe('Error Handling', () => {
    it('should clear errors', async () => {
      vi.mocked(supabaseAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(directusAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
      vi.mocked(supabaseAuth.signUp).mockResolvedValue({
        data: null,
        error: { message: 'Test error' }
      })

      renderWithProvider(<TestComponent />)

      // Switch to Supabase first
      fireEvent.click(screen.getByText('Switch to Supabase'))
      await waitFor(() => {
        expect(screen.getByTestId('provider')).toHaveTextContent('supabase')
      })

      // Trigger an error
      fireEvent.click(screen.getByText('Sign Up'))
      await waitFor(() => {
        expect(screen.getByTestId('error')).toHaveTextContent('Test error')
      })

      // Clear error
      fireEvent.click(screen.getByText('Clear Error'))
      expect(screen.getByTestId('error')).toHaveTextContent('No error')
    })
  })
})
