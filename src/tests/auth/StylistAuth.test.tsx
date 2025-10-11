import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ClerkProvider } from '@clerk/clerk-react';
import { BrowserRouter } from 'react-router-dom';
import { StylistAuthProvider } from '../../contexts/StylistAuthContext';
import StylistSignIn from '../../pages/auth/StylistSignIn';
import StylistDashboardSimple from '../../pages/stylist/StylistDashboardSimple';

// Mock Clerk
const mockClerkUser = {
  id: 'user_stylist123',
  firstName: 'Jane',
  lastName: 'Smith',
  primaryEmailAddress: { emailAddress: 'jane@example.com' },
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
    createUserProfile: jest.fn().mockResolvedValue({
      id: 'user_stylist123',
      email: 'jane@example.com',
      first_name: 'Jane',
      last_name: 'Smith',
      user_type: 'stylist',
    }),
    getStylists: jest.fn().mockResolvedValue([
      {
        stylist: {
          id: 'stylist_123',
          clerk_user_id: 'user_stylist123',
          business_name: 'Jane\'s Hair Studio',
          first_name: 'Jane',
          last_name: 'Smith',
        },
        profile: {
          id: 'user_stylist123',
          email: 'jane@example.com',
          first_name: 'Jane',
          last_name: 'Smith',
        }
      }
    ]),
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

describe('Stylist Authentication', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders stylist sign-in page correctly', () => {
    render(
      <TestWrapper>
        <StylistSignIn />
      </TestWrapper>
    );

    expect(screen.getByText('Sign in as Stylist')).toBeInTheDocument();
    expect(screen.getByText('Manage your business and connect with clients')).toBeInTheDocument();
    expect(screen.getByText('Looking for a stylist?')).toBeInTheDocument();
  });

  test('stylist auth context provides user data', async () => {
    const TestComponent = () => {
      const { user, isLoading } = useStylistAuth();
      
      if (isLoading) return <div>Loading...</div>;
      if (!user) return <div>No user</div>;
      
      return (
        <div>
          <div>User: {user.firstName} {user.lastName}</div>
          <div>Type: {user.userType}</div>
          <div>Has Profile: {user.stylistProfile ? 'Yes' : 'No'}</div>
        </div>
      );
    };

    render(
      <TestWrapper>
        <StylistAuthProvider>
          <TestComponent />
        </StylistAuthProvider>
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText('User: Jane Smith')).toBeInTheDocument();
      expect(screen.getByText('Type: stylist')).toBeInTheDocument();
      expect(screen.getByText('Has Profile: Yes')).toBeInTheDocument();
    });
  });

  test('stylist dashboard renders with user data', async () => {
    render(
      <TestWrapper>
        <StylistAuthProvider>
          <StylistDashboardSimple />
        </StylistAuthProvider>
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText('Welcome back, Jane!')).toBeInTheDocument();
      expect(screen.getByText('Manage your business and connect with clients')).toBeInTheDocument();
    });
  });

  test('shows complete profile prompt when no stylist profile exists', async () => {
    const { simpleDirectusApi } = require('../../lib/simple-directus-api');
    simpleDirectusApi.getStylists.mockResolvedValueOnce([]);

    render(
      <TestWrapper>
        <StylistAuthProvider>
          <StylistDashboardSimple />
        </StylistAuthProvider>
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText('Complete Your Profile')).toBeInTheDocument();
      expect(screen.getByText('Set up your stylist profile to start attracting clients')).toBeInTheDocument();
    });
  });

  test('handles authentication errors gracefully', async () => {
    const { simpleDirectusApi } = require('../../lib/simple-directus-api');
    simpleDirectusApi.createUserProfile.mockRejectedValueOnce(new Error('API Error'));

    const TestComponent = () => {
      const { user, isLoading, error } = useStylistAuth();
      
      if (isLoading) return <div>Loading...</div>;
      if (error) return <div>Error: {error}</div>;
      if (!user) return <div>No user</div>;
      
      return <div>User loaded</div>;
    };

    render(
      <TestWrapper>
        <StylistAuthProvider>
          <TestComponent />
        </StylistAuthProvider>
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByText('Error: Failed to load stylist profile')).toBeInTheDocument();
    });
  });
});
