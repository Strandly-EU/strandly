import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { ClerkProvider } from '@clerk/clerk-react';
import SSOCallback from '../pages/SSOCallback';
import NotFound from '../pages/NotFound';

// Mock Clerk
const mockClerkProvider = ({ children }: { children: React.ReactNode }) => (
  <ClerkProvider publishableKey="test-key">
    {children}
  </ClerkProvider>
);

// Mock useNavigate
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
  useSearchParams: () => [new URLSearchParams()],
}));

describe('User Type-Based Redirection', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('SSOCallback Component', () => {
    it('redirects stylists to edit-stylist-profile', async () => {
      // Mock useUser hook for stylist
      jest.doMock('@clerk/clerk-react', () => ({
        ...jest.requireActual('@clerk/clerk-react'),
        useUser: () => ({
          isSignedIn: true,
          isLoaded: true,
          user: {
            publicMetadata: {
              userType: 'stylist'
            }
          }
        }),
      }));

      render(
        <BrowserRouter>
          <mockClerkProvider>
            <SSOCallback />
          </mockClerkProvider>
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Welcome Back!')).toBeInTheDocument();
      });

      // Check that the redirect happens after timeout
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/edit-stylist-profile', { replace: true });
      }, { timeout: 3000 });
    });

    it('redirects clients to edit-client-profile', async () => {
      // Mock useUser hook for client
      jest.doMock('@clerk/clerk-react', () => ({
        ...jest.requireActual('@clerk/clerk-react'),
        useUser: () => ({
          isSignedIn: true,
          isLoaded: true,
          user: {
            publicMetadata: {
              userType: 'client'
            }
          }
        }),
      }));

      render(
        <BrowserRouter>
          <mockClerkProvider>
            <SSOCallback />
          </mockClerkProvider>
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Welcome Back!')).toBeInTheDocument();
      });

      // Check that the redirect happens after timeout
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/edit-client-profile', { replace: true });
      }, { timeout: 3000 });
    });

    it('redirects to home when no user type is set', async () => {
      // Mock useUser hook with no user type
      jest.doMock('@clerk/clerk-react', () => ({
        ...jest.requireActual('@clerk/clerk-react'),
        useUser: () => ({
          isSignedIn: true,
          isLoaded: true,
          user: {
            publicMetadata: {}
          }
        }),
      }));

      render(
        <BrowserRouter>
          <mockClerkProvider>
            <SSOCallback />
          </mockClerkProvider>
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Welcome Back!')).toBeInTheDocument();
      });

      // Check that the redirect happens after timeout
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/', { replace: true });
      }, { timeout: 3000 });
    });

    it('handles profile button click for stylists', async () => {
      jest.doMock('@clerk/clerk-react', () => ({
        ...jest.requireActual('@clerk/clerk-react'),
        useUser: () => ({
          isSignedIn: true,
          isLoaded: true,
          user: {
            publicMetadata: {
              userType: 'stylist'
            }
          }
        }),
      }));

      render(
        <BrowserRouter>
          <mockClerkProvider>
            <SSOCallback />
          </mockClerkProvider>
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Go to Profile')).toBeInTheDocument();
      });

      screen.getByText('Go to Profile').click();
      expect(mockNavigate).toHaveBeenCalledWith('/edit-stylist-profile', { replace: true });
    });

    it('handles profile button click for clients', async () => {
      jest.doMock('@clerk/clerk-react', () => ({
        ...jest.requireActual('@clerk/clerk-react'),
        useUser: () => ({
          isSignedIn: true,
          isLoaded: true,
          user: {
            publicMetadata: {
              userType: 'client'
            }
          }
        }),
      }));

      render(
        <BrowserRouter>
          <mockClerkProvider>
            <SSOCallback />
          </mockClerkProvider>
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Go to Profile')).toBeInTheDocument();
      });

      screen.getByText('Go to Profile').click();
      expect(mockNavigate).toHaveBeenCalledWith('/edit-client-profile', { replace: true });
    });
  });

  describe('NotFound Component', () => {
    it('shows profile button for signed-in stylists', () => {
      jest.doMock('@clerk/clerk-react', () => ({
        ...jest.requireActual('@clerk/clerk-react'),
        useUser: () => ({
          isSignedIn: true,
          user: {
            publicMetadata: {
              userType: 'stylist'
            }
          }
        }),
      }));

      render(
        <BrowserRouter>
          <mockClerkProvider>
            <NotFound />
          </mockClerkProvider>
        </BrowserRouter>
      );

      expect(screen.getByText('Go to Profile')).toBeInTheDocument();
    });

    it('shows profile button for signed-in clients', () => {
      jest.doMock('@clerk/clerk-react', () => ({
        ...jest.requireActual('@clerk/clerk-react'),
        useUser: () => ({
          isSignedIn: true,
          user: {
            publicMetadata: {
              userType: 'client'
            }
          }
        }),
      }));

      render(
        <BrowserRouter>
          <mockClerkProvider>
            <NotFound />
          </mockClerkProvider>
        </BrowserRouter>
      );

      expect(screen.getByText('Go to Profile')).toBeInTheDocument();
    });

    it('does not show profile button for non-signed-in users', () => {
      jest.doMock('@clerk/clerk-react', () => ({
        ...jest.requireActual('@clerk/clerk-react'),
        useUser: () => ({
          isSignedIn: false,
          user: null
        }),
      }));

      render(
        <BrowserRouter>
          <mockClerkProvider>
            <NotFound />
          </mockClerkProvider>
        </BrowserRouter>
      );

      expect(screen.queryByText('Go to Profile')).not.toBeInTheDocument();
    });

    it('redirects stylists to edit-stylist-profile when profile button is clicked', () => {
      jest.doMock('@clerk/clerk-react', () => ({
        ...jest.requireActual('@clerk/clerk-react'),
        useUser: () => ({
          isSignedIn: true,
          user: {
            publicMetadata: {
              userType: 'stylist'
            }
          }
        }),
      }));

      render(
        <BrowserRouter>
          <mockClerkProvider>
            <NotFound />
          </mockClerkProvider>
        </BrowserRouter>
      );

      screen.getByText('Go to Profile').click();
      expect(mockNavigate).toHaveBeenCalledWith('/edit-stylist-profile', { replace: true });
    });

    it('redirects clients to edit-client-profile when profile button is clicked', () => {
      jest.doMock('@clerk/clerk-react', () => ({
        ...jest.requireActual('@clerk/clerk-react'),
        useUser: () => ({
          isSignedIn: true,
          user: {
            publicMetadata: {
              userType: 'client'
            }
          }
        }),
      }));

      render(
        <BrowserRouter>
          <mockClerkProvider>
            <NotFound />
          </mockClerkProvider>
        </BrowserRouter>
      );

      screen.getByText('Go to Profile').click();
      expect(mockNavigate).toHaveBeenCalledWith('/edit-client-profile', { replace: true });
    });
  });
});
