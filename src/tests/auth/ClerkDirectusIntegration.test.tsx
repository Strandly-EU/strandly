import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ClerkProvider } from '@clerk/clerk-react';
import { BrowserRouter } from 'react-router-dom';
import { ClientAuthProvider } from '../../contexts/ClientAuthContext';
import { StylistAuthProvider } from '../../contexts/StylistAuthContext';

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

// Mock simple-directus-api with realistic responses
const mockDirectusApi = {
  createOrGetClientProfile: jest.fn(),
  createUserProfile: jest.fn(),
  getStylists: jest.fn(),
};

jest.mock('../../lib/simple-directus-api', () => ({
  simpleDirectusApi: mockDirectusApi,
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

describe('Clerk and Directus Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDirectusApi.createOrGetClientProfile.mockResolvedValue({
      id: 'user_test123',
      email: 'john@example.com',
      first_name: 'John',
      last_name: 'Doe',
      user_type: 'client',
    });
    mockDirectusApi.createUserProfile.mockResolvedValue({
      id: 'user_stylist123',
      email: 'jane@example.com',
      first_name: 'Jane',
      last_name: 'Smith',
      user_type: 'stylist',
    });
    mockDirectusApi.getStylists.mockResolvedValue([]);
  });

  test('client auth creates profile in Directus when user signs in', async () => {
    jest.mocked(require('@clerk/clerk-react').useUser).mockReturnValue(mockClerkClient);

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
      expect(mockDirectusApi.createOrGetClientProfile).toHaveBeenCalledWith({
        id: 'user_test123',
        email: 'john@example.com',
        first_name: 'John',
        last_name: 'Doe',
        user_type: 'client',
        status: 'active',
      });
    });

    expect(screen.getByText('User: John')).toBeInTheDocument();
  });

  test('stylist auth creates profile in Directus when user signs in', async () => {
    jest.mocked(require('@clerk/clerk-react').useUser).mockReturnValue(mockClerkStylist);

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
      expect(mockDirectusApi.createUserProfile).toHaveBeenCalledWith({
        id: 'user_stylist123',
        email: 'jane@example.com',
        first_name: 'Jane',
        last_name: 'Smith',
        user_type: 'stylist',
        status: 'active',
      });
    });

    expect(screen.getByText('User: Jane')).toBeInTheDocument();
  });

  test('handles Clerk loading state correctly', () => {
    jest.mocked(require('@clerk/clerk-react').useUser).mockReturnValue(mockClerkNotLoaded);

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
    expect(mockDirectusApi.createOrGetClientProfile).not.toHaveBeenCalled();
  });

  test('handles no Clerk user correctly', async () => {
    jest.mocked(require('@clerk/clerk-react').useUser).mockReturnValue(mockClerkNoUser);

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

    expect(mockDirectusApi.createOrGetClientProfile).not.toHaveBeenCalled();
  });

  test('handles Directus API errors gracefully', async () => {
    jest.mocked(require('@clerk/clerk-react').useUser).mockReturnValue(mockClerkClient);
    mockDirectusApi.createOrGetClientProfile.mockRejectedValueOnce(new Error('Directus API Error'));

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
      expect(screen.getByText('Error: Failed to load client profile')).toBeInTheDocument();
    });
  });

  test('retries API calls on failure', async () => {
    jest.mocked(require('@clerk/clerk-react').useUser).mockReturnValue(mockClerkClient);
    
    // First call fails, second succeeds
    mockDirectusApi.createOrGetClientProfile
      .mockRejectedValueOnce(new Error('Network Error'))
      .mockResolvedValueOnce({
        id: 'user_test123',
        email: 'john@example.com',
        first_name: 'John',
        last_name: 'Doe',
        user_type: 'client',
      });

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

    // Should eventually succeed
    await waitFor(() => {
      expect(screen.getByText('User: John')).toBeInTheDocument();
    }, { timeout: 5000 });
  });
});
