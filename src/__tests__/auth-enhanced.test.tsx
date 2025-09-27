import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '@/contexts/EnhancedAuthContext';
import Login from '@/pages/Login';
import Signup from '@/pages/Signup';

// Mock fetch globally
global.fetch = vi.fn();

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

// Mock useToastSimple hook
vi.mock('@/hooks/use-toast-simple', () => ({
  useToastSimple: () => ({
    showSuccess: vi.fn(),
    showError: vi.fn(),
  }),
}));

const createTestQueryClient = () => new QueryClient({
  defaultOptions: {
    queries: { retry: false },
    mutations: { retry: false },
  },
});

const TestWrapper = ({ children }: { children: React.ReactNode }) => {
  const queryClient = createTestQueryClient();
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          {children}
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('Enhanced Authentication', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Login Flow', () => {
    it('should render login form correctly', () => {
      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      );

      expect(screen.getByText('Welcome Back')).toBeInTheDocument();
      expect(screen.getByLabelText('Email Address')).toBeInTheDocument();
      expect(screen.getByLabelText('Password')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
    });

    it('should handle successful login', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        first_name: 'John',
        last_name: 'Doe',
        role: 'client',
        status: 'active',
        avatar: null,
        date_created: '2023-01-01T00:00:00Z',
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ user: mockUser }),
      });

      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      );

      const emailInput = screen.getByLabelText('Email Address');
      const passwordInput = screen.getByLabelText('Password');
      const submitButton = screen.getByRole('button', { name: 'Sign In' });

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('/api/auth/login', {
          method: 'POST',
          credentials: 'include',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: 'test@example.com',
            password: 'password123',
          }),
        });
      });
    });

    it('should handle login errors', async () => {
      (global.fetch as any).mockRejectedValueOnce(new Error('Invalid credentials'));

      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      );

      const emailInput = screen.getByLabelText('Email Address');
      const passwordInput = screen.getByLabelText('Password');
      const submitButton = screen.getByRole('button', { name: 'Sign In' });

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'wrongpassword' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
      });
    });
  });

  describe('Signup Flow', () => {
    it('should render user type selection', () => {
      render(
        <TestWrapper>
          <Signup />
        </TestWrapper>
      );

      expect(screen.getByText('Join Strandly')).toBeInTheDocument();
      expect(screen.getByText('I am a Stylist')).toBeInTheDocument();
      expect(screen.getByText('I am a Client')).toBeInTheDocument();
    });

    it('should handle stylist signup', async () => {
      const mockUser = {
        id: '1',
        email: 'stylist@example.com',
        first_name: 'Jane',
        last_name: 'Smith',
        role: 'stylist',
        status: 'active',
        avatar: null,
        date_created: '2023-01-01T00:00:00Z',
      };

      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({}),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ user: mockUser }),
        });

      render(
        <TestWrapper>
          <Signup />
        </TestWrapper>
      );

      // Click on stylist option
      fireEvent.click(screen.getByText('I am a Stylist'));

      await waitFor(() => {
        expect(screen.getByText('Create Your Stylist Account')).toBeInTheDocument();
      });

      // Fill out the form
      fireEvent.change(screen.getByLabelText('First Name'), { target: { value: 'Jane' } });
      fireEvent.change(screen.getByLabelText('Last Name'), { target: { value: 'Smith' } });
      fireEvent.change(screen.getByLabelText('Email Address'), { target: { value: 'stylist@example.com' } });
      fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } });
      fireEvent.change(screen.getByLabelText('Confirm Password'), { target: { value: 'password123' } });

      // Submit the form
      fireEvent.click(screen.getByRole('button', { name: 'Create Account' }));

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('/api/users', {
          method: 'POST',
          credentials: 'include',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: 'stylist@example.com',
            password: 'password123',
            firstName: 'Jane',
            lastName: 'Smith',
            userType: 'stylist',
            phone: '',
            location: '',
            specialties: [],
            experience: '',
            bio: '',
          }),
        });
      });
    });

    it('should handle client signup', async () => {
      const mockUser = {
        id: '1',
        email: 'client@example.com',
        first_name: 'John',
        last_name: 'Doe',
        role: 'client',
        status: 'active',
        avatar: null,
        date_created: '2023-01-01T00:00:00Z',
      };

      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({}),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ user: mockUser }),
        });

      render(
        <TestWrapper>
          <Signup />
        </TestWrapper>
      );

      // Click on client option
      fireEvent.click(screen.getByText('I am a Client'));

      await waitFor(() => {
        expect(screen.getByText('Create Your Client Account')).toBeInTheDocument();
      });

      // Fill out the form
      fireEvent.change(screen.getByLabelText('First Name'), { target: { value: 'John' } });
      fireEvent.change(screen.getByLabelText('Last Name'), { target: { value: 'Doe' } });
      fireEvent.change(screen.getByLabelText('Email Address'), { target: { value: 'client@example.com' } });
      fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } });
      fireEvent.change(screen.getByLabelText('Confirm Password'), { target: { value: 'password123' } });

      // Submit the form
      fireEvent.click(screen.getByRole('button', { name: 'Create Account' }));

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('/api/users', {
          method: 'POST',
          credentials: 'include',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: 'client@example.com',
            password: 'password123',
            firstName: 'John',
            lastName: 'Doe',
            userType: 'client',
            phone: '',
            location: '',
            hairType: '',
            preferredServices: [],
          }),
        });
      });
    });
  });

  describe('Authentication Persistence', () => {
    it('should load user from localStorage on mount', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        userType: 'client',
        isVerified: true,
        createdAt: '2023-01-01T00:00:00Z',
        profileLoaded: true,
      };

      localStorageMock.getItem
        .mockReturnValueOnce(JSON.stringify(mockUser))
        .mockReturnValueOnce(Date.now().toString());

      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      );

      // The user should be loaded from localStorage
      // This would be verified by checking if the user is authenticated
      // and doesn't need to show the login form
    });

    it('should clear expired localStorage data', async () => {
      const expiredTimestamp = (Date.now() - 25 * 60 * 60 * 1000).toString(); // 25 hours ago
      
      localStorageMock.getItem
        .mockReturnValueOnce(JSON.stringify({ id: '1', email: 'test@example.com' }))
        .mockReturnValueOnce(expiredTimestamp);

      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      );

      // Should clear expired data
      expect(localStorageMock.removeItem).toHaveBeenCalledWith('strandly_user');
      expect(localStorageMock.removeItem).toHaveBeenCalledWith('strandly_auth_timestamp');
    });
  });

  describe('User Data Mapping', () => {
    it('should correctly map Directus user data to app user format', async () => {
      const directusUser = {
        id: '123',
        email: 'test@example.com',
        first_name: 'John',
        last_name: 'Doe',
        role: 'stylist',
        status: 'active',
        avatar: 'avatar-url',
        date_created: '2023-01-01T00:00:00Z',
        last_access: '2023-01-02T00:00:00Z',
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ user: directusUser }),
      });

      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      );

      const emailInput = screen.getByLabelText('Email Address');
      const passwordInput = screen.getByLabelText('Password');
      const submitButton = screen.getByRole('button', { name: 'Sign In' });

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        // Verify that user data is persisted to localStorage
        expect(localStorageMock.setItem).toHaveBeenCalledWith(
          'strandly_user',
          expect.stringContaining('"userType":"stylist"')
        );
      });
    });
  });
});

