import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { ClerkProvider } from '@clerk/clerk-react';
import SSOCallback from '../pages/SSOCallback';

// Mock Clerk
const mockClerkProvider = ({ children }: { children: React.ReactNode }) => (
  <ClerkProvider publishableKey="test-key">
    {children}
  </ClerkProvider>
);

// Mock useUser hook
jest.mock('@clerk/clerk-react', () => ({
  ...jest.requireActual('@clerk/clerk-react'),
  useUser: () => ({
    isSignedIn: false,
    isLoaded: true,
  }),
}));

// Mock useNavigate
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
  useSearchParams: () => [new URLSearchParams()],
}));

describe('SSOCallback', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders loading state initially', () => {
    render(
      <BrowserRouter>
        <mockClerkProvider>
          <SSOCallback />
        </mockClerkProvider>
      </BrowserRouter>
    );

    expect(screen.getByText('Completing Authentication')).toBeInTheDocument();
    expect(screen.getByText('Please wait while we complete your sign-in process...')).toBeInTheDocument();
  });

  it('shows error state when authentication fails', async () => {
    render(
      <BrowserRouter>
        <mockClerkProvider>
          <SSOCallback />
        </mockClerkProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Authentication Failed')).toBeInTheDocument();
    });

    expect(screen.getByText('Try Again')).toBeInTheDocument();
    expect(screen.getByText('Go to Home')).toBeInTheDocument();
  });

  it('handles retry button click', async () => {
    render(
      <BrowserRouter>
        <mockClerkProvider>
          <SSOCallback />
        </mockClerkProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Try Again')).toBeInTheDocument();
    });

    screen.getByText('Try Again').click();
    expect(mockNavigate).toHaveBeenCalledWith('/login', { replace: true });
  });

  it('handles go home button click', async () => {
    render(
      <BrowserRouter>
        <mockClerkProvider>
          <SSOCallback />
        </mockClerkProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Go to Home')).toBeInTheDocument();
    });

    screen.getByText('Go to Home').click();
    expect(mockNavigate).toHaveBeenCalledWith('/', { replace: true });
  });
});
