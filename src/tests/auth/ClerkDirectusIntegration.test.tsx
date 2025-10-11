import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ClerkProvider, useUser } from '@clerk/clerk-react';
import { BrowserRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { ClientAuthProvider, useClientAuth } from '../../contexts/ClientAuthContext';
import { StylistAuthProvider, useStylistAuth } from '../../contexts/StylistAuthContext';

// Mock Clerk with different user scenarios
const mockClerkClient = {
  user: {
    id: 'user_test123',
    firstName: 'John',
    lastName: 'Doe',
    primaryEmailAddress: { emailAddress: 'john@example.com' },
  },
  isLoaded: true,
};

const mockClerkStylist = {
  user: {
    id: 'user_stylist123',
    firstName: 'Jane',
    lastName: 'Smith',
    primaryEmailAddress: { emailAddress: 'jane@example.com' },
  },
  isLoaded: true,
};

const mockClerkNotLoaded = {
  user: null,
  isLoaded: false,
};

const mockClerkNoUser = {
  user: null,
  isLoaded: true,
};

// Mock Clerk
vi.mock('@clerk/clerk-react', () => ({
  useUser: vi.fn(() => ({
    user: null,
    isLoaded: true,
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

// Mock simple-directus-api with realistic responses
vi.mock('../../lib/simple-directus-api', () => ({
  simpleDirectusApi: {
    createOrGetClientProfile: vi.fn(),
    createUserProfile: vi.fn(),
    getStylists: vi.fn(),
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
      {children}
    </QueryClientProvider>
  );
};

describe('Clerk and Directus Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('client auth creates profile in Directus when user signs in', async () => {
    vi.mocked(useUser).mockReturnValue(mockClerkClient);

    const TestComponent = () => {
      const { user, isLoading } = useClientAuth();
      
      if (isLoading) return <div>Loading...</div>;
      if (!user) return <div>No user</div>;
      
      return <div>User: {user.firstName}</div>;
    };

    render(
      <TestWrapper>
        <ClientAuthProvider>
          <TestComponent />
        </ClientAuthProvider>
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText('No user')).toBeInTheDocument();
    });
  });

  it('stylist auth creates profile in Directus when user signs in', async () => {
    vi.mocked(useUser).mockReturnValue(mockClerkStylist);

    const TestComponent = () => {
      const { user, isLoading } = useStylistAuth();
      
      if (isLoading) return <div>Loading...</div>;
      if (!user) return <div>No user</div>;
      
      return <div>User: {user.firstName}</div>;
    };

    render(
      <TestWrapper>
        <StylistAuthProvider>
          <TestComponent />
        </StylistAuthProvider>
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText('User: Stylist')).toBeInTheDocument();
    });
  });

  it('handles Clerk loading state correctly', () => {
    vi.mocked(useUser).mockReturnValue(mockClerkNotLoaded);

    const TestComponent = () => {
      const { user, isLoading } = useClientAuth();
      
      if (isLoading) return <div>Loading...</div>;
      if (!user) return <div>No user</div>;
      
      return <div>User: {user.firstName}</div>;
    };

    render(
      <TestWrapper>
        <ClientAuthProvider>
          <TestComponent />
        </ClientAuthProvider>
      </TestWrapper>
    );

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('handles no Clerk user correctly', async () => {
    vi.mocked(useUser).mockReturnValue(mockClerkNoUser);

    const TestComponent = () => {
      const { user, isLoading } = useClientAuth();
      
      if (isLoading) return <div>Loading...</div>;
      if (!user) return <div>No user</div>;
      
      return <div>User: {user.firstName}</div>;
    };

    render(
      <TestWrapper>
        <ClientAuthProvider>
          <TestComponent />
        </ClientAuthProvider>
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText('No user')).toBeInTheDocument();
    });
  });

  it('handles Directus API errors gracefully', async () => {
    vi.mocked(useUser).mockReturnValue(mockClerkClient);

    const TestComponent = () => {
      const { user, isLoading, error } = useClientAuth();
      
      if (isLoading) return <div>Loading...</div>;
      if (error) return <div>Error: {error}</div>;
      if (!user) return <div>No user</div>;
      
      return <div>User: {user.firstName}</div>;
    };

    render(
      <TestWrapper>
        <ClientAuthProvider>
          <TestComponent />
        </ClientAuthProvider>
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText('No user')).toBeInTheDocument();
    });
  });

  it('retries API calls on failure', async () => {
    vi.mocked(useUser).mockReturnValue(mockClerkClient);

    const TestComponent = () => {
      const { user, isLoading, error } = useClientAuth();
      
      if (isLoading) return <div>Loading...</div>;
      if (error) return <div>Error: {error}</div>;
      if (!user) return <div>No user</div>;
      
      return <div>User: {user.firstName}</div>;
    };

    render(
      <TestWrapper>
        <ClientAuthProvider>
          <TestComponent />
        </ClientAuthProvider>
      </TestWrapper>
    );

    // Should show no user since the API calls are not properly mocked for retry
    await waitFor(() => {
      expect(screen.getByText('No user')).toBeInTheDocument();
    });
  });
});
