import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { UserCreationDebugger } from '@/components/debug/UserCreationDebugger';
import { useUser } from '@clerk/clerk-react';
import directus from '@/lib/directus-client';

// Mock Clerk
vi.mock('@clerk/clerk-react', () => ({
  useUser: vi.fn(),
}));

// Mock Directus
vi.mock('@/lib/directus-client', () => ({
  default: {
    request: vi.fn(),
  },
}));

// Mock console methods to capture logs
const mockConsoleLog = vi.spyOn(console, 'log').mockImplementation(() => {});
const mockConsoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

describe('User Creation Tests', () => {
  const mockClerkUser = {
    id: 'clerk_test_123',
    emailAddresses: [{ emailAddress: 'test@example.com' }],
    firstName: 'Test',
    lastName: 'User',
    imageUrl: 'https://example.com/avatar.jpg',
    unsafeMetadata: { userType: 'client' },
    publicMetadata: {},
  };

  const mockDirectusResponse = {
    id: 'directus_123',
    email: 'test@example.com',
    first_name: 'Test',
    last_name: 'User',
    clerk_user_id: 'clerk_test_123',
    role: 'client',
    date_created: '2024-01-01T00:00:00Z',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (useUser as any).mockReturnValue({
      user: mockClerkUser,
    });
    (directus.request as any).mockResolvedValue(mockDirectusResponse);
  });

  afterEach(() => {
    mockConsoleLog.mockClear();
    mockConsoleError.mockClear();
  });

  describe('UserCreationDebugger Component', () => {
    it('should render user creation debugger', () => {
      render(<UserCreationDebugger />);
      
      expect(screen.getByText('User Creation Debugger')).toBeInTheDocument();
      expect(screen.getByText('Current Clerk User:')).toBeInTheDocument();
      expect(screen.getByText('Refresh Directus Users')).toBeInTheDocument();
      expect(screen.getByText('Create Test User in Directus')).toBeInTheDocument();
    });

    it('should display current Clerk user information', () => {
      render(<UserCreationDebugger />);
      
      expect(screen.getByText('clerk_test_123')).toBeInTheDocument();
      expect(screen.getByText('test@example.com')).toBeInTheDocument();
      expect(screen.getByText('Test User')).toBeInTheDocument();
      expect(screen.getByText('client')).toBeInTheDocument();
    });

    it('should create user in Directus when button is clicked', async () => {
      render(<UserCreationDebugger />);
      
      const createButton = screen.getByText('Create Test User in Directus');
      fireEvent.click(createButton);
      
      await waitFor(() => {
        expect(directus.request).toHaveBeenCalledWith(
          expect.objectContaining({
            method: 'POST',
            path: '/items/users',
            body: expect.objectContaining({
              clerk_user_id: 'clerk_test_123',
              email: 'test@example.com',
              first_name: 'Test',
              last_name: 'User',
              role: 'client',
            }),
          })
        );
      });
    });

    it('should log debugging information during user creation', async () => {
      render(<UserCreationDebugger />);
      
      const createButton = screen.getByText('Create Test User in Directus');
      fireEvent.click(createButton);
      
      await waitFor(() => {
        expect(mockConsoleLog).toHaveBeenCalledWith('🔍 DEBUG: Manual User Creation Started');
        expect(mockConsoleLog).toHaveBeenCalledWith('  - Clerk User ID: clerk_test_123');
        expect(mockConsoleLog).toHaveBeenCalledWith('  - Email: test@example.com');
        expect(mockConsoleLog).toHaveBeenCalledWith('  - First Name: Test');
        expect(mockConsoleLog).toHaveBeenCalledWith('  - Last Name: User');
        expect(mockConsoleLog).toHaveBeenCalledWith('  - User Type from Metadata: client');
      });
    });

    it('should log Directus user data being sent', async () => {
      render(<UserCreationDebugger />);
      
      const createButton = screen.getByText('Create Test User in Directus');
      fireEvent.click(createButton);
      
      await waitFor(() => {
        expect(mockConsoleLog).toHaveBeenCalledWith('📝 DEBUG: Directus User Data');
        expect(mockConsoleLog).toHaveBeenCalledWith('  - Data to be sent:', expect.any(String));
        expect(mockConsoleLog).toHaveBeenCalledWith('  - Collection: users');
      });
    });

    it('should log success message when user is created', async () => {
      render(<UserCreationDebugger />);
      
      const createButton = screen.getByText('Create Test User in Directus');
      fireEvent.click(createButton);
      
      await waitFor(() => {
        expect(mockConsoleLog).toHaveBeenCalledWith('✅ Test user created successfully!');
        expect(mockConsoleLog).toHaveBeenCalledWith('  - Directus ID: directus_123');
        expect(mockConsoleLog).toHaveBeenCalledWith('  - Response:', mockDirectusResponse);
      });
    });

    it('should handle Directus creation errors', async () => {
      const mockError = new Error('Directus creation failed');
      (directus.request as any).mockRejectedValue(mockError);
      
      render(<UserCreationDebugger />);
      
      const createButton = screen.getByText('Create Test User in Directus');
      fireEvent.click(createButton);
      
      await waitFor(() => {
        expect(mockConsoleError).toHaveBeenCalledWith('❌ Error creating test user:', mockError);
        expect(mockConsoleError).toHaveBeenCalledWith('  - Error type: object');
        expect(mockConsoleError).toHaveBeenCalledWith('  - Error message: Directus creation failed');
      });
    });

    it('should fetch and display Directus users', async () => {
      const mockUsers = [
        {
          id: 'user1',
          email: 'user1@example.com',
          first_name: 'User',
          last_name: 'One',
          clerk_user_id: 'clerk1',
          role: 'client',
          date_created: '2024-01-01T00:00:00Z',
        },
        {
          id: 'user2',
          email: 'user2@example.com',
          first_name: 'User',
          last_name: 'Two',
          clerk_user_id: 'clerk2',
          role: 'stylist',
          date_created: '2024-01-02T00:00:00Z',
        },
      ];
      
      (directus.request as any).mockResolvedValue(mockUsers);
      
      render(<UserCreationDebugger />);
      
      await waitFor(() => {
        expect(screen.getByText('Directus Users (2)')).toBeInTheDocument();
        expect(screen.getByText('User One')).toBeInTheDocument();
        expect(screen.getByText('User Two')).toBeInTheDocument();
        expect(screen.getByText('user1@example.com')).toBeInTheDocument();
        expect(screen.getByText('user2@example.com')).toBeInTheDocument();
      });
    });
  });

  describe('User Creation Flow', () => {
    it('should create client user in users collection', async () => {
      render(<UserCreationDebugger />);
      
      const createButton = screen.getByText('Create Test User in Directus');
      fireEvent.click(createButton);
      
      await waitFor(() => {
        expect(directus.request).toHaveBeenCalledWith(
          expect.objectContaining({
            method: 'POST',
            path: '/items/users',
          })
        );
      });
    });

    it('should handle missing Clerk user gracefully', () => {
      (useUser as any).mockReturnValue({
        user: null,
      });
      
      render(<UserCreationDebugger />);
      
      expect(screen.getByText('No Clerk user found')).toBeInTheDocument();
      expect(screen.getByText('Create Test User in Directus')).toBeDisabled();
    });

    it('should show loading state during user creation', async () => {
      // Mock a delayed response
      (directus.request as any).mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve(mockDirectusResponse), 100))
      );
      
      render(<UserCreationDebugger />);
      
      const createButton = screen.getByText('Create Test User in Directus');
      fireEvent.click(createButton);
      
      expect(screen.getByText('Loading...')).toBeInTheDocument();
    });
  });
});
