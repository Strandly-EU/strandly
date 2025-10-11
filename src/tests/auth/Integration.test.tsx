import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ClerkProvider } from '@clerk/clerk-react';
import { BrowserRouter } from 'react-router-dom';
import App from '../../App';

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
  ClerkProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  ClerkProviderWithNavigate: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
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
      <BrowserRouter>
        {children}
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('Authentication Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('app renders without crashing', () => {
    render(
      <TestWrapper>
        <App />
      </TestWrapper>
    );

    expect(screen.getByText('Strandly')).toBeInTheDocument();
  });

  test('client sign-in page is accessible', () => {
    render(
      <TestWrapper>
        <App />
      </TestWrapper>
    );

    // Navigate to client sign-in
    fireEvent.click(screen.getByText('Client Sign In'));
    
    expect(screen.getByText('Sign in as Client')).toBeInTheDocument();
  });

  test('stylist sign-in page is accessible', () => {
    render(
      <TestWrapper>
        <App />
      </TestWrapper>
    );

    // Navigate to stylist sign-in
    fireEvent.click(screen.getByText('Stylist Sign In'));
    
    expect(screen.getByText('Sign in as Stylist')).toBeInTheDocument();
  });

  test('client dashboard loads after authentication', async () => {
    render(
      <TestWrapper>
        <App />
      </TestWrapper>
    );

    // Navigate to client dashboard
    fireEvent.click(screen.getByText('Client Sign In'));
    
    // Simulate successful authentication
    await waitFor(() => {
      expect(screen.getByText('Welcome back, John!')).toBeInTheDocument();
    });
  });

  test('navigation works correctly between pages', async () => {
    render(
      <TestWrapper>
        <App />
      </TestWrapper>
    );

    // Check that navigation items are present
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Search')).toBeInTheDocument();
    expect(screen.getByText('Blog')).toBeInTheDocument();
  });

  test('handles authentication errors gracefully', async () => {
    const { simpleDirectusApi } = require('../../lib/simple-directus-api');
    simpleDirectusApi.createOrGetClientProfile.mockRejectedValueOnce(new Error('API Error'));

    render(
      <TestWrapper>
        <App />
      </TestWrapper>
    );

    // Navigate to client sign-in
    fireEvent.click(screen.getByText('Client Sign In'));
    
    // Should still render the sign-in page even if auth fails
    expect(screen.getByText('Sign in as Client')).toBeInTheDocument();
  });
});
