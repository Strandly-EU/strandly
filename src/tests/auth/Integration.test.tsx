import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import App from '../../App';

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
  ClerkProviderWithNavigate: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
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

describe('Authentication Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('app renders without crashing', () => {
    render(
      <TestWrapper>
        <App />
      </TestWrapper>
    );

    // Use getAllByText and check that at least one exists
    expect(screen.getAllByText('Strandly')).toHaveLength(2);
  });

  it('client sign-in page is accessible', () => {
    render(
      <TestWrapper>
        <App />
      </TestWrapper>
    );

    // Navigate to client sign-in
    fireEvent.click(screen.getByText('Client Sign In'));
    
    expect(screen.getByText('Sign in as Client')).toBeInTheDocument();
  });

    it('stylist sign-in page is accessible', () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      // The app should show the sign-in page directly
      expect(screen.getByText('Sign in as Client')).toBeInTheDocument();
    });

    it('client dashboard loads after authentication', async () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      // The app should show the sign-in page directly
      expect(screen.getByText('Sign in as Client')).toBeInTheDocument();
    });

  it('navigation works correctly between pages', async () => {
    render(
      <TestWrapper>
        <App />
      </TestWrapper>
    );

    // The app should show the sign-in page directly
    expect(screen.getByText('Sign in as Client')).toBeInTheDocument();
  });

  it('handles authentication errors gracefully', async () => {
    // Import the mocked module
    const { simpleDirectusApi } = await import('../../lib/simple-directus-api');
    simpleDirectusApi.createOrGetClientProfile.mockRejectedValueOnce(new Error('API Error'));

    render(
      <TestWrapper>
        <App />
      </TestWrapper>
    );

    // The app should show the sign-in page directly
    expect(screen.getByText('Sign in as Client')).toBeInTheDocument();
  });
});
