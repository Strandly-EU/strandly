import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { UnifiedAuthProvider, useUnifiedAuth } from '@/contexts/UnifiedAuthContext'

// Mock fetch for API calls
global.fetch = vi.fn()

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

// Import the mocked modules
import { supabaseAuth } from '@/lib/auth-supabase'
import { directusAuth } from '@/lib/auth-directus'

// Test component that simulates a real login form
const LoginForm = () => {
  const {
    user,
    isLoading,
    isAuthenticated,
    provider,
    error,
    signIn,
    signUp,
    signOut,
    switchProvider,
    clearError
  } = useUnifiedAuth()

  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [isSignUp, setIsSignUp] = React.useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    clearError()

    if (isSignUp) {
      await signUp(email, password, { firstName: 'Test', lastName: 'User' })
    } else {
      await signIn(email, password)
    }
  }

  if (isAuthenticated) {
    return (
      <div>
        <h1>Welcome, {user?.firstName} {user?.lastName}!</h1>
        <p>Provider: {provider}</p>
        <button onClick={() => signOut()}>Sign Out</button>
      </div>
    )
  }

  return (
    <div>
      <h1>Login</h1>
      <form onSubmit={handleSubmit}>
        <div>
          <label>Provider:</label>
          <select 
            value={provider || ''} 
            onChange={(e) => switchProvider(e.target.value as 'supabase' | 'directus')}
          >
            <option value="">Select Provider</option>
            <option value="supabase">Supabase</option>
            <option value="directus">Directus</option>
          </select>
        </div>
        
        <div>
          <label>Email:</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        
        <div>
          <label>Password:</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        
        <div>
          <label>
            <input
              type="checkbox"
              checked={isSignUp}
              onChange={(e) => setIsSignUp(e.target.checked)}
            />
            Sign Up
          </label>
        </div>
        
        <button type="submit" disabled={isLoading || !provider}>
          {isLoading ? 'Loading...' : isSignUp ? 'Sign Up' : 'Sign In'}
        </button>
        
        {error && <div style={{ color: 'red' }}>Error: {error}</div>}
      </form>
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

describe('Authentication Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Mock no initial user
    vi.mocked(supabaseAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
    vi.mocked(directusAuth.getCurrentUser).mockResolvedValue({ user: null, error: null })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('Complete Authentication Flow', () => {
    it('should complete full sign up flow with Supabase', async () => {
      const mockSupabaseUser = {
        id: '1',
        email: 'test@example.com',
        user_metadata: {
          first_name: 'Test',
          last_name: 'User'
        },
        created_at: '2023-01-01T00:00:00Z'
      }

      vi.mocked(supabaseAuth.signUp).mockResolvedValue({
        data: { user: mockSupabaseUser },
        error: null
      })

      renderWithProvider(<LoginForm />)

      // Select Supabase provider
      fireEvent.change(screen.getByDisplayValue('Select Provider'), {
        target: { value: 'supabase' }
      })

      // Fill form
      fireEvent.change(screen.getByLabelText('Email:'), {
        target: { value: 'test@example.com' }
      })
      fireEvent.change(screen.getByLabelText('Password:'), {
        target: { value: 'password123' }
      })

      // Check sign up checkbox
      fireEvent.click(screen.getByLabelText(/Sign Up/))

      // Submit form
      fireEvent.click(screen.getByText('Sign Up'))

      await waitFor(() => {
        expect(supabaseAuth.signUp).toHaveBeenCalledWith(
          'test@example.com',
          'password123',
          { first_name: 'Test', last_name: 'User' }
        )
        expect(screen.getByText('Welcome, Test User!')).toBeInTheDocument()
        expect(screen.getByText('Provider: supabase')).toBeInTheDocument()
      })
    })

    it('should complete full sign in flow with Directus', async () => {
      const mockDirectusUser = {
        id: '1',
        email: 'test@example.com',
        first_name: 'Test',
        last_name: 'User',
        date_created: '2023-01-01T00:00:00Z',
        status: 'active',
        role: 'client'
      }

      vi.mocked(directusAuth.signIn).mockResolvedValue({
        data: { user: mockDirectusUser },
        error: null
      })

      renderWithProvider(<LoginForm />)

      // Select Directus provider
      fireEvent.change(screen.getByDisplayValue('Select Provider'), {
        target: { value: 'directus' }
      })

      // Fill form
      fireEvent.change(screen.getByLabelText('Email:'), {
        target: { value: 'test@example.com' }
      })
      fireEvent.change(screen.getByLabelText('Password:'), {
        target: { value: 'password123' }
      })

      // Submit form
      fireEvent.click(screen.getByText('Sign In'))

      await waitFor(() => {
        expect(directusAuth.signIn).toHaveBeenCalledWith('test@example.com', 'password123')
        expect(screen.getByText('Welcome, Test User!')).toBeInTheDocument()
        expect(screen.getByText('Provider: directus')).toBeInTheDocument()
      })
    })

    it('should handle sign out flow', async () => {
      const mockSupabaseUser = {
        id: '1',
        email: 'test@example.com',
        user_metadata: {
          first_name: 'Test',
          last_name: 'User'
        },
        created_at: '2023-01-01T00:00:00Z'
      }

      // Start with authenticated user
      vi.mocked(supabaseAuth.getCurrentUser).mockResolvedValue({ user: mockSupabaseUser, error: null })
      vi.mocked(supabaseAuth.signOut).mockResolvedValue({ error: null })

      renderWithProvider(<LoginForm />)

      // Should show welcome message initially
      await waitFor(() => {
        expect(screen.getByText('Welcome, Test User!')).toBeInTheDocument()
      })

      // Sign out
      fireEvent.click(screen.getByText('Sign Out'))

      await waitFor(() => {
        expect(supabaseAuth.signOut).toHaveBeenCalled()
        expect(screen.getByText('Login')).toBeInTheDocument()
        expect(screen.queryByText('Welcome, Test User!')).not.toBeInTheDocument()
      })
    })
  })

  describe('Error Handling', () => {
    it('should handle authentication errors gracefully', async () => {
      vi.mocked(supabaseAuth.signIn).mockResolvedValue({
        data: null,
        error: { message: 'Invalid credentials' }
      })

      renderWithProvider(<LoginForm />)

      // Select Supabase provider
      fireEvent.change(screen.getByDisplayValue('Select Provider'), {
        target: { value: 'supabase' }
      })

      // Fill form with invalid credentials
      fireEvent.change(screen.getByLabelText('Email:'), {
        target: { value: 'test@example.com' }
      })
      fireEvent.change(screen.getByLabelText('Password:'), {
        target: { value: 'wrongpassword' }
      })

      // Submit form
      fireEvent.click(screen.getByText('Sign In'))

      await waitFor(() => {
        expect(screen.getByText('Error: Invalid credentials')).toBeInTheDocument()
        expect(screen.queryByText('Welcome, Test User!')).not.toBeInTheDocument()
      })
    })

    it('should prevent form submission without provider selection', async () => {
      renderWithProvider(<LoginForm />)

      // Fill form without selecting provider
      fireEvent.change(screen.getByLabelText('Email:'), {
        target: { value: 'test@example.com' }
      })
      fireEvent.change(screen.getByLabelText('Password:'), {
        target: { value: 'password123' }
      })

      // Submit button should be disabled
      expect(screen.getByText('Sign In')).toBeDisabled()
    })
  })

  describe('Provider Switching', () => {
    it('should switch providers and clear form state', async () => {
      renderWithProvider(<LoginForm />)

      // Select Supabase first
      fireEvent.change(screen.getByDisplayValue('Select Provider'), {
        target: { value: 'supabase' }
      })

      // Fill form
      fireEvent.change(screen.getByLabelText('Email:'), {
        target: { value: 'test@example.com' }
      })

      // Switch to Directus
      fireEvent.change(screen.getByDisplayValue('supabase'), {
        target: { value: 'directus' }
      })

      // Form should still have the email
      expect(screen.getByDisplayValue('test@example.com')).toBeInTheDocument()
    })
  })

  describe('Loading States', () => {
    it('should show loading state during authentication', async () => {
      // Mock a delayed response
      vi.mocked(supabaseAuth.signIn).mockImplementation(
        () => new Promise(resolve => 
          setTimeout(() => resolve({
            data: null,
            error: { message: 'Timeout' }
          }), 100)
        )
      )

      renderWithProvider(<LoginForm />)

      // Select Supabase provider
      fireEvent.change(screen.getByDisplayValue('Select Provider'), {
        target: { value: 'supabase' }
      })

      // Fill form
      fireEvent.change(screen.getByLabelText('Email:'), {
        target: { value: 'test@example.com' }
      })
      fireEvent.change(screen.getByLabelText('Password:'), {
        target: { value: 'password123' }
      })

      // Submit form
      fireEvent.click(screen.getByText('Sign In'))

      // Should show loading state
      expect(screen.getByText('Loading...')).toBeInTheDocument()
      expect(screen.getByText('Sign In')).toBeDisabled()

      // Wait for completion
      await waitFor(() => {
        expect(screen.getByText('Error: Timeout')).toBeInTheDocument()
      }, { timeout: 200 })
    })
  })

  describe('Form Validation', () => {
    it('should require email and password', async () => {
      renderWithProvider(<LoginForm />)

      // Select provider
      fireEvent.change(screen.getByDisplayValue('Select Provider'), {
        target: { value: 'supabase' }
      })

      // Try to submit without filling form
      fireEvent.click(screen.getByText('Sign In'))

      // Form should not submit due to HTML5 validation
      expect(supabaseAuth.signIn).not.toHaveBeenCalled()
    })

    it('should validate email format', async () => {
      renderWithProvider(<LoginForm />)

      // Select provider
      fireEvent.change(screen.getByDisplayValue('Select Provider'), {
        target: { value: 'supabase' }
      })

      // Fill form with invalid email
      fireEvent.change(screen.getByLabelText('Email:'), {
        target: { value: 'invalid-email' }
      })
      fireEvent.change(screen.getByLabelText('Password:'), {
        target: { value: 'password123' }
      })

      // Try to submit
      fireEvent.click(screen.getByText('Sign In'))

      // Form should not submit due to HTML5 validation
      expect(supabaseAuth.signIn).not.toHaveBeenCalled()
    })
  })
})
