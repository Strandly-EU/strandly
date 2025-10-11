import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ClerkProvider } from '@clerk/clerk-react';
import { BrowserRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { ClientAuthProvider, useClientAuth } from '../../contexts/ClientAuthContext';
import ClientSignIn from '../../pages/auth/ClientSignIn';
import ClientDashboard from '../../pages/client/ClientDashboard';

// Mock Clerk
const mockClerkUser = {
  id: 'user_test123',
  firstName: 'John',
  lastName: 'Doe',
  primaryEmailAddress: { emailAddress: 'john@example.com' },
};

const mockClerkLoaded = true;

vi.mock('@clerk/clerk-react', () => ({
  useUser: () => ({
    user: mockClerkUser,
    isLoaded: mockClerkLoaded,
  }),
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
      <BrowserRouter>
        {children}
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('Client Authentication', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders client sign-in page correctly', () => {
    render(
      <TestWrapper>
        <ClientSignIn />
      </TestWrapper>
    );

    expect(screen.getByText('Sign in as Client')).toBeInTheDocument();
    expect(screen.getByText('Access your favorite stylists and book appointments')).toBeInTheDocument();
    expect(screen.getByText('Are you a stylist?')).toBeInTheDocument();
  });

  it('client auth context provides user data', async () => {
    const TestComponent = () => {
      const { user, isLoading } = useClientAuth();
      
      if (isLoading) return <div>Loading...</div>;
      if (!user) return <div>No user</div>;
      
      return (
        <div>
          <div>User: {user.firstName} {user.lastName}</div>
          <div>Type: {user.userType}</div>
        </div>
      );
    };

    render(
      <TestWrapper>
        <ClientAuthProvider>
          <TestComponent />
        </ClientAuthProvider>
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText('User: John Doe')).toBeInTheDocument();
      expect(screen.getByText('Type: client')).toBeInTheDocument();
    });
  });

  it('client dashboard renders with user data', async () => {
    render(
      <TestWrapper>
        <ClientAuthProvider>
          <ClientDashboard />
        </ClientAuthProvider>
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText('Welcome back, John!')).toBeInTheDocument();
      expect(screen.getByText('Discover amazing stylists and book your next appointment')).toBeInTheDocument();
    });
  });

  it('handles authentication errors gracefully', async () => {
    const { simpleDirectusApi } = await import('../../lib/simple-directus-api');
    vi.mocked(simpleDirectusApi.createOrGetClientProfile).mockRejectedValueOnce(new Error('API Error'));

    const TestComponent = () => {
      const { user, isLoading, error } = useClientAuth();
      
      if (isLoading) return <div>Loading...</div>;
      if (error) return <div>Error: {error}</div>;
      if (!user) return <div>No user</div>;
      
      return <div>User loaded</div>;
    };

    render(
      <TestWrapper>
        <ClientAuthProvider>
          <TestComponent />
        </ClientAuthProvider>
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText('Error: Failed to load client profile')).toBeInTheDocument();
    });
  });
});
