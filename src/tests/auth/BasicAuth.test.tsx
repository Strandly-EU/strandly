import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import ClientSignIn from '../../pages/auth/ClientSignIn';
import StylistSignIn from '../../pages/auth/StylistSignIn';

// Mock Clerk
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
  SignIn: ({ afterSignInUrl, afterSignUpUrl }: { afterSignInUrl: string; afterSignUpUrl: string }) => (
    <div data-testid="clerk-signin">
      <div>Sign In Component</div>
      <div>After Sign In: {afterSignInUrl}</div>
      <div>After Sign Up: {afterSignUpUrl}</div>
    </div>
  ),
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

describe('Basic Authentication Pages', () => {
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
    expect(screen.getByTestId('clerk-signin')).toBeInTheDocument();
  });

  it('renders stylist sign-in page correctly', () => {
    render(
      <TestWrapper>
        <StylistSignIn />
      </TestWrapper>
    );

    expect(screen.getByText('Sign in as Stylist')).toBeInTheDocument();
    expect(screen.getByText('Manage your business and connect with clients')).toBeInTheDocument();
    expect(screen.getByText('Looking for a stylist?')).toBeInTheDocument();
    expect(screen.getByTestId('clerk-signin')).toBeInTheDocument();
  });

  it('client sign-in has correct redirect URLs', () => {
    render(
      <TestWrapper>
        <ClientSignIn />
      </TestWrapper>
    );

    expect(screen.getByText('After Sign In: /discovery')).toBeInTheDocument();
    expect(screen.getByText('After Sign Up: /discovery')).toBeInTheDocument();
  });

  it('stylist sign-in has correct redirect URLs', () => {
    render(
      <TestWrapper>
        <StylistSignIn />
      </TestWrapper>
    );

    expect(screen.getByText('After Sign In: /stylist/dashboard')).toBeInTheDocument();
    expect(screen.getByText('After Sign Up: /stylist/onboarding')).toBeInTheDocument();
  });
});
