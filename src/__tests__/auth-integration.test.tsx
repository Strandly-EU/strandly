import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HybridAuthProvider } from '@/contexts/HybridAuthContext';
import Login from '@/pages/Login';
import Signup from '@/pages/Signup';
import { supabase } from '@/lib/supabase';

// Mock Supabase
vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      signInWithPassword: vi.fn(),
    signUp: vi.fn(),
      signInWithOAuth: vi.fn(),
    signOut: vi.fn(),
      getSession: vi.fn(),
      onAuthStateChange: vi.fn(),
    },
  },
}));

const TestWrapper = ({ children }: { children: React.ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return (
    <QueryClientProvider client={queryClient}>
      <HybridAuthProvider>
        <BrowserRouter>
          {children}
        </BrowserRouter>
      </HybridAuthProvider>
    </QueryClientProvider>
  );
};

describe('Authentication Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('Login Page', () => {
    it('should render login form with OAuth buttons', () => {
      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      );

      expect(screen.getByText('Welcome Back')).toBeInTheDocument();
      expect(screen.getByText('Sign in to your Strandly account')).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Email Address' })).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Password' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Google' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Facebook' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
    });

    it('should handle email/password login', async () => {
      const mockSignIn = vi.fn().mockResolvedValue({
        data: { user: { id: '123', email: 'test@example.com' } },
        error: null,
      });
      (supabase.auth.signInWithPassword as any).mockImplementation(mockSignIn);

      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      );

      const emailInput = screen.getByRole('textbox', { name: 'Email Address' });
      const passwordInput = screen.getByRole('textbox', { name: 'Password' });
      const signInButton = screen.getByRole('button', { name: 'Sign In' });

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(signInButton);

      await waitFor(() => {
        expect(mockSignIn).toHaveBeenCalledWith({
        email: 'test@example.com',
          password: 'password123',
        });
      });
    });

    it('should handle Google OAuth login', async () => {
      const mockSignInWithOAuth = vi.fn().mockResolvedValue({
        data: { url: 'https://google.com/oauth' },
        error: null,
      });
      (supabase.auth.signInWithOAuth as any).mockImplementation(mockSignInWithOAuth);

      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      );

      const googleButton = screen.getByRole('button', { name: 'Google' });
      fireEvent.click(googleButton);

      await waitFor(() => {
        expect(mockSignInWithOAuth).toHaveBeenCalledWith({
          provider: 'google',
          options: {
            redirectTo: `${window.location.origin}/auth/callback`,
          },
        });
      });
    });

    it('should handle Facebook OAuth login', async () => {
      const mockSignInWithOAuth = vi.fn().mockResolvedValue({
        data: { url: 'https://facebook.com/oauth' },
        error: null,
      });
      (supabase.auth.signInWithOAuth as any).mockImplementation(mockSignInWithOAuth);

      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      );

      const facebookButton = screen.getByRole('button', { name: 'Facebook' });
      fireEvent.click(facebookButton);

      await waitFor(() => {
        expect(mockSignInWithOAuth).toHaveBeenCalledWith({
          provider: 'facebook',
          options: {
            redirectTo: `${window.location.origin}/auth/callback`,
          },
        });
      });
    });

    it('should show validation errors for empty fields', async () => {
      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      );

      const signInButton = screen.getByRole('button', { name: 'Sign In' });
      fireEvent.click(signInButton);

      await waitFor(() => {
        expect(screen.getByText('Email is required')).toBeInTheDocument();
        expect(screen.getByText('Password is required')).toBeInTheDocument();
      });
    });
  });

  describe('Signup Page', () => {
    it('should render signup options', () => {
      render(
        <TestWrapper>
          <Signup />
        </TestWrapper>
      );

      expect(screen.getByText('Join Strandly')).toBeInTheDocument();
      expect(screen.getByText("I'm a Stylist")).toBeInTheDocument();
      expect(screen.getByText("I'm a Client")).toBeInTheDocument();
    });

    it('should handle stylist signup', async () => {
      const mockSignUp = vi.fn().mockResolvedValue({
        data: { user: { id: '123', email: 'stylist@example.com' } },
        error: null,
      });
      (supabase.auth.signUp as any).mockImplementation(mockSignUp);

      render(
        <TestWrapper>
          <Signup />
        </TestWrapper>
      );

      const stylistCard = screen.getByText("I'm a Stylist");
      fireEvent.click(stylistCard);

      await waitFor(() => {
        expect(screen.getByText('Create Stylist Account')).toBeInTheDocument();
      });

      const firstNameInput = screen.getByRole('textbox', { name: 'First Name *' });
      const lastNameInput = screen.getByRole('textbox', { name: 'Last Name *' });
      const emailInput = screen.getByRole('textbox', { name: 'Email Address *' });
      const passwordInput = screen.getByRole('textbox', { name: 'Password *' });
      const confirmPasswordInput = screen.getByRole('textbox', { name: 'Confirm Password *' });
      const locationInput = screen.getByRole('textbox', { name: 'Location (City, Country) *' });
      const bioInput = screen.getByRole('textbox', { name: 'Bio *' });

      fireEvent.change(firstNameInput, { target: { value: 'John' } });
      fireEvent.change(lastNameInput, { target: { value: 'Doe' } });
      fireEvent.change(emailInput, { target: { value: 'stylist@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.change(confirmPasswordInput, { target: { value: 'password123' } });
      fireEvent.change(locationInput, { target: { value: 'London, UK' } });
      fireEvent.change(bioInput, { target: { value: 'Professional hair stylist' } });

      const createButton = screen.getByRole('button', { name: 'Create Stylist Account' });
      fireEvent.click(createButton);

      await waitFor(() => {
        expect(mockSignUp).toHaveBeenCalledWith({
          email: 'stylist@example.com',
          password: 'password123',
          options: {
            data: {
              first_name: 'John',
              last_name: 'Doe',
              user_type: 'stylist',
              phone: '',
              location: 'London, UK',
              specialties: [],
              experience: '',
              bio: 'Professional hair stylist',
            },
          },
        });
      });
    });

    it('should handle client signup', async () => {
      const mockSignUp = vi.fn().mockResolvedValue({
        data: { user: { id: '123', email: 'client@example.com' } },
        error: null,
      });
      (supabase.auth.signUp as any).mockImplementation(mockSignUp);

      render(
        <TestWrapper>
          <Signup />
        </TestWrapper>
      );

      const clientCard = screen.getByText("I'm a Client");
      fireEvent.click(clientCard);

      await waitFor(() => {
        expect(screen.getByText('Create Client Account')).toBeInTheDocument();
      });

      const firstNameInput = screen.getByRole('textbox', { name: 'First Name *' });
      const lastNameInput = screen.getByRole('textbox', { name: 'Last Name *' });
      const emailInput = screen.getByRole('textbox', { name: 'Email Address *' });
      const passwordInput = screen.getByRole('textbox', { name: 'Password *' });
      const confirmPasswordInput = screen.getByRole('textbox', { name: 'Confirm Password *' });
      const locationInput = screen.getByRole('textbox', { name: 'Location (City, Country) *' });

      fireEvent.change(firstNameInput, { target: { value: 'Jane' } });
      fireEvent.change(lastNameInput, { target: { value: 'Smith' } });
      fireEvent.change(emailInput, { target: { value: 'client@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.change(confirmPasswordInput, { target: { value: 'password123' } });
      fireEvent.change(locationInput, { target: { value: 'Paris, France' } });

      const createButton = screen.getByRole('button', { name: 'Create Client Account' });
      fireEvent.click(createButton);

      await waitFor(() => {
        expect(mockSignUp).toHaveBeenCalledWith({
          email: 'client@example.com',
          password: 'password123',
          options: {
            data: {
              first_name: 'Jane',
              last_name: 'Smith',
              user_type: 'client',
              phone: '',
              location: 'Paris, France',
              hairType: '',
              preferredServices: [],
            },
          },
        });
      });
    });
  });

  describe('OAuth Callback', () => {
    it('should handle OAuth callback successfully', async () => {
      const mockGetSession = vi.fn().mockResolvedValue({
        data: { session: { user: { id: '123', email: 'test@example.com' } } },
        error: null,
      });
      (supabase.auth.getSession as any).mockImplementation(mockGetSession);

      // Mock window.location.origin
      Object.defineProperty(window, 'location', {
        value: { origin: 'http://localhost:8081' },
        writable: true,
      });

      render(
        <TestWrapper>
          <div>OAuth Callback Test</div>
        </TestWrapper>
      );

      await waitFor(() => {
        expect(mockGetSession).toHaveBeenCalled();
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle login errors gracefully', async () => {
      const mockSignIn = vi.fn().mockResolvedValue({
        data: null,
        error: { message: 'Invalid credentials' },
      });
      (supabase.auth.signInWithPassword as any).mockImplementation(mockSignIn);

      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      );

      const emailInput = screen.getByRole('textbox', { name: 'Email Address' });
      const passwordInput = screen.getByRole('textbox', { name: 'Password' });
      const signInButton = screen.getByRole('button', { name: 'Sign In' });

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'wrongpassword' } });
      fireEvent.click(signInButton);

      await waitFor(() => {
        expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
      });
    });

    it('should handle signup errors gracefully', async () => {
      const mockSignUp = vi.fn().mockResolvedValue({
            data: null,
        error: { message: 'Email already exists' },
      });
      (supabase.auth.signUp as any).mockImplementation(mockSignUp);

      render(
        <TestWrapper>
          <Signup />
        </TestWrapper>
      );

      const stylistCard = screen.getByText("I'm a Stylist");
      fireEvent.click(stylistCard);

      await waitFor(() => {
        expect(screen.getByText('Create Stylist Account')).toBeInTheDocument();
      });

      // Fill form and submit
      const firstNameInput = screen.getByRole('textbox', { name: 'First Name *' });
      const lastNameInput = screen.getByRole('textbox', { name: 'Last Name *' });
      const emailInput = screen.getByRole('textbox', { name: 'Email Address *' });
      const passwordInput = screen.getByRole('textbox', { name: 'Password *' });
      const confirmPasswordInput = screen.getByRole('textbox', { name: 'Confirm Password *' });
      const locationInput = screen.getByRole('textbox', { name: 'Location (City, Country) *' });
      const bioInput = screen.getByRole('textbox', { name: 'Bio *' });

      fireEvent.change(firstNameInput, { target: { value: 'John' } });
      fireEvent.change(lastNameInput, { target: { value: 'Doe' } });
      fireEvent.change(emailInput, { target: { value: 'existing@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.change(confirmPasswordInput, { target: { value: 'password123' } });
      fireEvent.change(locationInput, { target: { value: 'London, UK' } });
      fireEvent.change(bioInput, { target: { value: 'Professional hair stylist' } });

      const createButton = screen.getByRole('button', { name: 'Create Stylist Account' });
      fireEvent.click(createButton);

      await waitFor(() => {
        expect(screen.getByText('Email already exists')).toBeInTheDocument();
      });
    });
  });
});