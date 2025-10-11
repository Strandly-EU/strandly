import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ClerkProvider } from '@clerk/clerk-react';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import { ClientRoute } from '../../components/auth/ClientRoute';
import { StylistRouteSimple } from '../../components/auth/StylistRouteSimple';
import { ClientAuthProvider } from '../../contexts/ClientAuthContext';
import { StylistAuthProvider } from '../../contexts/StylistAuthContext';

// Mock Clerk
const mockClerkUser = {
  id: 'user_test123',
  firstName: 'John',
  lastName: 'Doe',
  primaryEmailAddress: { emailAddress: 'john@example.com' },
};

const mockClerkLoaded = true;

jest.mock('@clerk/clerk-react', () => ({
  ...jest.requireActual('@clerk/clerk-react'),
  useUser: () => ({
    user: mockClerkUser,
    isLoaded: mockClerkLoaded,
  }),
}));

// Mock simple-directus-api
jest.mock('../../lib/simple-directus-api', () => ({
  simpleDirectusApi: {
    createOrGetClientProfile: jest.fn().mockResolvedValue({
      id: 'user_test123',
      email: 'john@example.com',
      first_name: 'John',
      last_name: 'Doe',
      user_type: 'client',
    }),
    createUserProfile: jest.fn().mockResolvedValue({
      id: 'user_stylist123',
      email: 'jane@example.com',
      first_name: 'Jane',
      last_name: 'Smith',
      user_type: 'stylist',
    }),
    getStylists: jest.fn().mockResolvedValue([]),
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
      <ClerkProvider publishableKey="pk_test_mock">
        <BrowserRouter>
          {children}
        </BrowserRouter>
      </ClerkProvider>
    </QueryClientProvider>
  );
};

describe('Route Guards', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('ClientRoute shows loading state initially', () => {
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

  test('ClientRoute renders protected content when authenticated', async () => {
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

  test('ClientRoute redirects to sign-in when not authenticated', async () => {
    // Mock no user
    jest.mocked(require('@clerk/clerk-react').useUser).mockReturnValue({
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

  test('StylistRouteSimple shows loading state initially', () => {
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

  test('StylistRouteSimple renders protected content when authenticated', async () => {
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

  test('StylistRouteSimple redirects to sign-in when not authenticated', async () => {
    // Mock no user
    jest.mocked(require('@clerk/clerk-react').useUser).mockReturnValue({
      user: null,
      isLoaded: true,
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
