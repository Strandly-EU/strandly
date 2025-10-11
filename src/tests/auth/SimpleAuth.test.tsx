import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from '../../App';

// Mock Clerk completely
vi.mock('@clerk/clerk-react', () => ({
  useUser: () => ({
    user: null,
    isLoaded: true,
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

// Mock all the API calls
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

describe('Simple Authentication System', () => {
  it('app renders without crashing', () => {
    render(
      <TestWrapper>
        <App />
      </TestWrapper>
    );

    // Use getAllByText and check that at least one exists
    expect(screen.getAllByText('Strandly')).toHaveLength(2);
  });

  it('shows client and stylist sign-in buttons', () => {
    render(
      <TestWrapper>
        <App />
      </TestWrapper>
    );

    expect(screen.getByText('Client Sign In')).toBeInTheDocument();
    expect(screen.getByText('Stylist Sign In')).toBeInTheDocument();
  });

    it('has proper navigation structure', () => {
      render(
        <TestWrapper>
          <App />
        </TestWrapper>
      );

      // Check main navigation - use getAllByText for elements that appear multiple times
      expect(screen.getAllByText('Home')).toHaveLength(2);
      expect(screen.getByText('Search')).toBeInTheDocument();
      expect(screen.getAllByText('Blog')).toHaveLength(2);
    });
});
