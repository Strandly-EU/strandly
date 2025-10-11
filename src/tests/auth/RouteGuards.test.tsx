import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ClerkProvider, useUser } from '@clerk/clerk-react';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { ClientRoute } from '../../components/auth/ClientRoute';
import { StylistRouteSimple } from '../../components/auth/StylistRouteSimple';
import { ClientAuthProvider } from '../../contexts/ClientAuthContext';
import { StylistAuthProvider, useStylistAuth } from '../../contexts/StylistAuthContext';

// Mock Clerk
const mockClerkUser = {
  id: 'user_test123',
  firstName: 'John',
  lastName: 'Doe',
  primaryEmailAddress: { emailAddress: 'john@example.com' },
};

const mockClerkLoaded = true;

vi.mock('@clerk/clerk-react', () => ({
  ...vi.importActual('@clerk/clerk-react'),
  useUser: vi.fn(() => ({
    user: mockClerkUser,
    isLoaded: mockClerkLoaded,
  })),
  useAuth: () => ({
    isSignedIn: false,
    signIn: vi.fn(),
    signOut: vi.fn(),
  }),
  ClerkProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  UserButton: ({ afterSignOutUrl, appearance }: any) => (
    <div 
      data-testid="user-button"
      data-after-sign-out-url={afterSignOutUrl}
      data-appearance={JSON.stringify(appearance)}
    >
      User Button
    </div>
  ),
  SignIn: ({ afterSignInUrl, afterSignUpUrl }: { afterSignInUrl: string; afterSignUpUrl: string }) => (
    <div data-testid="clerk-signin">
      <div>Sign In Component</div>
      <div>After Sign In: {afterSignInUrl}</div>
      <div>After Sign Up: {afterSignUpUrl}</div>
    </div>
  ),
}));

// Mock simple-directus-api
vi.mock('../../lib/simple-directus-api', () => ({
  simpleDirectusApi: {
    createOrGetClientProfile: vi.fn().mockResolvedValue({
      id: 'user_test123',
      email: 'john@example.com',
      first_name: 'John',
      last_name: 'Doe',
      user_type: 'client',
    }),
    createUserProfile: vi.fn().mockResolvedValue({
      id: 'user_stylist123',
      email: 'jane@example.com',
      first_name: 'Jane',
      last_name: 'Smith',
      user_type: 'stylist',
    }),
    getStylists: vi.fn().mockResolvedValue([]),
  },
}));

// Mock StylistAuthProvider
vi.mock('../../contexts/StylistAuthContext', () => ({
  StylistAuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useStylistAuth: vi.fn(() => ({
    user: null,
    isLoading: true,
    error: null,
    refetch: vi.fn(),
    hasPermission: vi.fn(() => true),
    hasRole: vi.fn(() => true),
  })),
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
      {children}
    </QueryClientProvider>
  );
};

describe('Route Guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('ClientRoute shows loading state initially', () => {
    render(
      <TestWrapper>
        <ClientAuthProvider>
          <ClientRoute>
            <div>Protected Content</div>
          </ClientRoute>
        </ClientAuthProvider>
      </TestWrapper>
    );

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('ClientRoute renders protected content when authenticated', async () => {
    render(
      <TestWrapper>
        <ClientAuthProvider>
          <ClientRoute>
            <div>Protected Content</div>
          </ClientRoute>
        </ClientAuthProvider>
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText('Protected Content')).toBeInTheDocument();
    });
  });

  it('ClientRoute redirects to sign-in when not authenticated', async () => {
    // Mock no user
    vi.mocked(useUser).mockReturnValue({
      user: null,
      isLoaded: true,
    });

    render(
      <MemoryRouter>
        <TestWrapper>
          <ClientAuthProvider>
            <ClientRoute>
              <div>Protected Content</div>
            </ClientRoute>
          </ClientAuthProvider>
        </TestWrapper>
      </MemoryRouter>
    );

    await waitFor(() => {
      // Should redirect to sign-in (this would be handled by Navigate component)
      expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    });
  });

  it('StylistRouteSimple shows loading state initially', () => {
    render(
      <TestWrapper>
        <StylistAuthProvider>
          <StylistRouteSimple>
            <div>Protected Stylist Content</div>
          </StylistRouteSimple>
        </StylistAuthProvider>
      </TestWrapper>
    );

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('StylistRouteSimple renders protected content when authenticated', async () => {
    // Mock authenticated user
    vi.mocked(useStylistAuth).mockReturnValue({
      user: {
        id: 'stylist_123',
        email: 'stylist@example.com',
        firstName: 'Stylist',
        lastName: 'User',
        userType: 'stylist',
        directusId: 'stylist_123',
        phone: '+1234567890',
        avatar: null,
        bio: 'Professional stylist',
        isVerified: true,
        status: 'active',
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      hasPermission: vi.fn(() => true),
      hasRole: vi.fn(() => true),
    });

    render(
      <TestWrapper>
        <StylistAuthProvider>
          <StylistRouteSimple>
            <div>Protected Stylist Content</div>
          </StylistRouteSimple>
        </StylistAuthProvider>
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText('Protected Stylist Content')).toBeInTheDocument();
    });
  });

  it('StylistRouteSimple redirects to sign-in when not authenticated', async () => {
    // Mock no user for StylistAuth
    vi.mocked(useStylistAuth).mockReturnValue({
      user: null,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      hasPermission: vi.fn(() => true),
      hasRole: vi.fn(() => true),
    });

    render(
      <MemoryRouter>
        <TestWrapper>
          <StylistAuthProvider>
            <StylistRouteSimple>
              <div>Protected Stylist Content</div>
            </StylistRouteSimple>
          </StylistAuthProvider>
        </TestWrapper>
      </MemoryRouter>
    );

    await waitFor(() => {
      // Should redirect to sign-in (this would be handled by Navigate component)
      expect(screen.queryByText('Protected Stylist Content')).not.toBeInTheDocument();
    });
  });
});
